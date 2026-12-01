import { NextRequest, NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import { auth } from "@/lib/auth";
import { connectToDatabase } from "@/lib/db";
import type {
  IAccount,
  TAccountStatus,
  TAccountType,
} from "@/types/account.type";
import { checkAdminRole, isStaffOrAdmin } from "@/lib/checkRole";

// TODO: Add audit log / activity tracking when account limits or Frozen status are updated

const ALLOWED_ACCOUNT_TYPES: TAccountType[] = [
  "Savings Account",
  "Current Account",
  "Business Account",
];

const ALLOWED_ACCOUNT_STATUSES: TAccountStatus[] = [
  "Active",
  "Frozen",
  "Inactive",
];

function normalizeAccountStatus(value: unknown): TAccountStatus {
  const status =
    typeof value === "string" && value.trim() ? value.trim() : "Active";
  return ALLOWED_ACCOUNT_STATUSES.includes(status as TAccountStatus)
    ? (status as TAccountStatus)
    : "Active";
}

function buildAccountFilter(rawId: string) {
  const filters: Record<string, unknown>[] = [
    { customerId: rawId },
    { ownerId: rawId },
  ];
  if (ObjectId.isValid(rawId)) {
    filters.unshift({ _id: new ObjectId(rawId) });
  }
  if (rawId.includes("@")) {
    filters.push({ ownerEmail: rawId.toLowerCase() });
  }
  return { $or: filters };
}

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const session = await auth();
    if (!session?.user) {
      return NextResponse.json(
        { success: false, message: "Unauthorized: Please sign in first." },
        { status: 401 },
      );
    }

    const { id } = await context.params;
    const rawId = decodeURIComponent(id ?? "").trim();

    if (!rawId) {
      return NextResponse.json(
        { success: false, message: "Account ID is required." },
        { status: 400 },
      );
    }

    const db = await connectToDatabase();
    const accountDoc = await db
      .collection("accounts")
      .findOne(buildAccountFilter(rawId));

    if (!accountDoc) {
      return NextResponse.json(
        { success: false, message: "Bank account not found." },
        { status: 404 },
      );
    }

    // Strict ownership verification for customers / non-staff users
    if (!isStaffOrAdmin(session.user.role)) {
      const userId = String(session.user.id ?? "").trim();
      const userEmail = String(session.user.email ?? "")
        .trim()
        .toLowerCase();

      const docCustomerId = String(accountDoc.customerId ?? "").trim();
      const docOwnerId = String(accountDoc.ownerId ?? "").trim();
      const docOwnerEmail = String(accountDoc.ownerEmail ?? "")
        .trim()
        .toLowerCase();
      const docCustomerEmail = String(accountDoc.customerEmail ?? "")
        .trim()
        .toLowerCase();

      const hasOwnerId = Boolean(docCustomerId || docOwnerId);
      const idMatches =
        Boolean(userId) &&
        (docCustomerId === userId || docOwnerId === userId);
      // Email only counts for legacy accounts with no owner id, never to
      // grant access to an account owned by a different user id.
      const emailMatches =
        Boolean(userEmail) &&
        !hasOwnerId &&
        (docOwnerEmail === userEmail || docCustomerEmail === userEmail);

      const isOwner = idMatches || emailMatches;

      if (!isOwner) {
        return NextResponse.json(
          {
            success: false,
            message:
              "Forbidden: You do not have permission to access this bank account.",
          },
          { status: 403 },
        );
      }
    }

    // TODO: Fetch owner details from users collection if ownerEmail/ownerPhone is needed on details page
    const account: IAccount = {
      id: accountDoc._id.toString(),
      accountNumber: String(accountDoc.accountNumber ?? ""),
      accountType: (accountDoc.accountType ??
        "Savings Account") as TAccountType,
      balance: Number(accountDoc.balance ?? 0),
      status: normalizeAccountStatus(accountDoc.status),
      currency: String(accountDoc.currency ?? "BDT"),
      ownerId: String(accountDoc.customerId ?? accountDoc.ownerId ?? ""),
      ownerName: String(accountDoc.ownerName ?? ""),
      dailyLimit: Number(accountDoc.dailyLimit ?? 50000),
      maxSingleTransaction: Number(accountDoc.maxSingleTransaction ?? 25000),
      minBalance: Number(accountDoc.minBalance ?? 0),
      statusReason: accountDoc.statusReason
        ? String(accountDoc.statusReason)
        : undefined,
      createdAt: String(accountDoc.createdAt ?? ""),
      updatedAt: accountDoc.updatedAt
        ? String(accountDoc.updatedAt)
        : undefined,
    };

    return NextResponse.json(
      {
        success: true,
        message: "Bank account fetched successfully.",
        data: account,
      },
      { status: 200 },
    );
  } catch (error) {
    console.error("Get account by id error:", error);
    return NextResponse.json(
      {
        success: false,
        message: "Internal server error while fetching account.",
      },
      { status: 500 },
    );
  }
}

function parseFiniteNumber(value: unknown): number | null {
  if (typeof value === "number") {
    return Number.isFinite(value) ? value : null;
  }
  if (typeof value === "string" && value.trim() !== "") {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : null;
  }
  return null;
}

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const roleCheck = await checkAdminRole(
      "Forbidden: Only Admin can modify account limits or status.",
    );
    if (!roleCheck.ok) return roleCheck.response;

    const { id } = await context.params;
    const rawId = decodeURIComponent(id ?? "").trim();

    if (!rawId) {
      return NextResponse.json(
        { success: false, message: "Account ID is required." },
        { status: 400 },
      );
    }

    const body = await req.json().catch(() => null);
    if (!body || typeof body !== "object") {
      return NextResponse.json(
        { success: false, message: "Invalid request payload." },
        { status: 400 },
      );
    }

    const db = await connectToDatabase();

    // Find account by account _id, customerId/ownerId, or customer email fallback
    const existingAccount = await db
      .collection("accounts")
      .findOne(buildAccountFilter(rawId));

    if (!existingAccount) {
      return NextResponse.json(
        { success: false, message: "Bank account not found." },
        { status: 404 },
      );
    }

    const updateFields: Record<string, unknown> = {
      updatedAt: new Date().toISOString(),
    };
    const atomicFilter: Record<string, unknown> = { _id: existingAccount._id };

    const hasTransactionLimitUpdates =
      body?.dailyLimit !== undefined ||
      body?.maxSingleTransaction !== undefined;

    if (hasTransactionLimitUpdates) {
      const observedLimits: Record<string, unknown> = {
        dailyLimit: existingAccount.dailyLimit,
        maxSingleTransaction: existingAccount.maxSingleTransaction,
      };

      atomicFilter.$and = atomicFilter.$and ?? [];
      for (const [field, observedValue] of Object.entries(observedLimits)) {
        if (observedValue === undefined || observedValue === null) {
          (atomicFilter.$and as Record<string, unknown>[]).push({
            $or: [
              { [field]: { $exists: false } },
              { [field]: null },
            ],
          });
        } else {
          (atomicFilter.$and as Record<string, unknown>[]).push({
            [field]: observedValue,
          });
        }
      }
    }
    if (body?.minBalance !== undefined) {
      const observedMinBalance = existingAccount.minBalance;
      atomicFilter.$and = atomicFilter.$and ?? [];
      if (observedMinBalance === undefined || observedMinBalance === null) {
        (atomicFilter.$and as Record<string, unknown>[]).push({
          $or: [
            { minBalance: { $exists: false } },
            { minBalance: null },
          ],
        });
      } else {
        (atomicFilter.$and as Record<string, unknown>[]).push({
          minBalance: observedMinBalance,
        });
      }
    }

    const hasLimitOrTypeUpdates =
      body?.accountType !== undefined ||
      body?.minBalance !== undefined ||
      body?.dailyLimit !== undefined ||
      body?.maxSingleTransaction !== undefined;

    // 1. Handle Status update (e.g., Freeze / Unfreeze)
    if (typeof body?.status === "string" && body.status.trim()) {
      const nextStatus = body.status.trim() as TAccountStatus;
      if (!ALLOWED_ACCOUNT_STATUSES.includes(nextStatus)) {
        return NextResponse.json(
          { success: false, message: "Invalid account status." },
          { status: 400 },
        );
      }

      const expectedStatus =
        typeof body?.expectedStatus === "string" && body.expectedStatus.trim()
          ? (body.expectedStatus.trim() as TAccountStatus)
          : undefined;
      const existingStatus = normalizeAccountStatus(existingAccount.status);

      if (expectedStatus && existingStatus !== expectedStatus) {
        return NextResponse.json(
          {
            success: false,
            message:
              "Account status was modified concurrently. Please refresh and try again.",
          },
          { status: 409 },
        );
      }

      if (!hasLimitOrTypeUpdates && existingStatus === nextStatus) {
        return NextResponse.json(
          {
            success: false,
            message: `Account is already ${nextStatus}.`,
          },
          { status: 409 },
        );
      }

      if (expectedStatus) {
        if (expectedStatus === "Active") {
          atomicFilter.$or = [
            { status: "Active" },
            { status: "Blocked" },
            { status: /^\s*(?:Active|Blocked)\s*$/ },
            { status: /^\s*$/ },
            { status: { $exists: false } },
            { status: null },
          ];
        } else {
          atomicFilter.status = expectedStatus;
        }
      } else if (!hasLimitOrTypeUpdates) {
        atomicFilter.status = { $ne: nextStatus };
      }

      updateFields.status = nextStatus;

      if (typeof body?.reason === "string" && body.reason.trim()) {
        updateFields.statusReason = body.reason.trim().slice(0, 300);
      } else if (nextStatus === "Active") {
        updateFields.statusReason = "";
      }
    }

    // 2. Handle Edit fields (accountType, minBalance, dailyLimit, maxSingleTransaction)
    if (body?.accountType !== undefined) {
      if (!ALLOWED_ACCOUNT_TYPES.includes(body.accountType)) {
        return NextResponse.json(
          { success: false, message: "Invalid account type." },
          { status: 400 },
        );
      }
      updateFields.accountType = body.accountType;
    }

    let nextMinBalance = Number(existingAccount.minBalance ?? 0);
    if (body?.minBalance !== undefined) {
      const parsed = parseFiniteNumber(body.minBalance);
      if (parsed === null || parsed < 0) {
        return NextResponse.json(
          {
            success: false,
            message: "Minimum balance must be a valid non-negative number.",
          },
          { status: 400 },
        );
      }
      nextMinBalance = parsed;
      updateFields.minBalance = parsed;
    }

    let nextDailyLimit = Number(existingAccount.dailyLimit ?? 50000);
    if (body?.dailyLimit !== undefined) {
      const parsed = parseFiniteNumber(body.dailyLimit);
      if (parsed === null || parsed <= 0) {
        return NextResponse.json(
          {
            success: false,
            message: "Daily transfer limit must be greater than zero.",
          },
          { status: 400 },
        );
      }
      nextDailyLimit = parsed;
      updateFields.dailyLimit = parsed;
    }

    let nextMaxSingle = Number(existingAccount.maxSingleTransaction ?? 25000);
    if (body?.maxSingleTransaction !== undefined) {
      const parsed = parseFiniteNumber(body.maxSingleTransaction);
      if (parsed === null || parsed <= 0) {
        return NextResponse.json(
          {
            success: false,
            message:
              "Maximum single transaction limit must be greater than zero.",
          },
          { status: 400 },
        );
      }
      nextMaxSingle = parsed;
      updateFields.maxSingleTransaction = parsed;
    }

    if (hasTransactionLimitUpdates && nextMaxSingle > nextDailyLimit) {
      return NextResponse.json(
        {
          success: false,
          message:
            "Maximum single transaction limit cannot exceed daily transfer limit.",
        },
        { status: 400 },
      );
    }

    const updatedDoc = await db
      .collection("accounts")
      .findOneAndUpdate(
        atomicFilter,
        { $set: updateFields },
        { returnDocument: "after" },
      );

    if (!updatedDoc) {
      return NextResponse.json(
        {
          success: false,
          message:
            "Concurrent account update detected. Please refresh and try again.",
        },
        { status: 409 },
      );
    }

    const updatedAccount: IAccount = {
      id: existingAccount._id.toString(),
      accountNumber: String(
        updatedDoc?.accountNumber ?? existingAccount.accountNumber ?? "",
      ),
      accountType: (updatedDoc?.accountType ??
        existingAccount.accountType) as TAccountType,
      balance: Number(updatedDoc?.balance ?? existingAccount.balance ?? 0),
      status: normalizeAccountStatus(
        updatedDoc?.status ?? existingAccount.status,
      ),
      currency: String(
        updatedDoc?.currency ?? existingAccount.currency ?? "BDT",
      ),
      ownerId: String(
        updatedDoc?.customerId ??
          updatedDoc?.ownerId ??
          existingAccount.ownerId ??
          "",
      ),
      ownerName: String(
        updatedDoc?.ownerName ?? existingAccount.ownerName ?? "",
      ),
      dailyLimit: Number(updatedDoc?.dailyLimit ?? nextDailyLimit),
      maxSingleTransaction: Number(
        updatedDoc?.maxSingleTransaction ?? nextMaxSingle,
      ),
      minBalance: Number(updatedDoc?.minBalance ?? nextMinBalance),
      statusReason: updatedDoc?.statusReason
        ? String(updatedDoc.statusReason)
        : undefined,
      createdAt: String(
        updatedDoc?.createdAt ?? existingAccount.createdAt ?? "",
      ),
      updatedAt: updatedDoc?.updatedAt
        ? String(updatedDoc.updatedAt)
        : undefined,
    };

    return NextResponse.json(
      {
        success: true,
        message: "Bank account updated successfully.",
        data: updatedAccount,
      },
      { status: 200 },
    );
  } catch (error) {
    console.error("Update account error:", error);
    return NextResponse.json(
      {
        success: false,
        message: "Internal server error while updating account.",
      },
      { status: 500 },
    );
  }
}