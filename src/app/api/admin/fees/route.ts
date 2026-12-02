import { NextRequest, NextResponse } from "next/server";
import client, { connectToDatabase } from "@/lib/db";
import { checkAdminRole } from "@/lib/checkRole";
import {
  FEE_HISTORY_COLLECTION,
  FEE_SETTINGS_COLLECTION,
  FEE_SETTINGS_KEY,
  getFeeHistory,
  getFeeSettings,
} from "@/lib/fees";
import { validateFeeRate } from "@/lib/fee-validation";
import { z } from "zod";

const feeUpdateSchema = z.object({
  depositFeeRate: z.union([z.number(), z.string()]),
  withdrawalFeeRate: z.union([z.number(), z.string()]),
  transferFeeRate: z.union([z.number(), z.string()]),
  reason: z.unknown().optional(),
});

function isDuplicateKeyError(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    error.code === 11000
  );
}

export async function GET() {
  try {
    const adminCheck = await checkAdminRole(
      "Unauthorized: Only Admin can view Transaction Fee Settings.",
    );
    if (!adminCheck.ok) return adminCheck.response;

    const db = await connectToDatabase();
    const [settings, history] = await Promise.all([
      getFeeSettings(db),
      getFeeHistory(db, 15),
    ]);

    return NextResponse.json(
      {
        success: true,
        message: "Transaction fee settings fetched successfully.",
        data: { settings, history },
      },
      { status: 200 },
    );
  } catch (error) {
    console.error("GET /api/admin/fees error:", error);
    return NextResponse.json(
      { success: false, message: "Failed to fetch fee settings." },
      { status: 500 },
    );
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const adminCheck = await checkAdminRole(
      "Unauthorized: Only Admin can update Transaction Fee Settings.",
    );
    if (!adminCheck.ok) return adminCheck.response;

    let requestBody: unknown;
    try {
      requestBody = await req.json();
    } catch {
      return NextResponse.json(
        { success: false, message: "Invalid JSON request body." },
        { status: 400 },
      );
    }

    const bodyResult = feeUpdateSchema.safeParse(requestBody);
    if (!bodyResult.success) {
      return NextResponse.json(
        { success: false, message: "Invalid request body." },
        { status: 400 },
      );
    }
    const body = bodyResult.data;

    const depositCheck = validateFeeRate(body.depositFeeRate, "Deposit Fee");
    if (!depositCheck.ok) {
      return NextResponse.json(
        { success: false, message: depositCheck.error },
        { status: 400 },
      );
    }

    const withdrawalCheck = validateFeeRate(
      body.withdrawalFeeRate,
      "Withdrawal Fee",
    );
    if (!withdrawalCheck.ok) {
      return NextResponse.json(
        { success: false, message: withdrawalCheck.error },
        { status: 400 },
      );
    }

    const transferCheck = validateFeeRate(
      body.transferFeeRate,
      "Internal Transfer Fee",
    );
    if (!transferCheck.ok) {
      return NextResponse.json(
        { success: false, message: transferCheck.error },
        { status: 400 },
      );
    }

    const reason =
      typeof body.reason === "string" ? body.reason.trim().slice(0, 300) : "";

    const newRates = {
      depositFeeRate: depositCheck.value,
      withdrawalFeeRate: withdrawalCheck.value,
      transferFeeRate: transferCheck.value,
    };

    const db = await connectToDatabase();
    const actorId = String(adminCheck.session.user.id ?? "");
    const actorName = String(adminCheck.session.user.name ?? "Admin");
    const actorEmail = String(adminCheck.session.user.email ?? "");
    const nowIso = new Date().toISOString();

    const mongoSession = client.startSession();
    try {
      await mongoSession.withTransaction(async () => {
        const previous = await getFeeSettings(db, mongoSession);
        const previousRates = {
          depositFeeRate: previous.depositFeeRate,
          withdrawalFeeRate: previous.withdrawalFeeRate,
          transferFeeRate: previous.transferFeeRate,
        };

        await db.collection(FEE_SETTINGS_COLLECTION).updateOne(
          { key: FEE_SETTINGS_KEY },
          {
            $set: {
              key: FEE_SETTINGS_KEY,
              ...newRates,
              updatedAt: nowIso,
              updatedById: actorId,
              updatedByName: actorName,
              updatedByEmail: actorEmail,
            },
          },
          { upsert: true, session: mongoSession },
        );

        await db.collection(FEE_HISTORY_COLLECTION).insertOne(
          {
            previousRates,
            newRates,
            ...(reason ? { reason } : {}),
            actorId,
            actorName,
            actorEmail,
            createdAt: nowIso,
          },
          { session: mongoSession },
        );

        await db.collection("auditLogs").insertOne(
          {
            actorId,
            actorName,
            actorEmail,
            action: "FEE_SETTINGS_UPDATE",
            targetType: "feeSettings",
            targetId: FEE_SETTINGS_KEY,
            targetLabel: "Transaction Fee Settings",
            previousValues: previousRates,
            newValues: newRates,
            reason: reason || "Admin updated transaction fee rates",
            createdAt: nowIso,
          },
          { session: mongoSession },
        );
      });
    } catch (error) {
      if (isDuplicateKeyError(error)) {
        return NextResponse.json(
          {
            success: false,
            message:
              "Fee settings were updated concurrently. Refresh and retry the request.",
          },
          { status: 409 },
        );
      }
      throw error;
    } finally {
      await mongoSession.endSession();
    }

    const [settings, history] = await Promise.all([
      getFeeSettings(db),
      getFeeHistory(db, 15),
    ]);

    return NextResponse.json(
      {
        success: true,
        message: "Transaction fee settings updated successfully.",
        data: { settings, history },
      },
      { status: 200 },
    );
  } catch (error) {
    console.error("PATCH /api/admin/fees error:", error);
    return NextResponse.json(
      { success: false, message: "Failed to update fee settings." },
      { status: 500 },
    );
  }
}
