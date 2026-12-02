/**
 * LOW-01: Idempotent MongoDB Index Setup & Verification Script
 *
 * Usage:
 *   node --env-file=.env scripts/ensure-indexes.mjs           (dry-run inspection)
 *   node --env-file=.env scripts/ensure-indexes.mjs --apply   (migrate canonical phones and create missing indexes)
 *
 * Pause phone-writing endpoints during --apply and rollout. Resume them only
 * after all application instances write canonicalPhone. Collisions are retained.
 *
 * Rules:
 * - Inspects existing indexes before creating anything.
 * - Never drops existing indexes.
 * - Checks for duplicate values before creating unique indexes.
 * - Handles missing, null, and empty idempotency keys safely using a partial filter expression.
 */

import { MongoClient } from "mongodb";
import { parsePhoneNumberFromString } from "libphonenumber-js/max";

const uri = process.env.MONGODB_URI;
const dbName = process.env.MONGODB_DB_NAME || "pay-vibe_db";

if (!uri) {
  console.error("Missing MONGODB_URI environment variable.");
  process.exit(1);
}

const isApply = process.argv.includes("--apply");

function keysMatch(a, b) {
  const keysA = Object.keys(a || {});
  const keysB = Object.keys(b || {});
  if (keysA.length !== keysB.length) return false;
  return keysA.every((k, i) => k === keysB[i] && a[k] === b[k]);
}

function valuesMatch(a, b) {
  const normalize = (value) => {
    if (Array.isArray(value)) return value.map(normalize);
    if (!value || typeof value !== "object") return value;
    return Object.fromEntries(
      Object.keys(value)
        .sort()
        .map((key) => [key, normalize(value[key])]),
    );
  };
  return JSON.stringify(normalize(a)) === JSON.stringify(normalize(b));
}

async function checkDuplicates(col, field, extraMatch = {}) {
  const pipeline = [
    ...(Object.keys(extraMatch).length > 0 ? [{ $match: extraMatch }] : []),
    { $group: { _id: `$${field}`, count: { $sum: 1 } } },
    { $match: { count: { $gt: 1 } } },
    { $limit: 5 },
  ];
  return col.aggregate(pipeline).toArray();
}

function canonicalizePhone(raw) {
  if (typeof raw !== "string" || !raw.trim()) return null;
  const compact = raw.trim().replace(/[\s()-]+/g, "");
  const candidate =
    !compact.startsWith("+") && /^8801[3-9]\d{8}$/.test(compact)
      ? `+${compact}`
      : raw.trim();
  const parsed = parsePhoneNumberFromString(candidate, "BD");
  if (!parsed || !parsed.isValid()) return null;
  if (parsed.country === "BD" && !/^\+8801[3-9]\d{8}$/.test(parsed.number)) {
    return null;
  }
  return parsed.number;
}

async function prepareCanonicalPhones(col, apply) {
  const docs = await col
    .find({
      $or: [
        { phone: { $type: "string" } },
        { canonicalPhone: { $exists: true } },
      ],
    })
    .project({ phone: 1, canonicalPhone: 1 })
    .toArray();
  const byCanonicalPhone = new Map();
  const invalidDocs = [];

  for (const doc of docs) {
    const canonicalPhone =
      canonicalizePhone(doc.phone) ?? canonicalizePhone(doc.canonicalPhone);
    if (!canonicalPhone) {
      invalidDocs.push(doc);
      continue;
    }
    const group = byCanonicalPhone.get(canonicalPhone) ?? [];
    group.push(doc);
    byCanonicalPhone.set(canonicalPhone, group);
  }

  let duplicateGroups = 0;
  const assignments = [];
  const removals = [];
  for (const [canonicalPhone, group] of byCanonicalPhone) {
    group.sort((a, b) => a._id.toString().localeCompare(b._id.toString()));
    const winner =
      group.find((doc) => doc.canonicalPhone === canonicalPhone) ?? group[0];
    if (group.length > 1) {
      duplicateGroups += 1;
      console.warn(
        `[PHONE COLLISION] ${group.length} existing users normalize to one phone; retaining all records and assigning the canonical key to user ${winner._id}.`,
      );
    }

    for (const doc of group) {
      if (doc._id.equals(winner._id)) {
        if (doc.canonicalPhone !== canonicalPhone) {
          assignments.push({ doc, canonicalPhone });
          if (doc.canonicalPhone !== undefined) removals.push(doc);
        }
      } else if (doc.canonicalPhone !== undefined) {
        removals.push(doc);
      }
    }
  }

  for (const doc of invalidDocs) {
    if (doc.canonicalPhone !== undefined) {
      removals.push(doc);
    }
  }

  if (apply) {
    for (const doc of removals) {
      await col.updateOne(
        { _id: doc._id },
        { $unset: { canonicalPhone: "" } },
      );
    }
    for (const { doc, canonicalPhone } of assignments) {
      await col.updateOne(
        { _id: doc._id },
        { $set: { canonicalPhone } },
      );
    }
  }

  const updates = assignments.length + removals.length;
  console.log(
    `[${apply ? "MIGRATED" : "MIGRATION PLAN"}] canonicalPhone: ${updates} user records to update; ${duplicateGroups} duplicate groups preserved without deleting records.`,
  );
  return { ok: true };
}

const INDEX_SPECS = [
  {
    collection: "loginRateLimits",
    name: "idx_loginRateLimits_key_unique",
    key: { key: 1 },
    options: { unique: true, name: "idx_loginRateLimits_key_unique" },
    preCheck: async (col) => {
      const dups = await checkDuplicates(col, "key");
      if (dups.length > 0) {
        return {
          ok: false,
          reason: `Duplicate loginRateLimits.key values found (${dups.length} groups); resolve them before creating the unique index.`,
        };
      }
      return { ok: true };
    },
  },
  {
    collection: "feeSettings",
    name: "idx_feeSettings_key_unique",
    key: { key: 1 },
    options: { unique: true, name: "idx_feeSettings_key_unique" },
    preCheck: async (col) => {
      const dups = await checkDuplicates(col, "key");
      if (dups.length > 0) {
        return {
          ok: false,
          reason: `Duplicate feeSettings.key values found (${dups.length} groups); resolve them before creating the unique index.`,
        };
      }
      return { ok: true };
    },
  },
  {
    collection: "accounts",
    name: "idx_accounts_accountNumber_unique",
    key: { accountNumber: 1 },
    options: { unique: true, name: "idx_accounts_accountNumber_unique" },
    preCheck: async (col) => {
      const dups = await checkDuplicates(col, "accountNumber", {
        accountNumber: { $exists: true, $type: "string", $ne: "" },
      });
      if (dups.length > 0) {
        return {
          ok: false,
          reason: `Duplicate accountNumber values found: ${JSON.stringify(dups)}`,
        };
      }
      return { ok: true };
    },
  },
  {
    collection: "accounts",
    name: "idx_accounts_customerId",
    key: { customerId: 1 },
    options: { name: "idx_accounts_customerId" },
  },
  {
    collection: "accounts",
    name: "idx_accounts_ownerId",
    key: { ownerId: 1 },
    options: { name: "idx_accounts_ownerId" },
  },
  {
    collection: "accounts",
    name: "idx_accounts_ownerEmail",
    key: { ownerEmail: 1 },
    options: { name: "idx_accounts_ownerEmail" },
  },
  {
    collection: "transactions",
    name: "idx_transactions_senderAccount_createdAt",
    key: { senderAccount: 1, createdAt: -1 },
    options: { name: "idx_transactions_senderAccount_createdAt" },
  },
  {
    collection: "transactions",
    name: "idx_transactions_receiverAccount",
    key: { receiverAccount: 1 },
    options: { name: "idx_transactions_receiverAccount" },
  },
  {
    collection: "transactions",
    name: "idx_transactions_idempotencyKey_unique_partial",
    key: { idempotencyKey: 1 },
    options: {
      unique: true,
      name: "idx_transactions_idempotencyKey_unique_partial",
      // Safely ignores missing, null, and empty-string idempotency keys
      partialFilterExpression: {
        idempotencyKey: { $type: "string", $gt: "" },
      },
    },
    preCheck: async (col) => {
      const dups = await checkDuplicates(col, "idempotencyKey", {
        idempotencyKey: { $type: "string", $gt: "" },
      });
      if (dups.length > 0) {
        return {
          ok: false,
          reason: `Duplicate non-empty idempotencyKey values found: ${JSON.stringify(dups)}`,
        };
      }
      return { ok: true };
    },
  },
  {
    collection: "loans",
    name: "idx_loans_customerId",
    key: { customerId: 1 },
    options: { name: "idx_loans_customerId" },
  },
  {
    collection: "loans",
    name: "idx_loans_status",
    key: { status: 1 },
    options: { name: "idx_loans_status" },
  },
  {
    collection: "loans",
    name: "idx_loans_disbursementTransactionId",
    key: { disbursementTransactionId: 1 },
    options: { name: "idx_loans_disbursementTransactionId" },
  },
  {
    collection: "transactions",
    name: "idx_transactions_createdAt",
    key: { createdAt: -1 },
    options: { name: "idx_transactions_createdAt" },
  },
  {
    collection: "depositWithdrawalRequests",
    name: "idx_requests_status_createdAt",
    key: { status: 1, createdAt: -1 },
    options: { name: "idx_requests_status_createdAt" },
  },
  {
    collection: "auditLogs",
    name: "idx_auditLogs_createdAt",
    key: { createdAt: -1 },
    options: { name: "idx_auditLogs_createdAt" },
  },
  {
    collection: "auditLogs",
    name: "idx_auditLogs_action_createdAt",
    key: { action: 1, createdAt: -1 },
    options: { name: "idx_auditLogs_action_createdAt" },
  },
  {
    collection: "auditLogs",
    name: "idx_auditLogs_targetId",
    key: { targetId: 1 },
    options: { name: "idx_auditLogs_targetId" },
  },
  {
    collection: "auditLogs",
    name: "idx_auditLogs_actorId",
    key: { actorId: 1 },
    options: { name: "idx_auditLogs_actorId" },
  },
  {
    collection: "users",
    name: "idx_users_email_unique",
    key: { email: 1 },
    options: { unique: true, name: "idx_users_email_unique" },
    preCheck: async (col) => {
      const dups = await checkDuplicates(col, "email", {
        email: { $exists: true, $type: "string", $ne: "" },
      });
      if (dups.length > 0) {
        return {
          ok: false,
          reason: `Duplicate email values found: ${JSON.stringify(dups)}`,
        };
      }
      return { ok: true };
    },
  },
  {
    collection: "users",
    name: "idx_users_phone_unique_partial",
    key: { phone: 1 },
    options: {
      unique: true,
      name: "idx_users_phone_unique_partial",
      // Safely ignores existing users without a phone number
      partialFilterExpression: {
        phone: { $type: "string", $gt: "" },
      },
    },
    preCheck: async (col) => {
      const dups = await checkDuplicates(col, "phone", {
        phone: { $type: "string", $gt: "" },
      });
      if (dups.length > 0) {
        return {
          ok: false,
          reason: `Duplicate non-empty phone values found (${dups.length} groups); values omitted from logs.`,
        };
      }
      return { ok: true };
    },
  },
  {
    collection: "users",
    name: "idx_users_canonicalPhone_unique_partial",
    key: { canonicalPhone: 1 },
    options: {
      unique: true,
      name: "idx_users_canonicalPhone_unique_partial",
      partialFilterExpression: {
        canonicalPhone: { $type: "string", $gt: "" },
      },
    },
    prepare: prepareCanonicalPhones,
  },
  {
    collection: "treasuryLedger",
    name: "idx_treasuryLedger_createdAt",
    key: { createdAt: -1 },
    options: { name: "idx_treasuryLedger_createdAt" },
  },
  {
    collection: "treasuryLedger",
    name: "idx_treasuryLedger_entryType_createdAt",
    key: { entryType: 1, createdAt: -1 },
    options: { name: "idx_treasuryLedger_entryType_createdAt" },
  },
  {
    collection: "treasuryLedger",
    name: "idx_treasuryLedger_sourceKey_unique_partial",
    key: { sourceKey: 1 },
    options: {
      unique: true,
      name: "idx_treasuryLedger_sourceKey_unique_partial",
      partialFilterExpression: {
        sourceKey: { $type: "string", $gt: "" },
      },
    },
  },
  {
    collection: "treasuryLedger",
    name: "idx_treasuryLedger_idempotencyKey_unique_partial",
    key: { idempotencyKey: 1 },
    options: {
      unique: true,
      name: "idx_treasuryLedger_idempotencyKey_unique_partial",
      partialFilterExpression: {
        idempotencyKey: { $type: "string", $gt: "" },
      },
    },
  },
  {
    collection: "treasuryLedger",
    name: "idx_treasuryLedger_singletonKey_unique_partial",
    key: { singletonKey: 1 },
    options: {
      unique: true,
      name: "idx_treasuryLedger_singletonKey_unique_partial",
      partialFilterExpression: {
        singletonKey: { $type: "string", $gt: "" },
      },
    },
    preCheck: async (col) => {
      const initialCount = await col.countDocuments({
        entryType: "INITIAL_CAPITAL",
      });
      if (initialCount > 1) {
        return {
          ok: false,
          reason: `Found ${initialCount} existing INITIAL_CAPITAL entries in treasuryLedger. Inspect and reconcile manually before applying unique index; no records were modified.`,
        };
      }
      const dups = await checkDuplicates(col, "singletonKey", {
        singletonKey: { $type: "string", $gt: "" },
      });
      if (dups.length > 0) {
        return {
          ok: false,
          reason: `Duplicate singletonKey values found (${dups.length} groups); no records were modified.`,
        };
      }
      return { ok: true };
    },
  },
];

async function run() {
  const client = new MongoClient(uri);
  await client.connect();
  const db = client.db(dbName);

  console.log(
    `=== PayVibe LOW-01: MongoDB Index Setup (${isApply ? "APPLY" : "DRY-RUN"} mode) ===`,
  );
  console.log(`Database: ${dbName}\n`);

  const existingCollections = new Set(
    (await db.listCollections().toArray()).map((c) => c.name),
  );

  const summary = {
    created: [],
    skippedExisting: [],
    skippedPreCheck: [],
    planned: [],
  };

  for (const spec of INDEX_SPECS) {
    const col = db.collection(spec.collection);
    const existingIndexes = existingCollections.has(spec.collection)
      ? await col.indexes()
      : [];

    const matchingIndexes = existingIndexes.filter((idx) =>
      keysMatch(idx.key, spec.key),
    );
    const equivalent = matchingIndexes.find(
      (idx) =>
        (!spec.options.unique || idx.unique) &&
        (spec.options.partialFilterExpression
          ? valuesMatch(
              idx.partialFilterExpression,
              spec.options.partialFilterExpression,
            )
          : !idx.partialFilterExpression) &&
        Boolean(idx.sparse) === Boolean(spec.options.sparse),
    );

    if (spec.prepare) {
      const preparation = await spec.prepare(col, isApply);
      if (!preparation.ok) {
        summary.skippedPreCheck.push({
          collection: spec.collection,
          name: spec.name,
          reason: preparation.reason,
        });
        continue;
      }
    }

    if (equivalent) {
      console.log(
        `[SKIP - EXISTS] ${spec.collection}.${spec.name} (equivalent index "${equivalent.name}" already exists)`,
      );
      summary.skippedExisting.push({
        collection: spec.collection,
        name: spec.name,
        existingName: equivalent.name,
      });
      continue;
    }

    if (matchingIndexes.length > 0) {
      const incompatible = matchingIndexes[0];
      const reason = `Equivalent index "${incompatible.name}" does not satisfy the required uniqueness options; remove or migrate it manually before enabling this constraint.`;
      console.warn(
        `[SKIP - INCOMPATIBLE INDEX] ${spec.collection}.${spec.name}: ${reason}`,
      );
      summary.skippedPreCheck.push({
        collection: spec.collection,
        name: spec.name,
        reason,
      });
      continue;
    }

    if (spec.preCheck && existingCollections.has(spec.collection)) {
      const check = await spec.preCheck(col);
      if (!check.ok) {
        console.warn(
          `[SKIP - PRECHECK FAILED] ${spec.collection}.${spec.name}: ${check.reason}`,
        );
        summary.skippedPreCheck.push({
          collection: spec.collection,
          name: spec.name,
          reason: check.reason,
        });
        continue;
      }
    }

    if (!isApply) {
      console.log(
        `[PLANNED] ${spec.collection}.${spec.name} -> key=${JSON.stringify(spec.key)}`,
      );
      summary.planned.push({ collection: spec.collection, name: spec.name });
      continue;
    }

    await col.createIndex(spec.key, spec.options);
    console.log(
      `[CREATED] ${spec.collection}.${spec.name} -> key=${JSON.stringify(spec.key)}`,
    );
    summary.created.push({ collection: spec.collection, name: spec.name });
  }

  console.log("\n=== Summary ===");
  console.log(JSON.stringify(summary, null, 2));

  const canonicalPhoneIndexReady =
    summary.created.some(
      (item) => item.name === "idx_users_canonicalPhone_unique_partial",
    ) ||
    summary.skippedExisting.some(
      (item) => item.name === "idx_users_canonicalPhone_unique_partial",
    );
  const emailIndexReady =
    summary.created.some((item) => item.name === "idx_users_email_unique") ||
    summary.skippedExisting.some(
      (item) => item.name === "idx_users_email_unique",
    );
  const feeSettingsIndexReady =
    summary.created.some((item) => item.name === "idx_feeSettings_key_unique") ||
    summary.skippedExisting.some(
      (item) => item.name === "idx_feeSettings_key_unique",
    );
  const loginRateLimitIndexReady =
    summary.created.some(
      (item) => item.name === "idx_loginRateLimits_key_unique",
    ) ||
    summary.skippedExisting.some(
      (item) => item.name === "idx_loginRateLimits_key_unique",
    );
  if (isApply && !emailIndexReady) {
    console.error(
      "Email uniqueness was not established; resolve duplicate or incompatible email indexes before continuing.",
    );
    process.exitCode = 1;
  }
  if (isApply && !canonicalPhoneIndexReady) {
    console.error(
      "Canonical phone uniqueness was not established; keep phone writes paused and resolve the index issue before resuming.",
    );
    process.exitCode = 1;
  }
  if (isApply && !feeSettingsIndexReady) {
    console.error(
      "Fee settings key uniqueness was not established; resolve duplicate or incompatible indexes before continuing.",
    );
    process.exitCode = 1;
  }
  if (isApply && !loginRateLimitIndexReady) {
    console.error(
      "Login rate-limit key uniqueness was not established; resolve duplicate or incompatible indexes before continuing.",
    );
    process.exitCode = 1;
  }

  await client.close();
}

run().catch((err) => {
  console.error("Index setup error:", err);
  process.exit(1);
});
