import { NextRequest, NextResponse } from "next/server";
import client, { connectToDatabase } from "@/lib/db";
import { checkAdminRole } from "@/lib/checkRole";
import {
  TREASURY_COLLECTION,
  getTreasurySummary,
  recordTreasuryEntry,
} from "@/lib/treasury";
import type { ITreasurySummary } from "@/types/treasury.type";
import {
  MAX_TREASURY_REFERENCE_LENGTH,
  validateTreasuryAmount,
  validateTreasuryDescription,
} from "@/lib/treasury-validation";

function matchesExpenseRequest(
  existing: Record<string, unknown>,
  amount: number,
  description: string,
  reference?: string,
): boolean {
  return (
    existing.entryType === "BANK_EXPENSE" &&
    Number(existing.amount) === amount &&
    existing.description === description &&
    (!reference || existing.reference === reference)
  );
}

export async function POST(req: NextRequest) {
  try {
    const adminCheck = await checkAdminRole(
      "Unauthorized: Only Admin can record Bank Expenses.",
    );
    if (!adminCheck.ok) return adminCheck.response;

    const body = await req.json();
    const amountCheck = validateTreasuryAmount(body?.amount);
    const descriptionCheck = validateTreasuryDescription(
      body?.description,
      "Expense description / reason",
    );
    const reference = String(body?.reference ?? "")
      .trim()
      .slice(0, MAX_TREASURY_REFERENCE_LENGTH);
    const idempotencyKey =
      typeof body?.idempotencyKey === "string" && body.idempotencyKey.trim()
        ? body.idempotencyKey.trim()
        : undefined;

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
    const expenseLock = db.collection<{
      _id: string;
      createdAt?: string;
      sequence?: number;
    }>("treasuryWriteLocks");
    await expenseLock.updateOne(
      { _id: "bank-expenses" },
      { $setOnInsert: { createdAt: new Date().toISOString() } },
      { upsert: true },
    );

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
        // Force concurrent expense transactions to serialize before reading cash.
        await expenseLock.updateOne(
          { _id: "bank-expenses" },
          { $inc: { sequence: 1 } },
          { session: mongoSession },
        );

        if (idempotencyKey) {
          const existingIdem = await db
            .collection(TREASURY_COLLECTION)
            .findOne({ idempotencyKey }, { session: mongoSession });
          if (existingIdem) {
            if (
              !matchesExpenseRequest(
                existingIdem,
                amount,
                description,
                reference || undefined,
              )
            ) {
              throw new Error(
                "IDEMPOTENCY_CONFLICT: This idempotency key was already used for a different request.",
              );
            }
            responseEntryId = String(existingIdem.entryId);
            deduplicated = true;
            summary = await getTreasurySummary(db, mongoSession);
            return;
          }
        }

        const prevSummary = await getTreasurySummary(db, mongoSession);
        if (prevSummary.mainBankCashBalance < amount) {
          throw new Error(
            `INSUFFICIENT_CASH: Insufficient Main Bank Cash Balance (৳${prevSummary.mainBankCashBalance.toLocaleString("en-BD")}) to record an expense of ৳${amount.toLocaleString("en-BD")}.`,
          );
        }

        const resolvedRef = reference || `EXP-${Date.now()}`;
        const rec = await recordTreasuryEntry(
          db,
          {
            entryType: "BANK_EXPENSE",
            amount,
            description,
            reference: resolvedRef,
            idempotencyKey,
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
            action: "TREASURY_EXPENSE",
            targetType: "treasury",
            targetId: rec.entryId,
            targetLabel: resolvedRef,
            previousValues: {
              mainBankCashBalance: prevSummary.mainBankCashBalance,
            },
            newValues: {
              mainBankCashBalance: summary.mainBankCashBalance,
              amount,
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
            ? "Expense entry already recorded (idempotent)."
            : `Bank expense of ৳${amount.toLocaleString("en-BD")} recorded.`,
          data: { entryId: responseEntryId, summary },
        },
        { status: deduplicated ? 200 : 201 },
      );
    } catch (txErr: unknown) {
      const msg = (txErr as Error)?.message || "";
      if (msg.startsWith("INSUFFICIENT_CASH:")) {
        return NextResponse.json(
          {
            success: false,
            message: msg.replace("INSUFFICIENT_CASH: ", ""),
          },
          { status: 400 },
        );
      }
      if (msg.startsWith("IDEMPOTENCY_CONFLICT:")) {
        return NextResponse.json(
          {
            success: false,
            message: msg.replace("IDEMPOTENCY_CONFLICT: ", ""),
          },
          { status: 409 },
        );
      }
      if (
        typeof txErr === "object" &&
        txErr !== null &&
        (txErr as { code?: number }).code === 11000
      ) {
        const existingIdem = idempotencyKey
          ? await db
              .collection(TREASURY_COLLECTION)
              .findOne({ idempotencyKey })
          : null;
        if (existingIdem) {
          if (
            !matchesExpenseRequest(
              existingIdem,
              amount,
              description,
              reference || undefined,
            )
          ) {
            return NextResponse.json(
              {
                success: false,
                message:
                  "This idempotency key was already used for a different request.",
              },
              { status: 409 },
            );
          }
          const currentSummary: ITreasurySummary =
            await getTreasurySummary(db);
          return NextResponse.json(
            {
              success: true,
              deduplicated: true,
              message: "Expense entry already recorded (idempotent).",
              data: {
                entryId: String(existingIdem.entryId),
                summary: currentSummary,
              },
            },
            { status: 200 },
          );
        }
        return NextResponse.json(
          {
            success: false,
            message: "Duplicate treasury expense request detected.",
          },
          { status: 409 },
        );
      }
      throw txErr;
    } finally {
      await mongoSession.endSession();
    }
  } catch (error) {
    console.error("POST /api/admin/treasury/expenses error:", error);
    return NextResponse.json(
      { success: false, message: "Failed to record bank expense." },
      { status: 500 },
    );
  }
}
