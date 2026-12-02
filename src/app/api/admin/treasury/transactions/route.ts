import { NextRequest, NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/db";
import { checkAdminRole } from "@/lib/checkRole";
import { TREASURY_COLLECTION } from "@/lib/treasury";

function parseLocalDate(value: string): Date | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const calendarDate = new Date(`${value}T00:00:00.000Z`);
  if (
    Number.isNaN(calendarDate.getTime()) ||
    calendarDate.toISOString().slice(0, 10) !== value
  ) {
    return null;
  }
  return new Date(`${value}T00:00:00.000+06:00`);
}

export async function GET(req: NextRequest) {
  try {
    const adminCheck = await checkAdminRole(
      "Unauthorized: Only Admin can inspect Treasury ledger transactions.",
    );
    if (!adminCheck.ok) return adminCheck.response;

    const { searchParams } = new URL(req.url);
    const search = (searchParams.get("search") ?? "").trim();
    const entryType = (searchParams.get("entryType") ?? "").trim();
    const from = (searchParams.get("from") ?? "").trim();
    const to = (searchParams.get("to") ?? "").trim();
    const page = Math.max(1, Number(searchParams.get("page") ?? 1) || 1);
    const limit = Math.min(
      100,
      Math.max(1, Number(searchParams.get("limit") ?? 15) || 15),
    );

    const filter: Record<string, unknown> = {};

    if (entryType && entryType !== "ALL") {
      filter.entryType = entryType;
    }

    if (search) {
      const escaped = search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const regex = new RegExp(escaped, "i");
      filter.$or = [
        { entryId: regex },
        { description: regex },
        { reference: regex },
        { sourceTransactionId: regex },
        { actorEmail: regex },
      ];
    }

    if (from || to) {
      const range: Record<string, string> = {};
      const fromDate = from ? parseLocalDate(from) : null;
      const toDate = to ? parseLocalDate(to) : null;
      if ((from && !fromDate) || (to && !toDate)) {
        return NextResponse.json(
          { success: false, message: "Dates must use a valid YYYY-MM-DD value." },
          { status: 400 },
        );
      }
      if (fromDate && toDate && fromDate > toDate) {
        return NextResponse.json(
          { success: false, message: "'from' date must not be after 'to' date." },
          { status: 400 },
        );
      }
      if (fromDate) range.$gte = fromDate.toISOString();
      if (to) {
        const endExclusive = new Date(toDate!);
        endExclusive.setUTCDate(endExclusive.getUTCDate() + 1);
        range.$lt = endExclusive.toISOString();
      }
      filter.createdAt = range;
    }

    const db = await connectToDatabase();
    const col = db.collection(TREASURY_COLLECTION);

    const total = await col.countDocuments(filter);
    const totalPages = Math.max(1, Math.ceil(total / limit));
    const safePage = Math.min(page, totalPages);
    const skip = (safePage - 1) * limit;

    const docs = await col
      .find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .toArray();

    const data = docs.map((doc) => ({
      id: doc._id.toString(),
      entryId: String(doc.entryId ?? ""),
      entryType: String(doc.entryType ?? ""),
      amount: Number(doc.amount ?? 0),
      cashDelta: Number(doc.cashDelta ?? 0),
      liabilityDelta: Number(doc.liabilityDelta ?? 0),
      loanReceivableDelta: Number(doc.loanReceivableDelta ?? 0),
      feeRevenueDelta: Number(doc.feeRevenueDelta ?? 0),
      interestRevenueDelta: Number(doc.interestRevenueDelta ?? 0),
      expenseDelta: Number(doc.expenseDelta ?? 0),
      description: String(doc.description ?? ""),
      reference: String(doc.reference ?? ""),
      sourceTransactionId: doc.sourceTransactionId
        ? String(doc.sourceTransactionId)
        : undefined,
      actorId: String(doc.actorId ?? ""),
      actorName: String(doc.actorName ?? ""),
      actorEmail: String(doc.actorEmail ?? ""),
      actorRole: String(doc.actorRole ?? ""),
      createdAt: String(doc.createdAt ?? ""),
    }));

    return NextResponse.json(
      {
        success: true,
        message: "Treasury ledger transactions fetched successfully.",
        data,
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
    console.error("GET /api/admin/treasury/transactions error:", error);
    return NextResponse.json(
      {
        success: false,
        message: "Failed to fetch Treasury ledger transactions.",
      },
      { status: 500 },
    );
  }
}

function immutableMethodResponse() {
  return NextResponse.json(
    {
      success: false,
      message:
        "Treasury ledger entries are immutable and cannot be directly created, modified, or deleted.",
    },
    { status: 405 },
  );
}

export async function POST() {
  return immutableMethodResponse();
}

export async function PATCH() {
  return immutableMethodResponse();
}

export async function PUT() {
  return immutableMethodResponse();
}

export async function DELETE() {
  return immutableMethodResponse();
}
