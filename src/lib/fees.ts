import type { ClientSession, Db } from "mongodb";
import { DEFAULT_FEE_RATES } from "@/lib/fee-validation";
import type { IFeeHistoryEntry, IFeeSettings } from "@/types/fee.type";

export const FEE_SETTINGS_COLLECTION = "feeSettings";
export const FEE_HISTORY_COLLECTION = "feeHistory";
export const FEE_SETTINGS_KEY = "DEFAULT_FEES";

export async function getFeeSettings(
  db: Db,
  session?: ClientSession,
): Promise<IFeeSettings> {
  const doc = await db
    .collection(FEE_SETTINGS_COLLECTION)
    .findOne({ key: FEE_SETTINGS_KEY }, { session });

  if (!doc) {
    return {
      depositFeeRate: DEFAULT_FEE_RATES.depositFeeRate,
      withdrawalFeeRate: DEFAULT_FEE_RATES.withdrawalFeeRate,
      transferFeeRate: DEFAULT_FEE_RATES.transferFeeRate,
      isDefault: true,
      updatedAt: null,
      updatedById: "system",
      updatedByName: "System Default",
      updatedByEmail: "",
    };
  }

  return {
    depositFeeRate: Number(
      doc.depositFeeRate ?? DEFAULT_FEE_RATES.depositFeeRate,
    ),
    withdrawalFeeRate: Number(
      doc.withdrawalFeeRate ?? DEFAULT_FEE_RATES.withdrawalFeeRate,
    ),
    transferFeeRate: Number(
      doc.transferFeeRate ?? DEFAULT_FEE_RATES.transferFeeRate,
    ),
    isDefault: false,
    updatedAt: doc.updatedAt ? String(doc.updatedAt) : null,
    updatedById: String(doc.updatedById ?? ""),
    updatedByName: String(doc.updatedByName ?? "Admin"),
    updatedByEmail: String(doc.updatedByEmail ?? ""),
  };
}

export async function getFeeHistory(
  db: Db,
  limit = 15,
): Promise<IFeeHistoryEntry[]> {
  const docs = await db
    .collection(FEE_HISTORY_COLLECTION)
    .find({})
    .sort({ createdAt: -1 })
    .limit(limit)
    .toArray();

  return docs.map((doc) => ({
    id: doc._id.toString(),
    previousRates: {
      depositFeeRate: Number(
        doc.previousRates?.depositFeeRate ?? DEFAULT_FEE_RATES.depositFeeRate,
      ),
      withdrawalFeeRate: Number(
        doc.previousRates?.withdrawalFeeRate ??
          DEFAULT_FEE_RATES.withdrawalFeeRate,
      ),
      transferFeeRate: Number(
        doc.previousRates?.transferFeeRate ?? DEFAULT_FEE_RATES.transferFeeRate,
      ),
    },
    newRates: {
      depositFeeRate: Number(
        doc.newRates?.depositFeeRate ?? DEFAULT_FEE_RATES.depositFeeRate,
      ),
      withdrawalFeeRate: Number(
        doc.newRates?.withdrawalFeeRate ??
          DEFAULT_FEE_RATES.withdrawalFeeRate,
      ),
      transferFeeRate: Number(
        doc.newRates?.transferFeeRate ?? DEFAULT_FEE_RATES.transferFeeRate,
      ),
    },
    reason: doc.reason ? String(doc.reason) : undefined,
    actorId: String(doc.actorId ?? ""),
    actorName: String(doc.actorName ?? "Admin"),
    actorEmail: String(doc.actorEmail ?? ""),
    createdAt: String(doc.createdAt ?? ""),
  }));
}
