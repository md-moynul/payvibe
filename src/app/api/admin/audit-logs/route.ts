import { NextRequest, NextResponse } from "next/server";
import type { ObjectId } from "mongodb";
import client, { connectToDatabase } from "@/lib/db";
import { checkAdminRole } from "@/lib/checkRole";

function isValidDateOnly(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || value.startsWith("0000")) {
    return false;
  }
  const date = new Date(`${value}T00:00:00.000Z`);
  return (
    !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value
  );
}

export async function GET(req: NextRequest) {
  try {
    const roleCheck = await checkAdminRole(
      "Unauthorized: Only Admin can access governance audit logs.",
    );
    if (!roleCheck.ok) return roleCheck.response;

    const { searchParams } = new URL(req.url);
    const search = String(searchParams.get("search") ?? "").trim();
    const action = String(searchParams.get("action") ?? "").trim();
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

    if (from && !isValidDateOnly(from)) {
      return NextResponse.json(
        { success: false, message: "Invalid from date." },
        { status: 400 },
      );
    }
    if (to && !isValidDateOnly(to)) {
      return NextResponse.json(
        { success: false, message: "Invalid to date." },
        { status: 400 },
      );
    }
    if (from && to && from > to) {
      return NextResponse.json(
        {
          success: false,
          message: "From date must be on or before to date.",
        },
        { status: 400 },
      );
    }

    const db = await connectToDatabase();
    const conditions: Record<string, unknown>[] = [];

    if (action && action !== "ALL") {
      conditions.push({ action });
    }

    if (from || to) {
      const dateRange: Record<string, string> = {};
      if (from) dateRange.$gte = `${from}T00:00:00.000Z`;
      if (to) dateRange.$lte = `${to}T23:59:59.999Z`;
      conditions.push({ createdAt: dateRange });
    }

    if (search) {
      const escaped = search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const regex = new RegExp(escaped, "i");
      conditions.push({
        $or: [
          { actorName: regex },
          { actorEmail: regex },
          { actorId: regex },
          { targetLabel: regex },
          { targetId: regex },
          { relatedResourceId: regex },
          { action: regex },
          { reason: regex },
        ],
      });
    }

    const matchStage =
      conditions.length > 0 ? { $match: { $and: conditions } } : { $match: {} };
    const sortStage: Record<string, 1 | -1> =
      sort === "oldest"
        ? { createdAt: 1, _id: 1 }
        : { createdAt: -1, _id: 1 };

    const mongoSession = client.startSession();
    let rawSummary: Record<string, unknown> | undefined;
    let total = 0;
    let totalPages = 1;
    let safePage = 1;
    let rows: Record<string, unknown>[] = [];
    try {
      await mongoSession.withTransaction(
        async () => {
          const [aggResult] = await db
            .collection("auditLogs")
            .aggregate(
              [
                matchStage,
                {
                  $facet: {
                    summary: [
                      {
                        $group: {
                          _id: null,
                          totalEvents: { $sum: 1 },
                          freezeEvents: {
                            $sum: {
                              $cond: [
                                { $eq: ["$action", "ACCOUNT_FREEZE"] },
                                1,
                                0,
                              ],
                            },
                          },
                          unfreezeEvents: {
                            $sum: {
                              $cond: [
                                { $eq: ["$action", "ACCOUNT_UNFREEZE"] },
                                1,
                                0,
                              ],
                            },
                          },
                          limitEvents: {
                            $sum: {
                              $cond: [
                                { $eq: ["$action", "ACCOUNT_LIMIT_UPDATE"] },
                                1,
                                0,
                              ],
                            },
                          },
                        },
                      },
                    ],
                    rows: [
                      { $sort: sortStage },
                      { $skip: (page - 1) * limit },
                      { $limit: limit },
                    ],
                  },
                },
              ],
              { session: mongoSession },
            )
            .toArray();

          rawSummary = aggResult?.summary?.[0] as
            | Record<string, unknown>
            | undefined;
          total = Number(rawSummary?.totalEvents ?? 0);
          totalPages = Math.max(1, Math.ceil(total / limit));
          safePage = Math.min(page, totalPages);

          rows = (aggResult?.rows ?? []) as Record<string, unknown>[];
          if (safePage !== page && total > 0) {
            rows = await db
              .collection("auditLogs")
              .aggregate(
                [
                  matchStage,
                  { $sort: sortStage },
                  { $skip: (safePage - 1) * limit },
                  { $limit: limit },
                ],
                { session: mongoSession },
              )
              .toArray();
          }
        },
        { readConcern: { level: "snapshot" } },
      );
    } finally {
      await mongoSession.endSession();
    }

    const logs = rows.map((doc) => ({
      id: (doc._id as ObjectId).toString(),
      actorId: String(doc.actorId ?? ""),
      actorName: String(doc.actorName ?? ""),
      actorEmail: String(doc.actorEmail ?? ""),
      action: String(doc.action ?? ""),
      targetType: String(doc.targetType ?? "account"),
      targetId: String(doc.targetId ?? ""),
      targetLabel: String(doc.targetLabel ?? ""),
      ...(doc.relatedResourceId
        ? { relatedResourceId: String(doc.relatedResourceId) }
        : {}),
      previousValues:
        doc.previousValues && typeof doc.previousValues === "object"
          ? (doc.previousValues as Record<string, unknown>)
          : {},
      newValues:
        doc.newValues && typeof doc.newValues === "object"
          ? (doc.newValues as Record<string, unknown>)
          : {},
      ...(doc.reason ? { reason: String(doc.reason) } : {}),
      createdAt: String(doc.createdAt ?? ""),
    }));

    return NextResponse.json(
      {
        success: true,
        message: "Governance audit logs fetched successfully.",
        data: logs,
        summary: {
          totalEvents: total,
          freezeEvents: Number(rawSummary?.freezeEvents ?? 0),
          unfreezeEvents: Number(rawSummary?.unfreezeEvents ?? 0),
          limitEvents: Number(rawSummary?.limitEvents ?? 0),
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
    console.error("GET /api/admin/audit-logs error:", error);
    return NextResponse.json(
      {
        success: false,
        message: "Failed to fetch governance audit logs.",
      },
      { status: 500 },
    );
  }
}
