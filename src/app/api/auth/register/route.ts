import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { connectToDatabase } from "@/lib/db";
import {
  PHONE_ERROR_MESSAGE,
  getPhoneLookupVariants,
  normalizePhoneNumber,
} from "@/lib/phone";

function getDuplicateKeyErrorMessage(error: unknown): string | null {
  if (!error || typeof error !== "object") return null;
  const mongoErr = error as {
    code?: number;
    keyPattern?: Record<string, unknown>;
    message?: string;
  };
  if (mongoErr.code !== 11000) return null;

  if (
    mongoErr.keyPattern?.phone ||
    mongoErr.keyPattern?.canonicalPhone ||
    mongoErr.message?.toLowerCase().includes("phone")
  ) {
    return "An account with this mobile number already exists.";
  }
  if (mongoErr.keyPattern?.email || mongoErr.message?.includes("email")) {
    return "An account with this email already exists.";
  }
  return "An account with these details already exists.";
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const name = typeof body.name === "string" ? body.name.trim() : "";
    const email =
      typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
    const password = typeof body.password === "string" ? body.password : "";
    const phoneCountry =
      typeof body.phoneCountry === "string" ? body.phoneCountry : "BD";
    const normalizedPhone = normalizePhoneNumber(body.phone, phoneCountry);

    if (!name || !email || password.length < 6) {
      return NextResponse.json(
        {
          error:
            "Name, valid email, and password (minimum 6 characters) are required.",
        },
        { status: 400 }
      );
    }

    if (!normalizedPhone) {
      return NextResponse.json(
        { error: PHONE_ERROR_MESSAGE },
        { status: 400 }
      );
    }

    const db = await connectToDatabase();
    const usersCollection = db.collection("users");

    const existingEmail = await usersCollection.findOne({ email });
    if (existingEmail) {
      return NextResponse.json(
        { error: "An account with this email already exists." },
        { status: 409 }
      );
    }

    const existingPhone = await usersCollection.findOne({
      $or: [
        { canonicalPhone: normalizedPhone },
        { phone: { $in: getPhoneLookupVariants(normalizedPhone) } },
      ],
    });
    if (existingPhone) {
      return NextResponse.json(
        { error: "An account with this mobile number already exists." },
        { status: 409 }
      );
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const role = "customer";

    const result = await usersCollection.insertOne({
      name,
      email,
      phone: normalizedPhone,
      canonicalPhone: normalizedPhone,
      phoneVerified: false,
      passwordHash,
      role,
      status: "Active",
      isActive: true,
      totalBalance: 0,
      accountsCount: 0,
      createdAt: new Date().toISOString(),
    });

    return NextResponse.json(
      {
        message: "Account created successfully.",
        user: {
          id: result.insertedId.toString(),
          name,
          email,
          phone: normalizedPhone,
          phoneVerified: false,
          role,
        },
      },
      { status: 201 }
    );
  } catch (error) {
    const duplicateMessage = getDuplicateKeyErrorMessage(error);
    if (duplicateMessage) {
      return NextResponse.json({ error: duplicateMessage }, { status: 409 });
    }

    console.error("Register error:", error);
    return NextResponse.json(
      { error: "Internal server error while registering user." },
      { status: 500 }
    );
  }
}