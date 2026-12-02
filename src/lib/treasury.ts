import crypto from "node:crypto";
import type { ClientSession, Db, Document, Filter } from "mongodb";
import type {
  ITreasurySummary,
  TTreasuryEntryType,
} from "@/types/treasury.type";

export const TREASURY_COLLECTION = "treasuryLedger";

function round2(value: number): number {
  return Number(Number(value).toFixed(2));
}

export function generateTreasuryEntryId(prefix = "TRL"): string {
  const ts = Date.now().toString(36).toUpperCase();
  const rand = crypto.randomBytes(3).toString("hex").toUpperCase();
  return `${prefix}-${ts}-${rand}`;
}

export interface RecordTreasuryEntryInput {
  entryType: TTreasuryEntryType;
  amount: number;
  description: string;
  reference: string;
  sourceTransactionId?: string;
  sourceKey?: string;
  idempotencyKey?: string;
  singletonKey?: string;
  principalAmount?: number;
  interestRevenue?: number;
  actorId: string;
  actorName: string;
  actorEmail: string;
  actorRole: string;
  createdAt?: string;
}

function assertDuplicateEntryMatches(
  existing: Record<string, unknown>,
  input: RecordTreasuryEntryInput,
  amount: number,
): void {
  const matches =
    existing.entryType === input.entryType &&
    Number(existing.amount) === amount &&
    existing.description === input.description.trim() &&
    existing.reference === input.reference.trim() &&
    (input.principalAmount === undefined ||
      round2(-Number(existing.loanReceivableDelta ?? 0)) ===
        round2(input.principalAmount)) &&
    (input.interestRevenue === undefined ||
      Number(existing.interestRevenueDelta ?? 0) ===
        round2(input.interestRevenue)) &&
    (!input.sourceTransactionId ||
      existing.sourceTransactionId === input.sourceTransactionId) &&
    (!input.singletonKey || existing.singletonKey === input.singletonKey);

  if (!matches) {
    throw new Error(
      "TREASURY_DEDUPE_CONFLICT: A treasury deduplication key was reused for a different entry.",
    );
  }
}

/**
 * Computes canonical signed accounting deltas for each supported PayVibe operation.
 * - Internal transfers move liability between customers with zero net cash or liability impact.
 * - Transfer and withdrawal fees reduce customer liability and increase fee revenue without inflating external cash.
 */
export function computeAccountingDeltas(
  entryType: TTreasuryEntryType,
  amount: number,
  principalAmount = amount,
  interestRevenue = 0,
): {
  cashDelta: number;
  liabilityDelta: number;
  loanReceivableDelta: number;
  feeRevenueDelta: number;
  interestRevenueDelta: number;
  expenseDelta: number;
} {
  const positive = round2(amount);
  const principal = round2(principalAmount);
  const interest = round2(interestRevenue);

  switch (entryType) {
    case "INITIAL_CAPITAL":
    case "ADDITIONAL_CAPITAL":
      return {
        cashDelta: positive,
        liabilityDelta: 0,
        loanReceivableDelta: 0,
        feeRevenueDelta: 0,
        interestRevenueDelta: 0,
        expenseDelta: 0,
      };
    case "CUSTOMER_DEPOSIT":
      return {
        cashDelta: positive,
        liabilityDelta: positive,
        loanReceivableDelta: 0,
        feeRevenueDelta: 0,
        interestRevenueDelta: 0,
        expenseDelta: 0,
      };
    case "CUSTOMER_WITHDRAWAL":
      return {
        cashDelta: -positive,
        liabilityDelta: -positive,
        loanReceivableDelta: 0,
        feeRevenueDelta: 0,
        interestRevenueDelta: 0,
        expenseDelta: 0,
      };
    case "INTERNAL_TRANSFER":
      return {
        cashDelta: 0,
        liabilityDelta: 0,
        loanReceivableDelta: 0,
        feeRevenueDelta: 0,
        interestRevenueDelta: 0,
        expenseDelta: 0,
      };
    case "DEPOSIT_FEE":
    case "TRANSFER_FEE":
    case "WITHDRAWAL_FEE":
      return {
        cashDelta: 0,
        liabilityDelta: -positive,
        loanReceivableDelta: 0,
        feeRevenueDelta: positive,
        interestRevenueDelta: 0,
        expenseDelta: 0,
      };
    case "BANK_EXPENSE":
      return {
        cashDelta: -positive,
        liabilityDelta: 0,
        loanReceivableDelta: 0,
        feeRevenueDelta: 0,
        interestRevenueDelta: 0,
        expenseDelta: positive,
      };
    case "LOAN_DISBURSEMENT":
      return {
        cashDelta: 0,
        liabilityDelta: positive,
        loanReceivableDelta: positive,
        feeRevenueDelta: 0,
        interestRevenueDelta: 0,
        expenseDelta: 0,
      };
    case "LOAN_REPAYMENT":
      return {
        cashDelta: 0,
        liabilityDelta: -positive,
        loanReceivableDelta: -principal,
        feeRevenueDelta: 0,
        interestRevenueDelta: interest,
        expenseDelta: 0,
      };
  }
}

/**
 * Inserts an immutable treasury ledger entry inside an active MongoDB session.
 * Rejects non-positive/invalid amounts and enforces sourceKey/idempotencyKey deduplication.
 */
export async function recordTreasuryEntry(
  db: Db,
  input: RecordTreasuryEntryInput,
  session?: ClientSession,
): Promise<{ entryId: string; inserted: boolean }> {
  const amount = round2(input.amount);
  if (!Number.isFinite(amount) || amount <= 0) {
    throw new Error("INVALID_TREASURY_AMOUNT: Amount must be greater than 0.");
  }
  const principalAmount = round2(input.principalAmount ?? amount);
  const interestRevenue = round2(
    input.interestRevenue ?? amount - principalAmount,
  );
  if (
    input.entryType === "LOAN_REPAYMENT" &&
    (!Number.isFinite(principalAmount) ||
      !Number.isFinite(interestRevenue) ||
      principalAmount < 0 ||
      interestRevenue < 0 ||
      round2(principalAmount + interestRevenue) !== amount)
  ) {
    throw new Error(
      "INVALID_TREASURY_AMOUNT: Loan repayment principal and interest must add up to the repayment amount.",
    );
  }

  const col = db.collection(TREASURY_COLLECTION);
  const dedupeConditions: Filter<Document>[] = [];
  if (input.sourceKey) dedupeConditions.push({ sourceKey: input.sourceKey });
  if (input.idempotencyKey) {
    dedupeConditions.push({ idempotencyKey: input.idempotencyKey });
  }
  if (input.singletonKey) {
    dedupeConditions.push({ singletonKey: input.singletonKey });
  }
  const dedupeFilter: Filter<Document> | null =
    dedupeConditions.length > 0 ? { $or: dedupeConditions } : null;
  if (dedupeFilter) {
    const existing = await col.findOne(dedupeFilter, { session });
    if (existing) {
      assertDuplicateEntryMatches(existing, input, amount);
      return { entryId: String(existing.entryId), inserted: false };
    }
  }

  const deltas = computeAccountingDeltas(
    input.entryType,
    amount,
    principalAmount,
    interestRevenue,
  );
  const entryId = generateTreasuryEntryId();
  const createdAt = input.createdAt || new Date().toISOString();

  try {
    await col.insertOne(
      {
      entryId,
      entryType: input.entryType,
      amount,
      ...deltas,
      description: input.description.trim(),
      reference: input.reference.trim(),
      ...(input.sourceTransactionId
        ? { sourceTransactionId: input.sourceTransactionId }
        : {}),
      ...(input.sourceKey ? { sourceKey: input.sourceKey } : {}),
      ...(input.idempotencyKey ? { idempotencyKey: input.idempotencyKey } : {}),
      ...(input.singletonKey ? { singletonKey: input.singletonKey } : {}),
      actorId: input.actorId,
      actorName: input.actorName,
      actorEmail: input.actorEmail,
      actorRole: input.actorRole,
      immutable: true,
      createdAt,
      },
      { session },
    );
  } catch (error) {
    const isDuplicateKey =
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      (error as { code?: number }).code === 11000;
    if (!isDuplicateKey || !dedupeFilter || session) throw error;

    const existing = await col.findOne(dedupeFilter);
    if (!existing) throw error;
    assertDuplicateEntryMatches(existing, input, amount);
    return { entryId: String(existing.entryId), inserted: false };
  }

  return { entryId, inserted: true };
}

/**
 * Aggregates all live Treasury metrics directly from immutable ledger entries.
 */
export async function getTreasurySummary(
  db: Db,
  session?: ClientSession,
): Promise<ITreasurySummary> {
  const col = db.collection(TREASURY_COLLECTION);
  const [agg] = await col
    .aggregate(
      [
        {
          $group: {
            _id: null,
            mainBankCashBalance: { $sum: "$cashDelta" },
            customerDepositLiabilities: { $sum: "$liabilityDelta" },
            outstandingLoans: { $sum: "$loanReceivableDelta" },
            totalTransactionFeeRevenue: { $sum: "$feeRevenueDelta" },
            totalLoanInterestRevenue: { $sum: "$interestRevenueDelta" },
            totalBankExpenses: { $sum: "$expenseDelta" },
            initialBankCapital: {
              $sum: {
                $cond: [
                  { $eq: ["$entryType", "INITIAL_CAPITAL"] },
                  "$amount",
                  0,
                ],
              },
            },
            additionalCapital: {
              $sum: {
                $cond: [
                  { $eq: ["$entryType", "ADDITIONAL_CAPITAL"] },
                  "$amount",
                  0,
                ],
              },
            },
            totalCustomerDeposits: {
              $sum: {
                $cond: [
                  { $eq: ["$entryType", "CUSTOMER_DEPOSIT"] },
                  "$amount",
                  0,
                ],
              },
            },
            totalCustomerWithdrawals: {
              $sum: {
                $cond: [
                  { $eq: ["$entryType", "CUSTOMER_WITHDRAWAL"] },
                  "$amount",
                  0,
                ],
              },
            },
            totalEntries: { $sum: 1 },
          },
        },
      ],
      { session },
    )
    .toArray();

  if (!agg) {
    return {
      mainBankCashBalance: 0,
      initialBankCapital: 0,
      additionalCapital: 0,
      totalCustomerDeposits: 0,
      totalCustomerWithdrawals: 0,
      customerDepositLiabilities: 0,
      outstandingLoans: 0,
      totalTransactionFeeRevenue: 0,
      totalLoanInterestRevenue: 0,
      totalBankExpenses: 0,
      totalEntries: 0,
    };
  }

  return {
    mainBankCashBalance: round2(agg.mainBankCashBalance ?? 0),
    initialBankCapital: round2(agg.initialBankCapital ?? 0),
    additionalCapital: round2(agg.additionalCapital ?? 0),
    totalCustomerDeposits: round2(agg.totalCustomerDeposits ?? 0),
    totalCustomerWithdrawals: round2(agg.totalCustomerWithdrawals ?? 0),
    customerDepositLiabilities: round2(agg.customerDepositLiabilities ?? 0),
    outstandingLoans: round2(agg.outstandingLoans ?? 0),
    totalTransactionFeeRevenue: round2(agg.totalTransactionFeeRevenue ?? 0),
    totalLoanInterestRevenue: round2(agg.totalLoanInterestRevenue ?? 0),
    totalBankExpenses: round2(agg.totalBankExpenses ?? 0),
    totalEntries: Number(agg.totalEntries ?? 0),
  };
}
