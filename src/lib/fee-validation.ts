export const DEFAULT_FEE_RATES = {
  depositFeeRate: 0,
  withdrawalFeeRate: 1,
  transferFeeRate: 0.5,
} as const;

export function validateFeeRate(
  raw: unknown,
  label = "Fee percentage",
): { ok: true; value: number } | { ok: false; error: string } {
  if (
    raw === null ||
    raw === undefined ||
    (typeof raw === "string" && raw.trim() === "")
  ) {
    return { ok: false, error: `${label} is required.` };
  }

  if (typeof raw !== "number" && typeof raw !== "string") {
    return {
      ok: false,
      error: `${label} must be a valid percentage between 0% and 100%.`,
    };
  }

  const num = typeof raw === "number" ? raw : Number(raw.trim());
  if (!Number.isFinite(num) || num < 0 || num > 100) {
    return {
      ok: false,
      error: `${label} must be a valid percentage between 0% and 100%.`,
    };
  }

  if (Math.abs(num * 100 - Math.round(num * 100)) > 1e-6) {
    return {
      ok: false,
      error: `${label} cannot have more than 2 decimal places.`,
    };
  }

  return { ok: true, value: Number(num.toFixed(2)) };
}

export function calculateFeeAmount(amount: number, ratePercent: number): number {
  if (!Number.isFinite(amount) || amount <= 0) return 0;
  if (!Number.isFinite(ratePercent) || ratePercent <= 0) return 0;
  return Number(((amount * ratePercent) / 100).toFixed(2));
}
