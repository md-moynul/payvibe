export const MAX_TREASURY_DESCRIPTION_LENGTH = 300;
export const MAX_TREASURY_REFERENCE_LENGTH = 100;
export const MAX_TREASURY_AMOUNT = 1_000_000_000_000;

export function validateTreasuryAmount(
  raw: unknown,
): { ok: true; value: number } | { ok: false; error: string } {
  if (raw === null || raw === undefined || raw === "") {
    return { ok: false, error: "Amount is required." };
  }

  const num = typeof raw === "number" ? raw : Number(String(raw).trim());
  if (!Number.isFinite(num) || num <= 0) {
    return {
      ok: false,
      error: "Amount must be a valid number greater than zero.",
    };
  }

  if (num > MAX_TREASURY_AMOUNT) {
    return {
      ok: false,
      error: "Amount exceeds the maximum supported limit.",
    };
  }

  // Enforce at most 2 decimal places (monetary precision)
  if (Math.abs(num * 100 - Math.round(num * 100)) > 1e-6) {
    return {
      ok: false,
      error: "Amount cannot have more than 2 decimal places.",
    };
  }

  return { ok: true, value: Number(num.toFixed(2)) };
}

export function validateTreasuryDescription(
  raw: unknown,
  label = "Description / reason",
): { ok: true; value: string } | { ok: false; error: string } {
  if (typeof raw !== "string") {
    return { ok: false, error: `${label} is required.` };
  }

  const trimmed = raw.trim();
  if (!trimmed) {
    return {
      ok: false,
      error: `${label} is required and cannot be empty or whitespace.`,
    };
  }

  if (trimmed.length > MAX_TREASURY_DESCRIPTION_LENGTH) {
    return {
      ok: false,
      error: `${label} must be ${MAX_TREASURY_DESCRIPTION_LENGTH} characters or fewer.`,
    };
  }

  return { ok: true, value: trimmed };
}
