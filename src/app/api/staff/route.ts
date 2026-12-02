import { NextRequest, NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import bcrypt from "bcryptjs";
import { checkAdminRole } from "@/lib/checkRole";
import { connectToDatabase } from "@/lib/db";
import {
  PHONE_ERROR_MESSAGE,
  getPhoneLookupVariants,
  normalizePhoneNumber,
} from "@/lib/phone";
import type {
  IStaff,
  IStaffPaginatedResponse,
  TStaffSortBy,
  TStaffStatus,
} from "@/types/staff.type";

const ALLOWED_STAFF_STATUSES: TStaffStatus[] = [
  "Active",
  "Inactive",
  "Suspended",
];
const ALLOWED_STAFF_ROLES = ["all", "bank-staff", "admin"] as const;
const ALLOWED_SORT_BY = [
  "newest",
  "oldest",
  "name-asc",
  "name-desc",
] as const;

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function parseBoundedInt(
  raw: string | null,
  fallback: number,
  min: number,
  max: number,
): number {
  if (raw === null || raw.trim() === "") return fallback;
  const parsed = Number(raw);
  if (!Number.isInteger(parsed) || parsed < min) return fallback;
  return Math.min(parsed, max);
}

function toDateString(value: unknown): string {
  if (typeof value === "string" && value.trim() !== "") {
    return value.slice(0, 10);
  }
  if (value instanceof Date && !Number.isNaN(value.getTime())) {
    return value.toISOString().slice(0, 10);
  }
  return new Date().toISOString().slice(0, 10);
}

interface IStaffDoc {
  _id: ObjectId;
  name?: unknown;
  email?: unknown;
  phone?: unknown;
  status?: unknown;
  createdAt?: unknown;
  updatedAt?: unknown;
}

function mapStaffDoc(doc: IStaffDoc): IStaff {
  const status = ALLOWED_STAFF_STATUSES.includes(doc.status as TStaffStatus)
    ? (doc.status as TStaffStatus)
    : "Active";

  return {
    id: doc._id.toString(),
    name: String(doc.name ?? ""),
    email: String(doc.email ?? ""),
    phone: String(doc.phone ?? ""),
    role: "bank-staff" as const,
    status,
    createdAt: toDateString(doc.createdAt),
    ...(doc.updatedAt !== undefined
      ? { updatedAt: toDateString(doc.updatedAt) }
      : {}),
  };
}

export async function GET(req: NextRequest) {
  try {
    const roleCheck = await checkAdminRole();
    if (!roleCheck.ok) return roleCheck.response;

    const db = await connectToDatabase();
    const collection = db.collection("users");
    const params = req.nextUrl.searchParams;

    // --- Validate query parameters with safe defaults ---
    const search = (params.get("search") ?? "").trim();
    const statusParam = (params.get("status") ?? "all").trim();
    const roleParam = (params.get("role") ?? "all").trim();
    const sortByParam = (params.get("sortBy") ?? "newest").trim();

    const status: TStaffStatus | "all" = ALLOWED_STAFF_STATUSES.includes(
      statusParam as TStaffStatus,
    )
      ? (statusParam as TStaffStatus)
      : "all";

    const role: (typeof ALLOWED_STAFF_ROLES)[number] = (
      ALLOWED_STAFF_ROLES as readonly string[]
    ).includes(roleParam)
      ? (roleParam as (typeof ALLOWED_STAFF_ROLES)[number])
      : "all";

    const sortBy: TStaffSortBy = (
      ALLOWED_SORT_BY as readonly string[]
    ).includes(sortByParam)
      ? (sortByParam as TStaffSortBy)
      : "newest";

    const hasPagination = params.has("page") || params.has("limit");
    const page = parseBoundedInt(params.get("page"), 1, 1, 1_000_000);
    const limit = parseBoundedInt(params.get("limit"), 10, 1, 100);

    // --- Build DB-level filter (staff scope is always bank-staff) ---
    const filter: Record<string, unknown> = { role: "bank-staff" };

    if (status !== "all") {
      filter.status = status;
    }

    // Only bank-staff are in scope; any other explicit role yields no rows.
    if (role !== "all" && role !== "bank-staff") {
      filter._id = null;
    }

    if (search) {
      const pattern = new RegExp(escapeRegExp(search), "i");
      filter.$or = [{ name: pattern }, { email: pattern }, { phone: pattern }];
    }

    // --- Sort mapping ---
    let sort: Record<string, 1 | -1> = { createdAt: -1 };
    if (sortBy === "oldest") sort = { createdAt: 1 };
    else if (sortBy === "name-asc") sort = { name: 1 };
    else if (sortBy === "name-desc") sort = { name: -1 };
    sort._id = 1;

    const total = await collection.countDocuments(filter);

    if (hasPagination) {
      const skip = (page - 1) * limit;
      const staffDocs = await collection
        .find(filter)
        .sort(sort)
        .skip(skip)
        .limit(limit)
        .toArray();

      const totalPages = total === 0 ? 0 : Math.ceil(total / limit);
      const body: IStaffPaginatedResponse = {
        success: true,
        message: "Bank staff fetched successfully.",
        data: staffDocs.map((doc) => mapStaffDoc(doc as IStaffDoc)),
        meta: { page, limit, total, totalPages },
      };

      return NextResponse.json(body, { status: 200 });
    }

    // --- Backward-compatible response (no pagination params supplied) ---
    const staffDocs = await collection.find(filter).sort(sort).toArray();
    const staffList = staffDocs.map((doc) => mapStaffDoc(doc as IStaffDoc));

    return NextResponse.json(
      {
        success: true,
        message: "Bank staff fetched successfully.",
        data: staffList,
      },
      { status: 200 },
    );
  } catch (error) {
    console.error("Get staff error:", error);
    return NextResponse.json(
      {
        success: false,
        message: "Internal server error while fetching staff.",
      },
      { status: 500 },
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const roleCheck = await checkAdminRole();
    if (!roleCheck.ok) return roleCheck.response;

    const body = await req.json();
    const name = String(body?.name ?? "").trim();
    const email = String(body?.email ?? "").trim().toLowerCase();
    const rawPhone = body?.phone;
    const phone = typeof rawPhone === "string" ? rawPhone.trim() : "";
    const password = String(body?.password ?? "");

    // TODO: Add branchCode or department field if your staff schema requires it
    if (!name || !email || password.length < 6) {
      return NextResponse.json(
        {
          success: false,
          message:
            "Please provide name, valid email, and password (min 6 chars).",
        },
        { status: 400 },
      );
    }

    const canonicalPhone = phone ? normalizePhoneNumber(phone, "BD") : null;
    if (
      rawPhone !== undefined &&
      rawPhone !== null &&
      (typeof rawPhone !== "string" || phone) &&
      !canonicalPhone
    ) {
      return NextResponse.json(
        { success: false, message: PHONE_ERROR_MESSAGE },
        { status: 400 },
      );
    }

    const db = await connectToDatabase();
    const users = db.collection("users");
    const existingUser = await users.findOne({ email });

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
      canonicalPhone &&
      (await users.findOne({
        $or: [
          { canonicalPhone },
          { phone: { $in: getPhoneLookupVariants(canonicalPhone) } },
        ],
      }))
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
    const nowIso = new Date().toISOString();

    const newStaffDoc = {
      name,
      email,
      phone: canonicalPhone ?? "",
      ...(canonicalPhone ? { canonicalPhone } : {}),
      passwordHash,
      role: "bank-staff",
      status: "Active",
      createdAt: nowIso,
    };

    const insertResult = await db.collection("users").insertOne(newStaffDoc);

    return NextResponse.json(
      {
        success: true,
        message: "Bank staff created successfully.",
        data: {
          id: insertResult.insertedId.toString(),
          name: newStaffDoc.name,
          email: newStaffDoc.email,
          phone: newStaffDoc.phone,
          role: "bank-staff" as const,
          status: "Active" as const,
          createdAt: nowIso.slice(0, 10),
        },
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
    console.error("Create staff error:", error);
    return NextResponse.json(
      {
        success: false,
        message: "Internal server error while creating staff.",
      },
      { status: 500 },
    );
  }
}