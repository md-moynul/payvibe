import { NextRequest, NextResponse } from "next/server";
import type { Db } from "mongodb";
import client, { connectToDatabase } from "@/lib/db";
import { checkAdminRole } from "@/lib/checkRole";
import {
  TREASURY_COLLECTION,
  getTreasurySummary,
  recordTreasuryEntry,
} from "@/lib/treasury";
import {
  MAX_TREASURY_REFERENCE_LENGTH,
  validateTreasuryAmount,
  validateTreasuryDescription,
} from "@/lib/treasury-validation";

let singletonKeyIndexPromise: Promise<void> | null = null;

async function ensureSingletonKeyUniqueIndex(db: Db) {
  if (!singletonKeyIndexPromise) {
    singletonKeyIndexPromise = db
      .collection(TREASURY_COLLECTION)
      .createIndex(
        { singletonKey: 1 },
        {
          unique: true,
          name: "idx_treasuryLedger_singletonKey_unique_partial",
          partialFilterExpression: {
            singletonKey: { $type: "string", $gt: "" },
          },
        },
      )
      .then(() => undefined)
      .catch((err) => {
        singletonKeyIndexPromise = null;
        throw err;
      });
  }
  await singletonKeyIndexPromise;
}

export async function POST(req: NextRequest) {
  try {
    const adminCheck = await checkAdminRole(
      "Unauthorized: Only Admin can record Bank Capital.",
    );
    if (!adminCheck.ok) return adminCheck.response;

    const body = await req.json();
    const capitalType = String(body?.capitalType ?? "").trim();
    const amountCheck = validateTreasuryAmount(body?.amount);
    const descriptionCheck = validateTreasuryDescription(
      body?.description,
      "Description / reason",
    );
    const reference = String(body?.reference ?? "")
      .trim()
      .slice(0, MAX_TREASURY_REFERENCE_LENGTH);
    const idempotencyKey =
      typeof body?.idempotencyKey === "string" && body.idempotencyKey.trim()
        ? body.idempotencyKey.trim()
        : undefined;

    if (
      capitalType !== "INITIAL_CAPITAL" &&
      capitalType !== "ADDITIONAL_CAPITAL"
    ) {
      return NextResponse.json(
        {
          success: false,
          message:
            "capitalType must be INITIAL_CAPITAL or ADDITIONAL_CAPITAL.",
        },
        { status: 400 },
      );
    }

    if (!amountCheck.ok) {
      return NextResponse.json(
        { success: false, message: amountCheck.error },
        { status: 400 },
      );
    }

    if (!descriptionCheck.ok) {
      return NextResponse.json(
        { success: false, message: descriptionCheck.error },
        { status: 400 },
      );
    }

    const amount = amountCheck.value;
    const description = descriptionCheck.value;

    const db = await connectToDatabase();
    await ensureSingletonKeyUniqueIndex(db);

    const actorId = String(adminCheck.session.user.id ?? "");
    const actorName = String(adminCheck.session.user.name ?? "Admin");
    const actorEmail = String(adminCheck.session.user.email ?? "");
    const nowIso = new Date().toISOString();

    const mongoSession = client.startSession();
    try {
      let responseEntryId = "";
      let deduplicated = false;
      let summary = await getTreasurySummary(db);

      await mongoSession.withTransaction(async () => {
        if (idempotencyKey) {
          const existingIdem = await db
            .collection(TREASURY_COLLECTION)
            .findOne({ idempotencyKey }, { session: mongoSession });
          if (existingIdem) {
            if (
              capitalType === "INITIAL_CAPITAL" &&
              existingIdem.entryType !== "INITIAL_CAPITAL"
            ) {
              throw new Error(
                "INITIAL_EXISTS: Initial Capital has already been recorded.",
              );
            }
            responseEntryId = String(existingIdem.entryId);
            deduplicated = true;
            summary = await getTreasurySummary(db, mongoSession);
            return;
          }
        }

        if (capitalType === "INITIAL_CAPITAL") {
          const existingInitial = await db
            .collection(TREASURY_COLLECTION)
            .findOne(
              {
                $or: [
                  { singletonKey: "INITIAL_CAPITAL" },
                  { entryType: "INITIAL_CAPITAL" },
                ],
              },
              { session: mongoSession },
            );
          if (existingInitial) {
            throw new Error(
              "INITIAL_EXISTS: Initial Capital has already been recorded. Use Additional Capital for subsequent injections.",
            );
          }
        }

        const resolvedRef =
          reference ||
          (capitalType === "INITIAL_CAPITAL"
            ? "CAP-INITIAL"
            : `CAP-ADD-${Date.now()}`);

        const prevSummary = await getTreasurySummary(db, mongoSession);
        const rec = await recordTreasuryEntry(
          db,
          {
            entryType: capitalType,
            amount,
            description,
            reference: resolvedRef,
            idempotencyKey,
            ...(capitalType === "INITIAL_CAPITAL"
              ? { singletonKey: "INITIAL_CAPITAL" }
              : {}),
            actorId,
            actorName,
            actorEmail,
            actorRole: "admin",
            createdAt: nowIso,
          },
          mongoSession,
        );

        responseEntryId = rec.entryId;
        summary = await getTreasurySummary(db, mongoSession);

        await db.collection("auditLogs").insertOne(
          {
            actorId,
            actorName,
            actorEmail,
            action:
              capitalType === "INITIAL_CAPITAL"
                ? "TREASURY_INITIAL_CAPITAL"
                : "TREASURY_ADDITIONAL_CAPITAL",
            targetType: "treasury",
            targetId: rec.entryId,
            targetLabel: resolvedRef,
            previousValues: {
              mainBankCashBalance: prevSummary.mainBankCashBalance,
            },
            newValues: {
              mainBankCashBalance: summary.mainBankCashBalance,
              amount,
              capitalType,
            },
            reason: description,
            createdAt: nowIso,
          },
          { session: mongoSession },
        );
      });

      return NextResponse.json(
        {
          success: true,
          deduplicated,
          message: deduplicated
            ? "Capital entry already recorded (idempotent)."
            : `${capitalType === "INITIAL_CAPITAL" ? "Initial" : "Additional"} capital of ৳${amount.toLocaleString("en-BD")} recorded.`,
          data: { entryId: responseEntryId, summary },
        },
        { status: deduplicated ? 200 : 201 },
      );
    } catch (txErr: unknown) {
      const msg = (txErr as Error)?.message || "";
      if (msg.startsWith("INITIAL_EXISTS:")) {
        return NextResponse.json(
          {
            success: false,
            message: msg.replace("INITIAL_EXISTS: ", ""),
          },
          { status: 409 },
        );
      }
      if (
        typeof txErr === "object" &&
        txErr !== null &&
        (txErr as { code?: number }).code === 11000
      ) {
        const errMsg = String((txErr as { message?: string }).message ?? "");
        const isInitialConflict =
          errMsg.includes("singletonKey") ||
          capitalType === "INITIAL_CAPITAL";
        return NextResponse.json(
          {
            success: false,
            message: isInitialConflict
              ? "Initial Capital has already been recorded. Use Additional Capital for subsequent injections."
              : "Duplicate treasury capital request detected.",
          },
          { status: 409 },
        );
      }
      throw txErr;
    } finally {
      await mongoSession.endSession();
    }
  } catch (error) {
    console.error("POST /api/admin/treasury/capital error:", error);
    return NextResponse.json(
      { success: false, message: "Failed to record bank capital." },
      { status: 500 },
    );
  }
}
