import { NextRequest, NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import client, { connectToDatabase } from "@/lib/db";
import { checkAdminRole } from "@/lib/checkRole";

function resolvePrimaryAccountNumber(doc: Record<string, unknown>): string {
  const type = String(doc.type ?? "");
  const sender = String(doc.senderAccount ?? "").trim();
  const receiver = String(doc.receiverAccount ?? "").trim();

  if (
    type === "Deposit" ||
    type === "Opening Balance" ||
    type === "Loan Disbursement"
  ) {
    return receiver || sender;
  }
  if (sender && !sender.startsWith("BANK-")) return sender;
  if (receiver && !receiver.startsWith("BANK-")) return receiver;
  return sender || receiver || "";
}

export async function GET(req: NextRequest) {
  try {
    const roleCheck = await checkAdminRole(
      "Unauthorized: Only Admin can access the transaction audit ledger.",
    );
    if (!roleCheck.ok) return roleCheck.response;

    const { searchParams } = new URL(req.url);
    const search = String(searchParams.get("search") ?? "").trim();
    const type = String(searchParams.get("type") ?? "").trim();
    const status = String(searchParams.get("status") ?? "").trim();
    const from = String(searchParams.get("from") ?? "").trim();
    const to = String(searchParams.get("to") ?? "").trim();
    const sort = String(searchParams.get("sort") ?? "newest").trim();
    const pageParam = searchParams.get("page");
    const limitParam = searchParams.get("limit");
    const page = pageParam === null ? 1 : Number(pageParam);
    const requestedLimit = limitParam === null ? 10 : Number(limitParam);
    if (
      !Number.isSafeInteger(page) ||
      page < 1 ||
      !Number.isSafeInteger(requestedLimit) ||
      requestedLimit < 1
    ) {
      return NextResponse.json(
        {
          success: false,
          message: "Page and limit must be positive integers.",
        },
        { status: 400 },
      );
    }
    const limit = Math.min(100, requestedLimit);

    const db = await connectToDatabase();
    const conditions: Record<string, unknown>[] = [];

    if (type && type !== "ALL") {
      conditions.push({ type });
    }

    if (status && status !== "ALL") {
      if (status === "Flagged") {
        conditions.push({ $or: [{ status: "Flagged" }, { flagged: true }] });
      } else if (status === "Completed") {
        conditions.push({
          $or: [
            { status: "Completed" },
            { status: null },
            { status: { $exists: false } },
          ],
        });
      } else {
        conditions.push({ status });
      }
    }

    if (from || to) {
      const dateRange: Record<string, string> = {};
      if (from) {
        const fromBoundary = new Date(`${from}T00:00:00.000+06:00`);
        if (Number.isNaN(fromBoundary.getTime())) {
          return NextResponse.json(
            { success: false, message: "Invalid from date." },
            { status: 400 },
          );
        }
        dateRange.$gte = fromBoundary.toISOString();
      }
      if (to) {
        const toBoundary = new Date(`${to}T00:00:00.000+06:00`);
        if (Number.isNaN(toBoundary.getTime())) {
          return NextResponse.json(
            { success: false, message: "Invalid to date." },
            { status: 400 },
          );
        }
        toBoundary.setUTCDate(toBoundary.getUTCDate() + 1);
        dateRange.$lt = toBoundary.toISOString();
      }
      conditions.push({ createdAt: dateRange });
    }

    const baseMatchStage =
      conditions.length > 0 ? { $match: { $and: conditions } } : null;
    let escapedSearch = "";
    let searchMatchStage: Record<string, unknown> | null = null;
    if (search) {
      escapedSearch = search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const regex = new RegExp(escapedSearch, "i");

      const searchOr: Record<string, unknown>[] = [
        { transactionId: regex },
        { senderAccount: regex },
        { receiverAccount: regex },
        { customerEmail: regex },
        { description: regex },
        { loanId: regex },
      ];
      searchMatchStage = {
        $match: {
          $or: [...searchOr, { "__matchedUsers.0": { $exists: true } }],
        },
      };
    }

    const nameLookupStages: Record<string, unknown>[] = search
      ? [
          {
            $lookup: {
              from: "users",
              let: {
                customerId: {
                  $convert: {
                    input: { $ifNull: ["$customerId", ""] },
                    to: "objectId",
                    onError: null,
                    onNull: null,
                  },
                },
                hasCustomerId: {
                  $ne: [{ $ifNull: ["$customerId", ""] }, ""],
                },
                customerEmail: {
                  $toLower: { $ifNull: ["$customerEmail", ""] },
                },
              },
              pipeline: [
                {
                  $match: {
                    $expr: {
                      $or: [
                        { $eq: ["$_id", "$$customerId"] },
                        {
                          $and: [
                            { $eq: ["$$hasCustomerId", false] },
                            { $ne: ["$$customerEmail", ""] },
                            { $eq: ["$email", "$$customerEmail"] },
                          ],
                        },
                      ],
                    },
                  },
                },
                {
                  $match: {
                    $expr: {
                      $regexMatch: {
                        input: {
                          $convert: {
                            input: { $ifNull: ["$name", ""] },
                            to: "string",
                            onError: "",
                            onNull: "",
                          },
                        },
                        regex: escapedSearch,
                        options: "i",
                      },
                    },
                  },
                },
                { $limit: 1 },
                { $project: { _id: 1 } },
              ],
              as: "__matchedUsers",
            },
          },
        ]
      : [];

    let sortStage: Record<string, 1 | -1> = { createdAt: -1, _id: 1 };
    if (sort === "oldest") {
      sortStage = { createdAt: 1, _id: 1 };
    } else if (sort === "amount-high") {
      sortStage = { amount: -1, createdAt: -1, _id: 1 };
    } else if (sort === "amount-low") {
      sortStage = { amount: 1, createdAt: -1, _id: 1 };
    }

    const mongoSession = client.startSession();
    let rawSummary: Record<string, unknown> | undefined;
    let total = 0;
    let totalPages = 1;
    let safePage = 1;
    let rows: Record<string, unknown>[] = [];
    try {
      await mongoSession.withTransaction(
        async () => {
          const [summaryResult] = await db
            .collection("transactions")
            .aggregate(
              [
                ...(baseMatchStage ? [baseMatchStage] : []),
                ...nameLookupStages,
                ...(searchMatchStage ? [searchMatchStage] : []),
                {
                  $group: {
                    _id: null,
                    totalTransactions: { $sum: 1 },
                    totalVolume: { $sum: { $ifNull: ["$amount", 0] } },
                    completedCount: {
                      $sum: {
                        $cond: [
                          {
                            $eq: [
                              { $ifNull: ["$status", "Completed"] },
                              "Completed",
                            ],
                          },
                          1,
                          0,
                        ],
                      },
                    },
                    pendingCount: {
                      $sum: {
                        $cond: [{ $eq: ["$status", "Pending"] }, 1, 0],
                      },
                    },
                    flaggedCount: {
                      $sum: {
                        $cond: [
                          {
                            $or: [
                              { $eq: ["$status", "Flagged"] },
                              { $eq: ["$flagged", true] },
                            ],
                          },
                          1,
                          0,
                        ],
                      },
                    },
                  },
                },
              ],
              { session: mongoSession },
            )
            .toArray();

          rawSummary = summaryResult as
            | Record<string, unknown>
            | undefined;
          total = Number(rawSummary?.totalTransactions ?? 0);
          totalPages = Math.max(1, Math.ceil(total / limit));
          safePage = Math.min(page, totalPages);

          rows = (await db
            .collection("transactions")
            .aggregate(
              [
                ...(baseMatchStage ? [baseMatchStage] : []),
                ...nameLookupStages,
                ...(searchMatchStage ? [searchMatchStage] : []),
                { $sort: sortStage },
                { $skip: (safePage - 1) * limit },
                { $limit: limit },
              ],
              { session: mongoSession },
            )
            .toArray()) as Record<string, unknown>[];
        },
        { readConcern: { level: "snapshot" } },
      );
    } finally {
      await mongoSession.endSession();
    }

    // Batch-lookup customer names for the current page without N+1 queries
    const userObjIds: ObjectId[] = [];
    const userEmails: string[] = [];
    for (const r of rows) {
      const cid = String(r.customerId ?? "").trim();
      if (cid && ObjectId.isValid(cid)) {
        userObjIds.push(new ObjectId(cid));
      }
      const cemail = String(r.customerEmail ?? "")
        .trim()
        .toLowerCase();
      if (cemail) userEmails.push(cemail);
    }

    const userNameById = new Map<string, string>();
    const userNameByEmail = new Map<string, string>();
    if (userObjIds.length > 0 || userEmails.length > 0) {
      const userOr: Record<string, unknown>[] = [];
      if (userObjIds.length > 0) userOr.push({ _id: { $in: userObjIds } });
      if (userEmails.length > 0) userOr.push({ email: { $in: userEmails } });

      const userDocs = await db
        .collection("users")
        .find({ $or: userOr }, { projection: { _id: 1, name: 1, email: 1 } })
        .toArray();

      for (const u of userDocs) {
        const uname = String(u.name ?? "").trim();
        if (!uname) continue;
        userNameById.set(u._id.toString(), uname);
        const uemail = String(u.email ?? "")
          .trim()
          .toLowerCase();
        if (uemail) userNameByEmail.set(uemail, uname);
      }
    }

    const transactions = rows.map((doc) => {
      const cid = String(doc.customerId ?? "").trim();
      const cemail = String(doc.customerEmail ?? "")
        .trim()
        .toLowerCase();
      const customerName =
        userNameById.get(cid) ||
        userNameByEmail.get(cemail) ||
        (cemail ? cemail.split("@")[0] : "Customer");

      const accountNumber = resolvePrimaryAccountNumber(doc);
      const loanId = doc.loanId ? String(doc.loanId) : "";
      const reference = loanId
        ? `Loan: ${loanId}`
        : String(doc.transactionId ?? "");

      return {
        id: String((doc._id as ObjectId).toString()),
        transactionId: String(
          doc.transactionId ?? (doc._id as ObjectId).toString(),
        ),
        type: String(doc.type ?? "Transfer"),
        amount: Number(doc.amount ?? 0),
        fee: Number(doc.fee ?? 0),
        status: String(doc.status ?? "Completed"),
        senderAccount: String(doc.senderAccount ?? ""),
        receiverAccount: String(doc.receiverAccount ?? ""),
        accountNumber,
        customerId: cid,
        customerEmail: String(doc.customerEmail ?? ""),
        customerName,
        reference,
        loanId: loanId || undefined,
        description: String(doc.description ?? ""),
        flagged: doc.flagged === true || doc.status === "Flagged",
        flagReason: String(doc.flagReason ?? ""),
        createdAt: String(doc.createdAt ?? ""),
      };
    });

    return NextResponse.json(
      {
        success: true,
        message: "Admin audit transactions fetched successfully.",
        data: transactions,
        summary: {
          totalTransactions: total,
          totalVolume: Number(Number(rawSummary?.totalVolume ?? 0).toFixed(2)),
          completedCount: Number(rawSummary?.completedCount ?? 0),
          pendingCount: Number(rawSummary?.pendingCount ?? 0),
          flaggedCount: Number(rawSummary?.flaggedCount ?? 0),
        },
        pagination: {
          total,
          page: safePage,
          limit,
          totalPages,
        },
      },
      { status: 200 },
    );
  } catch (error) {
    console.error("GET /api/admin/transactions error:", error);
    return NextResponse.json(
      {
        success: false,
        message: "Failed to fetch admin transaction audit ledger.",
      },
      { status: 500 },
    );
  }
}
