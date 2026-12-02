import { NextRequest, NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import { auth } from "@/lib/auth";
import client, { connectToDatabase } from "@/lib/db";
import { isStaffOrAdmin } from "@/lib/checkRole";
import { verifyCustomerBankingEligibility } from "@/lib/customer-eligibility";
import { getFeeSettings } from "@/lib/fees";
import { calculateFeeAmount } from "@/lib/fee-validation";

function parsePositiveInteger(value: string | null, defaultValue: number) {
  if (value === null) return defaultValue;
  const parsed = Number(value);
  return Number.isSafeInteger(parsed) && parsed > 0 ? parsed : null;
}

export async function GET(req: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user) {
      return NextResponse.json(
        { success: false, message: "Unauthorized: Please sign in first." },
        { status: 401 },
      );
    }

    const { searchParams } = new URL(req.url);
    const search = String(searchParams.get("search") ?? "").trim();
    const typeParam = String(searchParams.get("type") ?? "").trim();
    const statusParam = String(searchParams.get("status") ?? "").trim();
    const sortParam = String(searchParams.get("sort") ?? "newest").trim();
    const pageParam = searchParams.get("page");
    const limitParam = searchParams.get("limit");
    const hasPagination = pageParam !== null || limitParam !== null;
    const requestedPage = parsePositiveInteger(pageParam, 1);
    const requestedLimit = parsePositiveInteger(limitParam, 10);

    if (
      hasPagination &&
      (requestedPage === null || requestedLimit === null)
    ) {
      return NextResponse.json(
        {
          success: false,
          message: "Page and limit must be positive integers.",
        },
        { status: 400 },
      );
    }

    const page = requestedPage ?? 1;
    const limit = Math.min(100, requestedLimit ?? 10);

    const db = await connectToDatabase();
    const filter: Record<string, unknown> = {};

    if (!isStaffOrAdmin(session.user.role)) {
      const eligibility = await verifyCustomerBankingEligibility(
        db,
        session.user,
      );
      if (!eligibility.ok) {
        return NextResponse.json(
          {
            success: true,
            message: eligibility.message,
            data: [],
            ...(hasPagination
              ? { pagination: { total: 0, page, limit, totalPages: 1 } }
              : {}),
          },
          { status: 200 },
        );
      }

      const userId = String(session.user.id ?? "").trim();
      const userEmail = String(session.user.email ?? "")
        .trim()
        .toLowerCase();

      const orConditions: Record<string, unknown>[] = [];
      if (userId) {
        const customerIds: (string | ObjectId)[] = [userId];
        if (ObjectId.isValid(userId)) {
          customerIds.push(new ObjectId(userId));
        }
        orConditions.push({ customerId: { $in: customerIds } });
      }
      // Email is not ownership: only match requests with no customer id.
      if (userEmail) {
        orConditions.push({
          customerEmail: userEmail,
          customerId: { $in: [null, ""] },
        });
      }
      if (orConditions.length > 0) {
        filter.$or = orConditions;
      } else {
        filter._id = null;
      }
    }

    const queryConditions: Record<string, unknown>[] = [];
    if (typeParam && typeParam !== "ALL") {
      queryConditions.push(
        typeParam === "Deposit"
          ? { $or: [{ type: "Deposit" }, { type: null }] }
          : { type: typeParam },
      );
    }
    if (statusParam && statusParam !== "ALL") {
      queryConditions.push(
        statusParam === "Pending"
          ? { $or: [{ status: "Pending" }, { status: null }] }
          : { status: statusParam },
      );
    }
    if (search) {
      const escapedSearch = search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      queryConditions.push({
        $or: [
          { customerName: { $regex: escapedSearch, $options: "i" } },
          { customerEmail: { $regex: escapedSearch, $options: "i" } },
          { accountNumber: { $regex: escapedSearch, $options: "i" } },
          {
            $expr: {
              $regexMatch: {
                input: { $toString: "$_id" },
                regex: escapedSearch,
                options: "i",
              },
            },
          },
        ],
      });
    }

    const queryFilter =
      queryConditions.length > 0
        ? {
            $and: [
              ...(Object.keys(filter).length > 0 ? [filter] : []),
              ...queryConditions,
            ],
          }
        : filter;

    const sort: Record<string, 1 | -1> =
      sortParam === "oldest"
        ? { createdAt: 1, _id: 1 }
        : sortParam === "amount-high"
          ? { amount: -1, _id: 1 }
          : sortParam === "amount-low"
            ? { amount: 1, _id: 1 }
            : { createdAt: -1, _id: 1 };

    const requestsCollection = db.collection("depositWithdrawalRequests");
    let summaryDoc: Record<string, unknown> | undefined;
    let docs: Record<string, unknown>[] = [];
    let pagination:
      | { total: number; page: number; limit: number; totalPages: number }
      | undefined;
    const mongoSession = client.startSession();
    try {
      await mongoSession.withTransaction(
        async () => {
          const [summaryResult] = await requestsCollection
            .aggregate(
              [
                { $match: filter },
                {
                  $group: {
                    _id: null,
                    totalRequests: { $sum: 1 },
                    pendingRequests: {
                      $sum: {
                        $cond: [
                          {
                            $eq: [
                              { $ifNull: ["$status", "Pending"] },
                              "Pending",
                            ],
                          },
                          1,
                          0,
                        ],
                      },
                    },
                    approvedRequests: {
                      $sum: { $cond: [{ $eq: ["$status", "Approved"] }, 1, 0] },
                    },
                    rejectedRequests: {
                      $sum: { $cond: [{ $eq: ["$status", "Rejected"] }, 1, 0] },
                    },
                    depositRequests: {
                      $sum: {
                        $cond: [
                          {
                            $eq: [
                              { $ifNull: ["$type", "Deposit"] },
                              "Deposit",
                            ],
                          },
                          1,
                          0,
                        ],
                      },
                    },
                    withdrawalRequests: {
                      $sum: { $cond: [{ $eq: ["$type", "Withdrawal"] }, 1, 0] },
                    },
                  },
                },
              ],
              { session: mongoSession },
            )
            .toArray();
          summaryDoc = summaryResult as Record<string, unknown> | undefined;

          if (hasPagination) {
            const total = await requestsCollection.countDocuments(queryFilter, {
              session: mongoSession,
            });
            const totalPages = Math.max(1, Math.ceil(total / limit));
            const safePage = Math.min(page, totalPages);
            docs = await requestsCollection
              .find(queryFilter, { session: mongoSession })
              .sort(sort)
              .skip((safePage - 1) * limit)
              .limit(limit)
              .toArray();
            pagination = { total, page: safePage, limit, totalPages };
          } else {
            docs = await requestsCollection
              .find(queryFilter, { session: mongoSession })
              .sort(sort)
              .toArray();
          }
        },
        { readConcern: { level: "snapshot" } },
      );
    } finally {
      await mongoSession.endSession();
    }

    const summary = {
      totalRequests: Number(summaryDoc?.totalRequests ?? 0),
      pendingRequests: Number(summaryDoc?.pendingRequests ?? 0),
      approvedRequests: Number(summaryDoc?.approvedRequests ?? 0),
      rejectedRequests: Number(summaryDoc?.rejectedRequests ?? 0),
      depositRequests: Number(summaryDoc?.depositRequests ?? 0),
      withdrawalRequests: Number(summaryDoc?.withdrawalRequests ?? 0),
    };

    const requests = docs.map((doc) => ({
      id: String(doc._id),
      accountId: String(doc.accountId ?? ""),
      accountNumber: String(doc.accountNumber ?? ""),
      type: String(doc.type ?? "Deposit"),
      amount: Number(doc.amount ?? 0),
      description: String(doc.description ?? ""),
      status: String(doc.status ?? "Pending"),
      customerId: String(doc.customerId ?? ""),
      customerEmail: String(doc.customerEmail ?? ""),
      customerName: String(doc.customerName ?? ""),
      rejectionReason: String(doc.rejectionReason ?? ""),
      ...(doc.reviewedBy ? { reviewedBy: String(doc.reviewedBy) } : {}),
      ...(doc.transactionId
        ? { transactionId: String(doc.transactionId) }
        : {}),
      createdAt: String(doc.createdAt ?? ""),
      ...(doc.updatedAt ? { updatedAt: String(doc.updatedAt) } : {}),
    }));

    return NextResponse.json(
      {
        success: true,
        message: "Requests fetched successfully.",
        data: requests,
        summary,
        ...(pagination ? { pagination } : {}),
      },
      { status: 200 },
    );
  } catch (error) {
    console.error("GET /api/requests error:", error);
    return NextResponse.json(
      { success: false, message: "Failed to fetch requests." },
      { status: 500 },
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user) {
      return NextResponse.json(
        { success: false, message: "Unauthorized: Please sign in first." },
        { status: 401 },
      );
    }

    const body = await req.json();
    const type = String(body?.type ?? "").trim();
    const amount = Number(body?.amount);
    const description = String(body?.description ?? "").trim();
    const rawAccountId = String(body?.accountId ?? "").trim();

    if ((type !== "Deposit" && type !== "Withdrawal") || Number.isNaN(amount) || amount <= 0) {
      return NextResponse.json(
        { success: false, message: "Please provide valid type (Deposit/Withdrawal) and amount." },
        { status: 400 },
      );
    }

    const db = await connectToDatabase();
    const eligibility = await verifyCustomerBankingEligibility(db, session.user);
    if (!eligibility.ok) {
      return NextResponse.json(
        { success: false, message: eligibility.message },
        { status: eligibility.status },
      );
    }

    const userId = String(session.user.id ?? "").trim();
    const userEmail = String(session.user.email ?? "").trim().toLowerCase();

    const ownerFilters: Record<string, unknown>[] = [];
    if (userId) {
      const userIds: (string | ObjectId)[] = [userId];
      if (ObjectId.isValid(userId)) {
        userIds.push(new ObjectId(userId));
      }
      const noOwnerId = { $in: [null, ""] };
      ownerFilters.push(
        {
          customerId: { $in: userIds },
          $or: [
            { ownerId: { $in: userIds } },
            { ownerId: noOwnerId },
          ],
        },
        { customerId: noOwnerId, ownerId: { $in: userIds } },
      );
    }
    if (userEmail) {
      // Email is not ownership: only fall back for accounts with no owner id.
      const noOwnerId = { $in: [null, ""] };
      ownerFilters.push({
        ownerEmail: userEmail,
        customerId: noOwnerId,
        ownerId: noOwnerId,
      });
    }

    const accountFilter: Record<string, unknown> = { $or: ownerFilters };
    if (rawAccountId && ObjectId.isValid(rawAccountId)) {
      accountFilter._id = new ObjectId(rawAccountId);
    }

    const account = await db.collection("accounts").findOne(accountFilter);
    if (!account) {
      return NextResponse.json(
        { success: false, message: "Bank account not found for this customer." },
        { status: 404 },
      );
    }

    if (String(account.status ?? "Active") !== "Active") {
      return NextResponse.json(
        { success: false, message: "Account must be Active to submit a request." },
        { status: 400 },
      );
    }

    if (type === "Withdrawal") {
      const balance = Number(account.balance ?? 0);
      const minBalance = Number(account.minBalance ?? 0);
      const feeSettings = await getFeeSettings(db);
      const estimatedFee = calculateFeeAmount(
        amount,
        feeSettings.withdrawalFeeRate,
      );
      if (balance - (amount + estimatedFee) < minBalance) {
        return NextResponse.json(
          {
            success: false,
            message: `Insufficient balance for this withdrawal request including ${feeSettings.withdrawalFeeRate}% fee (৳${estimatedFee.toLocaleString("en-BD")}).`,
          },
          { status: 400 },
        );
      }
    }

    const createdAt = new Date().toISOString();
    const doc = {
      accountId: account._id.toString(),
      accountNumber: String(account.accountNumber ?? ""),
      type,
      amount: Number(amount.toFixed(2)),
      description,
      status: "Pending",
      customerId: userId,
      customerEmail: userEmail,
      customerName: String(session.user.name ?? session.user.email ?? "Customer"),
      rejectionReason: "",
      createdAt,
    };

    const insertResult = await db.collection("depositWithdrawalRequests").insertOne(doc);

    return NextResponse.json(
      {
        success: true,
        message: `${type} request submitted for approval.`,
        data: { id: insertResult.insertedId.toString(), ...doc },
      },
      { status: 201 },
    );
  } catch (error) {
    console.error("POST /api/requests error:", error);
    return NextResponse.json(
      { success: false, message: "Failed to submit request." },
      { status: 500 },
    );
  }
}