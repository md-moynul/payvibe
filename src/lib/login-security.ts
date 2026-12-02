import { timingSafeEqual } from "node:crypto";
import { isIP } from "node:net";
import type { Db, ObjectId } from "mongodb";

export const MAX_FAILED_ATTEMPTS = 5;

export const LOCKOUT_DURATIONS_MS = {
  level1: 5 * 60 * 1000, // 5 minutes
  level2: 30 * 60 * 1000, // 30 minutes
  level3: 60 * 60 * 1000, // 1 hour
  level4Plus: 24 * 60 * 60 * 1000, // 24 hours
} as const;

export const IP_RATE_LIMIT_WINDOW_MS = 10 * 60 * 1000; // 10 minutes
export const IP_RATE_LIMIT_MAX_ATTEMPTS = 30;

const TRUSTED_CLIENT_IP_HEADER = "x-payvibe-client-ip";
const TRUSTED_PROXY_TOKEN_HEADER = "x-payvibe-proxy-token";
let hasWarnedAboutTrustedProxy = false;
const loginRateLimitIndexInitializations = new WeakMap<Db, Promise<void>>();
const loginRateLimitIndexSpec = {
  key: { key: 1 },
  options: { unique: true, name: "idx_loginRateLimits_key_unique" },
};

interface IIndexDescription {
  key: Record<string, unknown>;
  unique?: boolean;
  partialFilterExpression?: unknown;
  sparse?: boolean;
}

interface IComparableIndexOptions {
  unique?: boolean;
  partialFilterExpression?: unknown;
  sparse?: boolean;
}

function keysMatch(
  a: Record<string, unknown>,
  b: Record<string, unknown>,
): boolean {
  const keysA = Object.keys(a || {});
  const keysB = Object.keys(b || {});
  return (
    keysA.length === keysB.length &&
    keysA.every((key, index) => keysA[index] === keysB[index] && a[key] === b[key])
  );
}

function normalizeIndexValue(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(normalizeIndexValue);
  if (!value || typeof value !== "object") return value;
  const normalized: Record<string, unknown> = {};
  for (const key of Object.keys(value).sort()) {
    normalized[key] = normalizeIndexValue(Reflect.get(value, key));
  }
  return normalized;
}

function valuesMatch(a: unknown, b: unknown): boolean {
  return (
    JSON.stringify(normalizeIndexValue(a)) ===
    JSON.stringify(normalizeIndexValue(b))
  );
}

function isEquivalentLoginRateLimitIndex(
  index: IIndexDescription,
): boolean {
  const options: IComparableIndexOptions = loginRateLimitIndexSpec.options;
  return (
    keysMatch(index.key, loginRateLimitIndexSpec.key) &&
    (!options.unique || Boolean(index.unique)) &&
    (options.partialFilterExpression
      ? valuesMatch(
          index.partialFilterExpression,
          options.partialFilterExpression,
        )
      : !index.partialFilterExpression) &&
    Boolean(index.sparse) === Boolean(options.sparse)
  );
}

function warnTrustedProxyUnavailable() {
  if (process.env.NODE_ENV !== "production" || hasWarnedAboutTrustedProxy) {
    return;
  }
  console.warn(
    "Trusted proxy IP metadata is unavailable; IP-based login rate limiting is disabled.",
  );
  hasWarnedAboutTrustedProxy = true;
}

export function isTrustedProxyConfigured(): boolean {
  return Boolean(process.env.AUTH_TRUSTED_PROXY_SECRET?.trim());
}

export function getClientIpFromRequest(request?: Request): string | null {
  const expectedToken = process.env.AUTH_TRUSTED_PROXY_SECRET;
  const providedToken = request?.headers.get(TRUSTED_PROXY_TOKEN_HEADER);
  const clientIp = request?.headers.get(TRUSTED_CLIENT_IP_HEADER)?.trim();
  if (!expectedToken || !providedToken || !clientIp) {
    warnTrustedProxyUnavailable();
    return null;
  }

  const expectedTokenBytes = Buffer.from(expectedToken);
  const providedTokenBytes = Buffer.from(providedToken);
  if (
    expectedTokenBytes.length !== providedTokenBytes.length ||
    !timingSafeEqual(expectedTokenBytes, providedTokenBytes) ||
    !isIP(clientIp)
  ) {
    warnTrustedProxyUnavailable();
    return null;
  }

  return clientIp;
}

async function ensureLoginRateLimitKeyIndex(db: Db): Promise<void> {
  const pendingInitialization = loginRateLimitIndexInitializations.get(db);
  if (pendingInitialization) {
    await pendingInitialization;
    return;
  }

  const collection = db.collection("loginRateLimits");
  const initialization = (async () => {
    const existingCollections = await db
      .listCollections({ name: "loginRateLimits" }, { nameOnly: true })
      .toArray();
    if (existingCollections.length > 0) {
      const indexes = await collection.indexes();
      if (indexes.some(isEquivalentLoginRateLimitIndex)) return;
    }

    await collection.createIndex(
      loginRateLimitIndexSpec.key,
      loginRateLimitIndexSpec.options,
    );
  })();
  loginRateLimitIndexInitializations.set(db, initialization);

  try {
    await initialization;
  } catch (error) {
    if (loginRateLimitIndexInitializations.get(db) === initialization) {
      loginRateLimitIndexInitializations.delete(db);
    }
    throw error;
  }
}

export function getRemainingSeconds(
  lockUntil: unknown,
  nowMs: number = Date.now(),
): number {
  const lockMs = typeof lockUntil === "number" ? lockUntil : 0;
  if (lockMs <= nowMs) return 0;
  return Math.max(1, Math.ceil((lockMs - nowMs) / 1000));
}

export async function checkAndIncrementIpRateLimit(
  db: Db,
  ip: string,
  nowMs: number = Date.now(),
): Promise<{ allowed: boolean; remainingSeconds: number }> {
  if (!isIP(ip)) {
    throw new Error("A valid trusted client IP is required for rate limiting.");
  }
  await ensureLoginRateLimitKeyIndex(db);
  const key = `ip:${ip}`;

  const result = await db.collection("loginRateLimits").findOneAndUpdate(
    { key },
    [
      {
        $set: {
          key,
          attempts: {
            $cond: [
              {
                $or: [
                  { $eq: [{ $type: "$windowExpiresAt" }, "missing"] },
                  { $lte: ["$windowExpiresAt", nowMs] },
                ],
              },
              1,
              { $add: [{ $ifNull: ["$attempts", 0] }, 1] },
            ],
          },
          windowExpiresAt: {
            $cond: [
              {
                $or: [
                  { $eq: [{ $type: "$windowExpiresAt" }, "missing"] },
                  { $lte: ["$windowExpiresAt", nowMs] },
                ],
              },
              nowMs + IP_RATE_LIMIT_WINDOW_MS,
              "$windowExpiresAt",
            ],
          },
          updatedAt: nowMs,
        },
      },
    ],
    { upsert: true, returnDocument: "after" },
  );

  const attempts = Number(result?.attempts ?? 1);
  const windowExpiresAt = Number(
    result?.windowExpiresAt ?? nowMs + IP_RATE_LIMIT_WINDOW_MS,
  );

  if (attempts > IP_RATE_LIMIT_MAX_ATTEMPTS) {
    return {
      allowed: false,
      remainingSeconds: getRemainingSeconds(windowExpiresAt, nowMs),
    };
  }

  return { allowed: true, remainingSeconds: 0 };
}

export async function recordFailedLoginAttempt(
  db: Db,
  userId: ObjectId,
  nowMs: number = Date.now(),
): Promise<{
  isLocked: boolean;
  remainingSeconds: number;
  lockoutLevel: number;
  failedLoginAttempts: number;
}> {
  const updated = await db.collection("users").findOneAndUpdate(
    { _id: userId },
    [
      {
        $set: {
          _currentlyLocked: {
            $gt: [{ $ifNull: ["$lockUntil", 0] }, nowMs],
          },
        },
      },
      {
        $set: {
          _nextAttempts: {
            $cond: [
              "$_currentlyLocked",
              { $ifNull: ["$failedLoginAttempts", 0] },
              { $add: [{ $ifNull: ["$failedLoginAttempts", 0] }, 1] },
            ],
          },
        },
      },
      {
        $set: {
          _shouldLockNow: {
            $and: [
              { $not: "$_currentlyLocked" },
              { $gte: ["$_nextAttempts", MAX_FAILED_ATTEMPTS] },
            ],
          },
        },
      },
      {
        $set: {
          lockoutLevel: {
            $cond: [
              "$_shouldLockNow",
              { $add: [{ $ifNull: ["$lockoutLevel", 0] }, 1] },
              { $ifNull: ["$lockoutLevel", 0] },
            ],
          },
          failedLoginAttempts: {
            $cond: ["$_shouldLockNow", 0, "$_nextAttempts"],
          },
          lockUntil: {
            $cond: [
              "$_currentlyLocked",
              "$lockUntil",
              {
                $cond: [
                  "$_shouldLockNow",
                  {
                    $add: [
                      nowMs,
                      {
                        $switch: {
                          branches: [
                            {
                              case: {
                                $eq: [
                                  {
                                    $add: [
                                      { $ifNull: ["$lockoutLevel", 0] },
                                      1,
                                    ],
                                  },
                                  1,
                                ],
                              },
                              then: LOCKOUT_DURATIONS_MS.level1,
                            },
                            {
                              case: {
                                $eq: [
                                  {
                                    $add: [
                                      { $ifNull: ["$lockoutLevel", 0] },
                                      1,
                                    ],
                                  },
                                  2,
                                ],
                              },
                              then: LOCKOUT_DURATIONS_MS.level2,
                            },
                            {
                              case: {
                                $eq: [
                                  {
                                    $add: [
                                      { $ifNull: ["$lockoutLevel", 0] },
                                      1,
                                    ],
                                  },
                                  3,
                                ],
                              },
                              then: LOCKOUT_DURATIONS_MS.level3,
                            },
                          ],
                          default: LOCKOUT_DURATIONS_MS.level4Plus,
                        },
                      },
                    ],
                  },
                  null,
                ],
              },
            ],
          },
        },
      },
      {
        $unset: ["_currentlyLocked", "_nextAttempts", "_shouldLockNow"],
      },
    ],
    { returnDocument: "after" },
  );

  const remainingSeconds = getRemainingSeconds(updated?.lockUntil, nowMs);
  return {
    isLocked: remainingSeconds > 0,
    remainingSeconds,
    lockoutLevel: Number(updated?.lockoutLevel ?? 0),
    failedLoginAttempts: Number(updated?.failedLoginAttempts ?? 0),
  };
}

export async function clearLoginLockoutIfUnlocked(
  db: Db,
  userId: ObjectId,
  nowMs: number = Date.now(),
): Promise<{ ok: boolean; remainingSeconds: number }> {
  const updated = await db.collection("users").findOneAndUpdate(
    {
      _id: userId,
      $or: [
        { lockUntil: null },
        { lockUntil: { $lte: nowMs } },
        { lockUntil: { $exists: false } },
      ],
    },
    {
      $set: {
        failedLoginAttempts: 0,
        lockoutLevel: 0,
        lockUntil: null,
      },
    },
    { returnDocument: "after" },
  );

  if (updated) {
    return { ok: true, remainingSeconds: 0 };
  }

  const fresh = await db
    .collection("users")
    .findOne({ _id: userId }, { projection: { lockUntil: 1 } });
  const remainingSeconds = getRemainingSeconds(fresh?.lockUntil, nowMs);
  return {
    ok: remainingSeconds === 0,
    remainingSeconds,
  };
}
