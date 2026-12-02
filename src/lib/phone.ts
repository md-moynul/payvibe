import {
  getCountries,
  parsePhoneNumberFromString,
  type CountryCode,
} from "libphonenumber-js/max";

export const PHONE_ERROR_MESSAGE =
  "Please enter a valid mobile number for the selected country.";

const SUPPORTED_COUNTRIES = new Set(getCountries());

/**
 * Normalizes a phone number to canonical E.164 format (`+<countryCode><nationalNumber>`).
 * Uses `defaultCountry` when the input does not already include a leading `+` dial prefix.
 * Returns `null` if the input is empty or invalid for its country.
 */
export function normalizePhoneNumber(
  raw: unknown,
  defaultCountry?: string
): string | null {
  if (typeof raw !== "string") return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;

  const compact = trimmed.replace(/[\s()-]+/g, "");
  const countryCode =
    typeof defaultCountry === "string"
      ? defaultCountry.trim().toUpperCase()
      : "";
  const country = SUPPORTED_COUNTRIES.has(countryCode as CountryCode)
    ? (countryCode as CountryCode)
    : undefined;

  // Support legacy Bangladesh 8801XXXXXXXXX input without a leading "+"
  const candidate =
    !compact.startsWith("+") && /^8801[3-9]\d{8}$/.test(compact)
      ? `+${compact}`
      : trimmed;

  const parsed = parsePhoneNumberFromString(candidate, {
    defaultCountry: country,
    extract: false,
  });
  if (!parsed || !parsed.isValid()) {
    return null;
  }

  const type = parsed.getType();
  if (type !== "MOBILE" && type !== "FIXED_LINE_OR_MOBILE") {
    return null;
  }

  // Enforce active Bangladesh mobile operator prefixes (013-019)
  if (parsed.country === "BD" && !/^\+8801[3-9]\d{8}$/.test(parsed.number)) {
    return null;
  }

  return parsed.number;
}

export function isValidPhoneNumber(
  raw: unknown,
  defaultCountry?: string
): boolean {
  return normalizePhoneNumber(raw, defaultCountry) !== null;
}

/**
 * Returns equivalent stored variants for duplicate checks.
 * Preserves legacy Bangladesh formats (`01...`, `8801...`) alongside E.164 (`+8801...`).
 */
export function getPhoneLookupVariants(normalizedE164: string): string[] {
  const bdMatch = /^\+880(1[3-9]\d{8})$/.exec(normalizedE164);
  if (bdMatch) {
    const subscriber = bdMatch[1];
    return [`+880${subscriber}`, `880${subscriber}`, `0${subscriber}`];
  }
  return [normalizedE164];
}
