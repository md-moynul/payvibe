import { ObjectId, type Db } from "mongodb";
import { normalizeUserRole } from "@/lib/role.helper";
import type { TKycStatus } from "@/types/customer.type";

interface ISessionUserLike {
  id?: string | null;
  email?: string | null;
  role?: string | null;
}

export function resolveCustomerKycStatus(user: Record<string, unknown>): {
  kycVerified: boolean;
  kycStatus: TKycStatus;
} {
  const isVerified =
    user.kycStatus === "Verified" ||
    (!user.kycStatus && user.kycVerified === true);

  const kycStatus: TKycStatus = isVerified
    ? "Verified"
    : user.kycStatus === "Rejected"
      ? "Rejected"
      : "Pending";

  return { kycVerified: isVerified, kycStatus };
}

export function buildCustomerAccountOwnershipFilter(
  userId: string,
  userEmail: string,
): Record<string, unknown> {
  const ownerConditions: Record<string, unknown>[] = [];
  const trimmedId = userId.trim();
  const normalizedEmail = userEmail.trim().toLowerCase();

  if (trimmedId) {
    const userIds: (string | ObjectId)[] = [trimmedId];
    if (ObjectId.isValid(trimmedId)) {
      userIds.push(new ObjectId(trimmedId));
    }
    const noOwnerId = { $in: [null, ""] };
    ownerConditions.push(
      {
        customerId: { $in: userIds },
        $or: [{ ownerId: { $in: userIds } }, { ownerId: noOwnerId }],
      },
      { customerId: noOwnerId, ownerId: { $in: userIds } },
    );
  }

  if (normalizedEmail) {
    const noOwnerId = { $in: [null, ""] };
    ownerConditions.push(
      {
        ownerEmail: normalizedEmail,
        customerId: noOwnerId,
        ownerId: noOwnerId,
      },
      {
        customerEmail: normalizedEmail,
        customerId: noOwnerId,
        ownerId: noOwnerId,
      },
    );
  }

  if (ownerConditions.length === 0) {
    return { _id: null };
  }

  return { $or: ownerConditions };
}

export async function findAuthenticatedUser(
  db: Db,
  sessionUser: ISessionUserLike,
) {
  const userId = String(sessionUser.id ?? "").trim();
  const userEmail = String(sessionUser.email ?? "")
    .trim()
    .toLowerCase();

  if (userId && ObjectId.isValid(userId)) {
    const byId = await db
      .collection("users")
      .findOne({ _id: new ObjectId(userId) });
    if (byId) return byId;
  }

  if (userEmail) {
    return db.collection("users").findOne({ email: userEmail });
  }

  return null;
}

export async function verifyCustomerBankingEligibility(
  db: Db,
  sessionUser: ISessionUserLike,
  options?: { requireActiveAccount?: boolean },
): Promise<
  | {
      ok: true;
      kycStatus: TKycStatus;
      kycVerified: boolean;
      role: string;
    }
  | { ok: false; status: number; message: string }
> {
  const role = normalizeUserRole(sessionUser.role);
  if (role === "admin" || role === "bank-staff") {
    return {
      ok: true,
      kycStatus: "Verified",
      kycVerified: true,
      role,
    };
  }

  const user = await findAuthenticatedUser(db, sessionUser);
  if (!user) {
    return {
      ok: false,
      status: 404,
      message: "Customer profile not found.",
    };
  }

  const normalizedStatus = String(user.status ?? "Active")
    .trim()
    .toLowerCase();
  if (
    user.isActive === false ||
    normalizedStatus === "inactive" ||
    normalizedStatus === "suspended" ||
    normalizedStatus === "blocked"
  ) {
    return {
      ok: false,
      status: 403,
      message:
        "Your customer profile is currently restricted. Please contact support.",
    };
  }

  const { kycVerified, kycStatus } = resolveCustomerKycStatus(user);
  if (!kycVerified) {
    return {
      ok: false,
      status: 403,
      message:
        kycStatus === "Rejected"
          ? "Your KYC verification was rejected. Banking services are unavailable until your KYC is approved."
          : "Your KYC verification is pending. Banking services become available after verification.",
    };
  }

  if (options?.requireActiveAccount) {
    const userId = String(sessionUser.id ?? user._id?.toString() ?? "").trim();
    const userEmail = String(sessionUser.email ?? user.email ?? "")
      .trim()
      .toLowerCase();
    const ownershipFilter = buildCustomerAccountOwnershipFilter(
      userId,
      userEmail,
    );

    const accounts = await db
      .collection("accounts")
      .find(ownershipFilter, { projection: { status: 1 } })
      .toArray();

    if (accounts.length === 0) {
      return {
        ok: false,
        status: 403,
        message:
          "No bank account is linked to your profile. Banking actions are available once an account is opened.",
      };
    }

    const hasActiveAccount = accounts.some(
      (acc) => String(acc.status ?? "Active") === "Active",
    );
    if (!hasActiveAccount) {
      return {
        ok: false,
        status: 403,
        message:
          "Your bank account is currently restricted. This banking action is disabled.",
      };
    }
  }

  return {
    ok: true,
    kycStatus,
    kycVerified,
    role,
  };
}
