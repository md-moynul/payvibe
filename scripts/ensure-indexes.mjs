/**
 * LOW-01: Idempotent MongoDB Index Setup & Verification Script
 *
 * Usage:
 *   node --env-file=.env scripts/ensure-indexes.mjs           (dry-run inspection)
 *   node --env-file=.env scripts/ensure-indexes.mjs --apply   (create missing indexes safely)
 *
 * Rules:
 * - Inspects existing indexes before creating anything.
 * - Never drops existing indexes.
 * - Checks for duplicate values before creating unique indexes.
 * - Handles missing, null, and empty idempotency keys safely using a partial filter expression.
 */

import { MongoClient } from "mongodb";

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

async function checkDuplicates(col, field, extraMatch = {}) {
  const pipeline = [
    ...(Object.keys(extraMatch).length > 0 ? [{ $match: extraMatch }] : []),
    { $group: { _id: `$${field}`, count: { $sum: 1 } } },
    { $match: { count: { $gt: 1 } } },
    { $limit: 5 },
  ];
  return col.aggregate(pipeline).toArray();
}

const INDEX_SPECS = [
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

    const equivalent = existingIndexes.find((idx) =>
      keysMatch(idx.key, spec.key),
    );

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

  await client.close();
}

run().catch((err) => {
  console.error("Index setup error:", err);
  process.exit(1);
});
