import { NextRequest, NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import { auth } from "@/lib/auth";
import client, { connectToDatabase } from "@/lib/db";
import type {
  IAccount,
  TAccountStatus,
  TAccountType,
} from "@/types/account.type";
import type { TAuditAction } from "@/types/audit.type";
import { checkAdminRole, isStaffOrAdmin } from "@/lib/checkRole";

const ALLOWED_ACCOUNT_TYPES: TAccountType[] = [
  "Savings Account",
  "Current Account",
  "Business Account",
];

const ALLOWED_ACCOUNT_STATUSES: TAccountStatus[] = [
  "Active",
  "Frozen",
  "Inactive",
  "Blocked",
];

function normalizeAccountStatus(value: unknown): TAccountStatus {
  const status =
    typeof value === "string" && value.trim() ? value.trim() : "Active";
  return ALLOWED_ACCOUNT_STATUSES.includes(status as TAccountStatus)
    ? (status as TAccountStatus)
    : "Active";
}

function storedLimit(value: unknown, fallback: number): number {
  return parseFiniteNumber(value) ?? fallback;
}

type AccountUpdateBody = {
  status?: TAccountStatus;
  expectedStatus?: TAccountStatus;
  reason?: string;
  accountType?: TAccountType;
  minBalance?: number;
  dailyLimit?: number;
  maxSingleTransaction?: number;
  expectedMinBalance?: number;
  expectedDailyLimit?: number;
  expectedMaxSingleTransaction?: number;
};

const ACCOUNT_UPDATE_FIELDS = new Set([
  "status",
  "expectedStatus",
  "reason",
  "accountType",
  "minBalance",
  "dailyLimit",
  "maxSingleTransaction",
  "expectedMinBalance",
  "expectedDailyLimit",
  "expectedMaxSingleTransaction",
]);

function parseAccountUpdateBody(value: unknown): AccountUpdateBody | null {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return null;
  }

  const record = value as Record<string, unknown>;
  if (Object.keys(record).some((field) => !ACCOUNT_UPDATE_FIELDS.has(field))) {
    return null;
  }

  const hasTransactionLimitUpdates =
    record.dailyLimit !== undefined ||
    record.maxSingleTransaction !== undefined;
  const hasSupportedUpdate = [
    "status",
    "accountType",
    "minBalance",
    "dailyLimit",
    "maxSingleTransaction",
  ].some((field) => record[field] !== undefined);
  if (!hasSupportedUpdate) return null;

  const parsed: AccountUpdateBody = {};
  for (const field of ["status", "expectedStatus"] as const) {
    const status = record[field];
    if (status === undefined) continue;
    if (
      typeof status !== "string" ||
      !ALLOWED_ACCOUNT_STATUSES.includes(status.trim() as TAccountStatus)
    ) {
      return null;
    }
    parsed[field] = status.trim() as TAccountStatus;
  }

  if (record.reason !== undefined) {
    if (typeof record.reason !== "string") return null;
    parsed.reason = record.reason;
  }
  if (record.accountType !== undefined) {
    if (
      typeof record.accountType !== "string" ||
      !ALLOWED_ACCOUNT_TYPES.includes(record.accountType as TAccountType)
    ) {
      return null;
    }
    parsed.accountType = record.accountType as TAccountType;
  }

  for (const field of [
    "minBalance",
    "dailyLimit",
    "maxSingleTransaction",
    "expectedMinBalance",
    "expectedDailyLimit",
    "expectedMaxSingleTransaction",
  ] as const) {
    const number = parseFiniteNumber(record[field]);
    if (record[field] !== undefined && number === null) return null;
    if (number !== null) parsed[field] = number;
  }

  if (
    hasTransactionLimitUpdates &&
    (parsed.expectedDailyLimit === undefined ||
      parsed.expectedMaxSingleTransaction === undefined)
  ) {
    return null;
  }
  if (
    record.minBalance !== undefined &&
    parsed.expectedMinBalance === undefined
  ) {
    return null;
  }

  return parsed;
}

function addObservedLimitFilter(
  filter: Record<string, unknown>,
  field: string,
  observedValue: number,
  responseDefault: number,
) {
  const conditions =
    (filter.$and as Record<string, unknown>[] | undefined) ?? [];
  if (observedValue === responseDefault) {
    conditions.push({
      $or: [
        { [field]: observedValue },
        { [field]: { $exists: false } },
        { [field]: null },
      ],
    });
  } else {
    conditions.push({ [field]: observedValue });
  }
  filter.$and = conditions;
}

function addObservedStatusFilter(
  filter: Record<string, unknown>,
  observedStatus: unknown,
) {
  const conditions =
    (filter.$and as Record<string, unknown>[] | undefined) ?? [];
  if (observedStatus === undefined) {
    conditions.push({ status: { $exists: false } });
  } else if (observedStatus === null) {
    conditions.push({ status: null }, { status: { $exists: true } });
  } else {
    conditions.push({ status: observedStatus });
  }
  filter.$and = conditions;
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
      dailyLimit: storedLimit(accountDoc.dailyLimit, 50000),
      maxSingleTransaction: storedLimit(accountDoc.maxSingleTransaction, 25000),
      minBalance: storedLimit(accountDoc.minBalance, 0),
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

    const body = parseAccountUpdateBody(await req.json().catch(() => null));
    if (!body) {
      return NextResponse.json(
        { success: false, message: "Invalid or unsupported account update." },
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
      if (
        body.expectedDailyLimit === undefined ||
        body.expectedMaxSingleTransaction === undefined
      ) {
        return NextResponse.json(
          { success: false, message: "Limit observations are required." },
          { status: 400 },
        );
      }
      addObservedLimitFilter(
        atomicFilter,
        "dailyLimit",
        body.expectedDailyLimit,
        50000,
      );
      addObservedLimitFilter(
        atomicFilter,
        "maxSingleTransaction",
        body.expectedMaxSingleTransaction,
        25000,
      );
    }
    if (body?.minBalance !== undefined) {
      if (body.expectedMinBalance === undefined) {
        return NextResponse.json(
          { success: false, message: "Limit observations are required." },
          { status: 400 },
        );
      }
      addObservedLimitFilter(
        atomicFilter,
        "minBalance",
        body.expectedMinBalance,
        0,
      );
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
        addObservedStatusFilter(atomicFilter, existingAccount.status);
      } else if (!hasLimitOrTypeUpdates) {
        atomicFilter.status = { $ne: nextStatus };
      }

      updateFields.status = nextStatus;

      if (typeof body?.reason === "string" && body.reason.trim()) {
        updateFields.statusReason = body.reason.trim().slice(0, 300);
      } else if (nextStatus === "Active" && existingStatus !== "Active") {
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
      updateFields.minBalance = parsed;
    }

    let nextDailyLimit =
      body.expectedDailyLimit ?? storedLimit(existingAccount.dailyLimit, 50000);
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

    let nextMaxSingle =
      body.expectedMaxSingleTransaction ??
      storedLimit(existingAccount.maxSingleTransaction, 25000);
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

    // Build append-only governance audit entries for changed fields
    const nowIso = new Date().toISOString();
    updateFields.updatedAt = nowIso;

    const actorId = String(roleCheck.session.user.id ?? "").trim();
    const actorName = String(
      roleCheck.session.user.name ?? roleCheck.session.user.email ?? "Admin",
    ).trim();
    const actorEmail = String(roleCheck.session.user.email ?? "")
      .trim()
      .toLowerCase();
    const actionReason =
      typeof body?.reason === "string" && body.reason.trim()
        ? body.reason.trim().slice(0, 300)
        : undefined;

    const auditEntryIds = {
      status: new ObjectId(),
      limits: new ObjectId(),
    };
    const buildAuditEntries = (
      currentAccount: Record<string, unknown>,
    ): Record<string, unknown>[] => {
      const entries: Record<string, unknown>[] = [];
      const previousStatus = normalizeAccountStatus(currentAccount.status);
      const statusChanged =
        typeof updateFields.status === "string" &&
        updateFields.status !== previousStatus;
      const statusReasonChanged =
        updateFields.statusReason !== undefined &&
        updateFields.statusReason !== currentAccount.statusReason;
      const currentTargetLabel = `${String(currentAccount.accountNumber ?? "")} (${String(currentAccount.ownerName ?? "Customer")})`;
      const currentRelatedResourceId = String(
        currentAccount.customerId ?? currentAccount.ownerId ?? "",
      ).trim();
      const targetId = String(currentAccount._id ?? "");

      if (statusChanged || statusReasonChanged) {
        const nextStatus = updateFields.status as TAccountStatus;
        const action: TAuditAction = statusChanged
          ? nextStatus === "Frozen"
            ? "ACCOUNT_FREEZE"
            : previousStatus === "Frozen" && nextStatus === "Active"
              ? "ACCOUNT_UNFREEZE"
              : "ACCOUNT_STATUS_UPDATE"
          : "ACCOUNT_STATUS_UPDATE";
        const previousValues: Record<string, unknown> = {};
        const newValues: Record<string, unknown> = {};
        if (statusChanged) {
          previousValues.status = previousStatus;
          newValues.status = nextStatus;
        }
        if (statusReasonChanged) {
          previousValues.statusReason = currentAccount.statusReason ?? null;
          newValues.statusReason = updateFields.statusReason;
        }

        entries.push({
          _id: auditEntryIds.status,
          actorId,
          actorName,
          actorEmail,
          action,
          targetType: "account",
          targetId,
          targetLabel: currentTargetLabel,
          ...(currentRelatedResourceId
            ? { relatedResourceId: currentRelatedResourceId }
            : {}),
          previousValues,
          newValues,
          ...(actionReason ? { reason: actionReason } : {}),
          createdAt: nowIso,
        });
      }

      const previousLimits: Record<string, unknown> = {};
      const nextLimits: Record<string, unknown> = {};
      for (const field of [
        "accountType",
        "dailyLimit",
        "maxSingleTransaction",
        "minBalance",
      ] as const) {
        if (
          updateFields[field] !== undefined &&
          updateFields[field] !== currentAccount[field]
        ) {
          previousLimits[field] = currentAccount[field] ?? null;
          nextLimits[field] = updateFields[field];
        }
      }
      if (Object.keys(nextLimits).length > 0) {
        entries.push({
          _id: auditEntryIds.limits,
          actorId,
          actorName,
          actorEmail,
          action: "ACCOUNT_LIMIT_UPDATE" satisfies TAuditAction,
          targetType: "account",
          targetId,
          targetLabel: currentTargetLabel,
          ...(currentRelatedResourceId
            ? { relatedResourceId: currentRelatedResourceId }
            : {}),
          previousValues: previousLimits,
          newValues: nextLimits,
          ...(actionReason ? { reason: actionReason } : {}),
          createdAt: nowIso,
        });
      }
      return entries;
    };

    // Execute account update + append-only audit log insertion atomically
    let updatedDoc: Record<string, unknown> | null = null;
    const mongoSession = client.startSession();
    try {
      await mongoSession.withTransaction(async () => {
        const currentAccount = await db
          .collection("accounts")
          .findOne(atomicFilter, { session: mongoSession });
        if (!currentAccount) {
          throw new Error("CONCURRENT_CONFLICT");
        }

        updatedDoc = await db
          .collection("accounts")
          .findOneAndUpdate(
            atomicFilter,
            { $set: updateFields },
            {
              session: mongoSession,
              returnDocument: "after",
              includeResultMetadata: false,
            },
          );

        if (!updatedDoc) {
          throw new Error("CONCURRENT_CONFLICT");
        }

        const auditEntries = buildAuditEntries(
          currentAccount as Record<string, unknown>,
        );
        if (auditEntries.length > 0) {
          await db
            .collection("auditLogs")
            .insertMany(auditEntries, { session: mongoSession });
        }
      });
    } catch (txError: unknown) {
      if ((txError as Error)?.message === "CONCURRENT_CONFLICT") {
        return NextResponse.json(
          {
            success: false,
            message:
              "Concurrent account update detected. Please refresh and try again.",
          },
          { status: 409 },
        );
      }
      throw txError;
    } finally {
      await mongoSession.endSession();
    }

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

    const docAfter = updatedDoc as Record<string, unknown>;
    const updatedAccount: IAccount = {
      id: existingAccount._id.toString(),
      accountNumber: String(
        docAfter.accountNumber ?? existingAccount.accountNumber ?? "",
      ),
      accountType: (docAfter.accountType ??
        existingAccount.accountType) as TAccountType,
      balance: Number(docAfter.balance ?? existingAccount.balance ?? 0),
      status: normalizeAccountStatus(
        docAfter.status ?? existingAccount.status,
      ),
      currency: String(
        docAfter.currency ?? existingAccount.currency ?? "BDT",
      ),
      ownerId: String(
        docAfter.customerId ??
          docAfter.ownerId ??
          existingAccount.ownerId ??
          "",
      ),
      ownerName: String(
        docAfter.ownerName ?? existingAccount.ownerName ?? "",
      ),
      dailyLimit: storedLimit(docAfter.dailyLimit, 50000),
      maxSingleTransaction: storedLimit(docAfter.maxSingleTransaction, 25000),
      minBalance: storedLimit(docAfter.minBalance, 0),
      statusReason: docAfter.statusReason
        ? String(docAfter.statusReason)
        : undefined,
      createdAt: String(
        docAfter.createdAt ?? existingAccount.createdAt ?? "",
      ),
      updatedAt: docAfter.updatedAt ? String(docAfter.updatedAt) : undefined,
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