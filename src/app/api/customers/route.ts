import { NextRequest, NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import bcrypt from "bcryptjs";
import { connectToDatabase } from "@/lib/db";
import type { TAccountStatus } from "@/types/account.type";
import { checkRole } from "@/lib/checkRole";
import {
  PHONE_ERROR_MESSAGE,
  getPhoneLookupVariants,
  normalizePhoneNumber,
} from "@/lib/phone";

// TODO: Add search query & pagination support at DB query level when customer volume grows

function parsePositiveInteger(value: string | null, defaultValue: number) {
  if (value === null) return defaultValue;
  const parsed = Number(value);
  return Number.isSafeInteger(parsed) && parsed > 0 ? parsed : null;
}

function getJoinedAt(createdAt: unknown, id: ObjectId): string {
  if (createdAt instanceof Date && Number.isFinite(createdAt.getTime())) {
    return createdAt.toISOString();
  }
  if (typeof createdAt === "string" && createdAt.trim()) {
    const timestamp = Date.parse(createdAt);
    if (Number.isFinite(timestamp)) return createdAt;
  }
  return id.getTimestamp().toISOString();
}

export async function GET(req: NextRequest) {
  try {
    const roleCheck = await checkRole();
    if (!roleCheck.ok) return roleCheck.response;

    const { searchParams } = new URL(req.url);
    const search = String(searchParams.get("search") ?? "").trim().toLowerCase();
    const statusParam = String(searchParams.get("status") ?? "").trim();
    const kycStatusParam = String(searchParams.get("kycStatus") ?? "").trim();
    const sortParam = String(searchParams.get("sort") ?? "newest").trim();
    const pageParam = searchParams.get("page");
    const limitParam = searchParams.get("limit");

    const db = await connectToDatabase();

    const [users, accounts] = await Promise.all([
      db
        .collection("users")
        .find({ role: "customer" })
        .sort({ createdAt: -1 })
        .toArray(),
      db.collection("accounts").find({}).toArray(),
    ]);

    const accountByUserKey = new Map<
      string,
      {
        accountId: string;
        accountNumber: string;
        accountStatus: TAccountStatus;
        balance: number;
      }
    >();
    const accountsByUserKey = new Map<
      string,
      Map<string, (typeof accounts)[number]>
    >();

    for (const acc of accounts) {
      const accId = acc._id.toString();
      const accNumber = String(acc.accountNumber ?? "");
      const accStatus = (acc.status as TAccountStatus) ?? "Active";
      const balance = Number(acc.balance ?? 0);

      const cusId = String(acc.customerId ?? "").trim();
      const ownerId = String(acc.ownerId ?? "").trim();
      const ownerEmail = String(acc.ownerEmail ?? "")
        .trim()
        .toLowerCase();

      const entry = {
        accountId: accId,
        accountNumber: accNumber,
        accountStatus: accStatus,
        balance,
      };

      if (cusId) accountByUserKey.set(cusId, entry);
      if (ownerId) accountByUserKey.set(ownerId, entry);
      if (!cusId && !ownerId && ownerEmail) {
        accountByUserKey.set(ownerEmail, entry);
      }
      const ownerKeys = new Set(
        [cusId, ownerId, !cusId && !ownerId ? ownerEmail : ""].filter(Boolean),
      );
      for (const key of ownerKeys) {
        const accountEntries =
          accountsByUserKey.get(key) ?? new Map<string, (typeof accounts)[number]>();
        accountEntries.set(accId, acc);
        accountsByUserKey.set(key, accountEntries);
      }
    }

    const accountNumbersByCustomerId = new Map<string, string[]>();
    const allCustomers = users.map((u) => {
      const userId = u._id.toString();
      const userEmail = String(u.email ?? "")
        .trim()
        .toLowerCase();

      const customerAccountsById = new Map<string, (typeof accounts)[number]>();
      for (const key of [userId, userEmail].filter(Boolean)) {
        for (const [accountId, account] of accountsByUserKey.get(key) ?? []) {
          customerAccountsById.set(accountId, account);
        }
      }
      const customerAccounts = [...customerAccountsById.values()];
      accountNumbersByCustomerId.set(
        userId,
        customerAccounts.map((account) => String(account.accountNumber ?? "")),
      );

      const matchedAccount =
        accountByUserKey.get(userId) ||
        (userEmail ? accountByUserKey.get(userEmail) : undefined);
      const aggregatedBalance =
        customerAccounts.length > 0
          ? Number(
              customerAccounts
                .reduce((total, account) => total + Number(account.balance ?? 0), 0)
                .toFixed(2),
            )
          : undefined;

      const hasAccount =
        Boolean(matchedAccount) ||
        customerAccounts.length > 0 ||
        Number(u.accountsCount ?? 0) > 0;

      const isVerified =
        u.kycStatus === "Verified" ||
        (!u.kycStatus && Boolean(u.kycVerified));
      const kycStatus: "Verified" | "Pending" | "Rejected" = isVerified
        ? "Verified"
        : u.kycStatus === "Rejected"
          ? "Rejected"
          : "Pending";

      return {
        id: userId,
        name: String(u.name ?? ""),
        email: String(u.email ?? ""),
        phone: String(u.phone ?? ""),
        status: (u.status as "Active" | "Inactive" | "Flagged") ?? "Active",
        kycVerified: isVerified,
        kycStatus,
        kycVersion:
          typeof u.kycVersion === "number" &&
          Number.isSafeInteger(u.kycVersion) &&
          u.kycVersion >= 0
            ? u.kycVersion
            : 0,
        kycRejectionReason: u.kycRejectionReason
          ? String(u.kycRejectionReason)
          : undefined,
        kycReviewedAt: u.kycReviewedAt ? String(u.kycReviewedAt) : undefined,
        accountsCount:
          (customerAccounts.length > 0 ? customerAccounts.length : undefined) ??
          (hasAccount ? Number(u.accountsCount ?? 1) : 0),
        totalBalance:
          aggregatedBalance !== undefined
            ? aggregatedBalance
            : Number(u.totalBalance ?? matchedAccount?.balance ?? 0),
        joinedAt: getJoinedAt(u.createdAt, u._id),
        accountId: matchedAccount?.accountId,
        accountNumber: matchedAccount?.accountNumber,
        accountStatus: matchedAccount?.accountStatus,
      };
    });

    // Global summary metrics across all customers
    const summary = {
      totalCustomers: allCustomers.length,
      activeCustomers: allCustomers.filter((c) => c.status === "Active").length,
      verifiedCustomers: allCustomers.filter((c) => c.kycStatus === "Verified")
        .length,
      pendingKyc: allCustomers.filter((c) => c.kycStatus === "Pending").length,
      rejectedKyc: allCustomers.filter((c) => c.kycStatus === "Rejected").length,
    };

    // Apply server-side filtering
    let filtered = allCustomers.filter((c) => {
      if (statusParam && statusParam !== "ALL" && c.status !== statusParam) {
        return false;
      }
      if (
        kycStatusParam &&
        kycStatusParam !== "ALL" &&
        c.kycStatus !== kycStatusParam
      ) {
        return false;
      }
      if (search) {
        const matchName = c.name.toLowerCase().includes(search);
        const matchEmail = c.email.toLowerCase().includes(search);
        const matchPhone = c.phone.toLowerCase().includes(search);
        const matchId = c.id.toLowerCase().includes(search);
        const matchAcc = (accountNumbersByCustomerId.get(c.id) ?? []).some(
          (accountNumber) => accountNumber.toLowerCase().includes(search),
        );
        if (!matchName && !matchEmail && !matchPhone && !matchId && !matchAcc) {
          return false;
        }
      }
      return true;
    });

    // Apply server-side sorting
    filtered = [...filtered].sort((a, b) => {
      let comparison = 0;
      if (sortParam === "oldest") {
        comparison =
          new Date(a.joinedAt).getTime() - new Date(b.joinedAt).getTime();
      } else if (sortParam === "balance-high") {
        comparison = b.totalBalance - a.totalBalance;
      } else if (sortParam === "balance-low") {
        comparison = a.totalBalance - b.totalBalance;
      } else if (sortParam === "name-asc") {
        comparison = a.name.localeCompare(b.name);
      } else {
        comparison =
          new Date(b.joinedAt).getTime() - new Date(a.joinedAt).getTime();
      }
      if (comparison !== 0) return comparison;
      return a.id < b.id ? -1 : a.id > b.id ? 1 : 0;
    });

    // Apply optional pagination
    let paginatedData = filtered;
    let pagination:
      | { total: number; page: number; limit: number; totalPages: number }
      | undefined;

    if (searchParams.has("page") || searchParams.has("limit")) {
      const page = parsePositiveInteger(pageParam, 1);
      const requestedLimit = parsePositiveInteger(limitParam, 10);
      if (page === null || requestedLimit === null) {
        return NextResponse.json(
          {
            success: false,
            message: "Page and limit must be positive integers.",
          },
          { status: 400 },
        );
      }
      const limit = Math.min(100, requestedLimit);
      const total = filtered.length;
      const totalPages = Math.max(1, Math.ceil(total / limit));
      const safePage = Math.min(page, totalPages);
      const start = (safePage - 1) * limit;
      paginatedData = filtered.slice(start, start + limit);
      pagination = { total, page: safePage, limit, totalPages };
    }

    return NextResponse.json(
      {
        success: true,
        message: "Customers fetched successfully.",
        data: paginatedData,
        summary,
        ...(pagination ? { pagination } : {}),
      },
      { status: 200 },
    );
  } catch (error) {
    console.error("Get customers error:", error);
    return NextResponse.json(
      {
        success: false,
        message: "Internal server error while fetching customers.",
      },
      { status: 500 },
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const roleCheck = await checkRole();
    if (!roleCheck.ok) return roleCheck.response;

    const body = await req.json();
    const name = String(body?.name ?? "").trim();
    const email = String(body?.email ?? "")
      .trim()
      .toLowerCase();
    const phone = typeof body?.phone === "string" ? body.phone.trim() : "";
    const password = String(body?.password ?? "");
    const pin = String(body?.pin ?? "").trim();

    if (
      !name ||
      !email ||
      password.length < 6 ||
      !/^\d{4,6}$/.test(pin)
    ) {
      return NextResponse.json(
        {
          success: false,
          message:
            "Please provide valid name, email, phone, password (min 6 chars), and 4-6 digit PIN.",
        },
        { status: 400 },
      );
    }

    const canonicalPhone = normalizePhoneNumber(phone, "BD");
    if (!canonicalPhone) {
      return NextResponse.json(
        { success: false, message: PHONE_ERROR_MESSAGE },
        { status: 400 },
      );
    }

    const db = await connectToDatabase();
    const existingUser = await db.collection("users").findOne({ email });

    if (existingUser) {
      return NextResponse.json(
        {
          success: false,
          message: "A user with this email already exists.",
        },
        { status: 409 },
      );
    }

    if (
      await db.collection("users").findOne({
        $or: [
          { canonicalPhone },
          { phone: { $in: getPhoneLookupVariants(canonicalPhone) } },
        ],
      })
    ) {
      return NextResponse.json(
        {
          success: false,
          message: "A user with this mobile number already exists.",
        },
        { status: 409 },
      );
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const hashedPin = await bcrypt.hash(pin, 10);
    const createdAt = new Date().toISOString();

    const newCustomerDoc = {
      name,
      email,
      phone: canonicalPhone,
      canonicalPhone,
      passwordHash,
      pin: hashedPin,
      role: "customer",
      status: "Active",
      kycVerified: false,
      accountsCount: 0,
      totalBalance: 0,
      createdAt,
    };

    const insertResult = await db.collection("users").insertOne(newCustomerDoc);

    const createdCustomer = {
      id: insertResult.insertedId.toString(),
      name: newCustomerDoc.name,
      email: newCustomerDoc.email,
      phone: newCustomerDoc.phone,
      status: "Active" as const,
      kycVerified: false,
      accountsCount: 0,
      totalBalance: 0,
      joinedAt: createdAt,
    };

    return NextResponse.json(
      {
        success: true,
        message: "Customer registered successfully.",
        data: createdCustomer,
      },
      { status: 201 },
    );
  } catch (error) {
    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      (error as { code?: number }).code === 11000
    ) {
      return NextResponse.json(
        {
          success: false,
          message: "A user with this email or mobile number already exists.",
        },
        { status: 409 },
      );
    }
    console.error("Register customer error:", error);
    return NextResponse.json(
      {
        success: false,
        message: "Internal server error while registering customer.",
      },
      { status: 500 },
    );
  }
}