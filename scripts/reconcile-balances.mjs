/**
 * LOW-02: Customer Total Balance Reconciliation Script
 *
 * Modes:
 *   Dry-run (default):
 *     node --env-file=.env scripts/reconcile-balances.mjs
 *   Apply mode (requires explicit --apply and --backup-verified=<backup-ref>):
 *     node --env-file=.env scripts/reconcile-balances.mjs --apply --backup-verified=<backup-ref>
 *
 * Safety Guarantees:
 * - Dry-run never modifies any document.
 * - Apply mode requires --backup-verified=<non-empty-ref> to enforce verified backup precondition.
 * - Supports customers with 0, 1, or N linked accounts.
 * - Detects orphaned accounts, ambiguous/conflicting ownership, and invalid balances;
 *   flags them for manual review and NEVER auto-reconciles ambiguous records.
 * - Uses MongoDB session.withTransaction() with batched updates and independent post-migration verification.
 */

import { MongoClient, ObjectId } from "mongodb";

const uri = process.env.MONGODB_URI;
const defaultDbName = process.env.MONGODB_DB_NAME || "pay-vibe_db";

export function analyzeReconciliation(users, accounts) {
  const userById = new Map();
  const userByEmail = new Map();

  for (const u of users) {
    const uid = u._id.toString();
    userById.set(uid, u);
    const email = String(u.email ?? "").trim().toLowerCase();
    if (email) {
      userByEmail.set(email, u);
    }
  }

  const linkedAccountsByUserId = new Map();
  for (const u of users) {
    linkedAccountsByUserId.set(u._id.toString(), []);
  }

  const manualReview = [];
  const ambiguousUserIds = new Set();

  for (const acc of accounts) {
    const accNum = String(acc.accountNumber ?? acc._id.toString());
    const cid = acc.customerId ? String(acc.customerId).trim() : "";
    const oid = acc.ownerId ? String(acc.ownerId).trim() : "";
    const email = acc.ownerEmail ? String(acc.ownerEmail).trim().toLowerCase() : "";

    const matchedIds = new Set();
    if (cid && userById.has(cid)) matchedIds.add(cid);
    if (oid && userById.has(oid)) matchedIds.add(oid);
    if (email && userByEmail.has(email)) {
      matchedIds.add(userByEmail.get(email)._id.toString());
    }

    // Check for conflicting identifiers on the account
    if (cid && oid && cid !== oid) {
      manualReview.push({
        kind: "CONFLICTING_ACCOUNT_IDS",
        accountNumber: accNum,
        customerId: cid,
        ownerId: oid,
        reason: "Account customerId and ownerId point to different IDs.",
      });
      if (userById.has(cid)) ambiguousUserIds.add(cid);
      if (userById.has(oid)) ambiguousUserIds.add(oid);
      continue;
    }

    if (matchedIds.size === 0) {
      manualReview.push({
        kind: "ORPHANED_ACCOUNT",
        accountNumber: accNum,
        customerId: cid || null,
        ownerId: oid || null,
        ownerEmail: email || null,
        balance: acc.balance,
        reason: "No matching user found for account ownership fields.",
      });
      continue;
    }

    if (matchedIds.size > 1) {
      manualReview.push({
        kind: "AMBIGUOUS_OWNERSHIP",
        accountNumber: accNum,
        matchedUserIds: Array.from(matchedIds),
        reason: "Account ID and ownerEmail resolve to different users.",
      });
      for (const uid of matchedIds) ambiguousUserIds.add(uid);
      continue;
    }

    const numericBal = Number(acc.balance);
    if (acc.balance === undefined || acc.balance === null || Number.isNaN(numericBal)) {
      const targetUid = Array.from(matchedIds)[0];
      manualReview.push({
        kind: "INVALID_ACCOUNT_BALANCE",
        accountNumber: accNum,
        userId: targetUid,
        rawBalance: acc.balance,
        reason: "Account balance is missing or NaN.",
      });
      ambiguousUserIds.add(targetUid);
      continue;
    }

    const targetUid = Array.from(matchedIds)[0];
    linkedAccountsByUserId.get(targetUid).push(acc);
  }

  const updates = [];
  const consistent = [];

  for (const u of users) {
    const uid = u._id.toString();
    if (ambiguousUserIds.has(uid)) {
      continue;
    }

    const linked = linkedAccountsByUserId.get(uid) || [];
    const hasStoredTotals =
      u.totalBalance !== undefined || u.accountsCount !== undefined;
    if (
      String(u.role ?? "").toLowerCase() !== "customer" &&
      linked.length === 0 &&
      !hasStoredTotals
    ) {
      continue;
    }

    // Only reconcile customers or users who have linked accounts or stored balance/count
    const expectedTotal = Number(
      linked.reduce((sum, a) => sum + Number(a.balance ?? 0), 0).toFixed(2),
    );
    const expectedCount = linked.length;

    const currentTotal = Number(u.totalBalance ?? 0);
    const currentCount = Number(u.accountsCount ?? 0);

    const balanceMismatch =
      typeof u.totalBalance !== "number" ||
      !Number.isFinite(currentTotal) ||
      Math.abs(currentTotal - expectedTotal) > 0.009;
    const countMismatch = currentCount !== expectedCount;

    if (balanceMismatch || countMismatch) {
      updates.push({
        userId: uid,
        email: String(u.email ?? ""),
        role: String(u.role ?? ""),
        oldTotalBalance: u.totalBalance ?? null,
        newTotalBalance: expectedTotal,
        oldAccountsCount: u.accountsCount ?? null,
        newAccountsCount: expectedCount,
        linkedAccountNumbers: linked.map((a) => String(a.accountNumber ?? "")),
      });
    } else {
      consistent.push({
        userId: uid,
        email: String(u.email ?? ""),
        totalBalance: expectedTotal,
        accountsCount: expectedCount,
      });
    }
  }

  return { updates, consistent, manualReview, ambiguousUserIds: Array.from(ambiguousUserIds) };
}

export async function runReconciliation({
  db,
  client,
  apply = false,
  backupVerified = "",
  userFilter = {},
  accountFilter = {},
  batchSize = 50,
}) {
  if (apply && !backupVerified) {
    throw new Error(
      "BACKUP_REQUIRED: --apply mode requires --backup-verified=<backup-id-or-path>.",
    );
  }

  const users = await db.collection("users").find(userFilter).toArray();
  const accounts = await db.collection("accounts").find(accountFilter).toArray();

  const plan = analyzeReconciliation(users, accounts);
  const auditRecords = [];

  if (apply && plan.updates.length > 0) {
    for (let i = 0; i < plan.updates.length; i += batchSize) {
      const batch = plan.updates.slice(i, i + batchSize);
      const session = client.startSession();
      try {
        await session.withTransaction(async () => {
          const nowIso = new Date().toISOString();
          for (const item of batch) {
            const targetUser = users.find((u) => u._id.toString() === item.userId);
            if (!targetUser) continue;

            // Re-read linked accounts inside the transaction snapshot to guard against concurrent activity
            const userIds = [item.userId];
            if (ObjectId.isValid(item.userId)) {
              userIds.push(new ObjectId(item.userId));
            }
            const freshAccounts = await db
              .collection("accounts")
              .find(
                {
                  $or: [
                    { customerId: { $in: userIds } },
                    { ownerId: { $in: userIds } },
                    ...(item.email ? [{ ownerEmail: item.email.toLowerCase() }] : []),
                  ],
                },
                { session },
              )
              .toArray();

            const verifiedTotal = Number(
              freshAccounts.reduce((s, a) => s + Number(a.balance ?? 0), 0).toFixed(2),
            );
            const verifiedCount = freshAccounts.length;

            await db.collection("users").updateOne(
              { _id: targetUser._id },
              {
                $set: {
                  totalBalance: verifiedTotal,
                  accountsCount: verifiedCount,
                  updatedAt: nowIso,
                },
              },
              { session },
            );

            auditRecords.push({
              userId: item.userId,
              email: item.email,
              oldTotalBalance: item.oldTotalBalance,
              newTotalBalance: verifiedTotal,
              oldAccountsCount: item.oldAccountsCount,
              newAccountsCount: verifiedCount,
              appliedAt: nowIso,
            });
          }
        });
      } finally {
        await session.endSession();
      }
    }
  }

  // Independent post-migration verification
  const postUsers = await db.collection("users").find(userFilter).toArray();
  const postAccounts = await db.collection("accounts").find(accountFilter).toArray();
  const postPlan = analyzeReconciliation(postUsers, postAccounts);

  return {
    mode: apply ? "APPLY" : "DRY-RUN",
    backupVerified: apply ? backupVerified : null,
    totalUsersScanned: users.length,
    totalAccountsScanned: accounts.length,
    plannedUpdates: plan.updates,
    appliedAuditRecords: auditRecords,
    manualReview: plan.manualReview,
    postVerification: {
      remainingMismatches: postPlan.updates.length,
      unresolvedManualReview: postPlan.manualReview.length,
      consistentUsers: postPlan.consistent.length,
    },
  };
}

// CLI execution
const isMain = process.argv[1]?.endsWith("reconcile-balances.mjs");
if (isMain) {
  if (!uri) {
    console.error("Missing MONGODB_URI environment variable.");
    process.exit(1);
  }

  const apply = process.argv.includes("--apply");
  const backupArg = process.argv.find((a) => a.startsWith("--backup-verified="));
  const backupVerified = backupArg ? backupArg.split("=").slice(1).join("=").trim() : "";

  const client = new MongoClient(uri);
  await client.connect();
  const db = client.db(defaultDbName);

  try {
    const report = await runReconciliation({
      db,
      client,
      apply,
      backupVerified,
    });
    console.log(JSON.stringify(report, null, 2));
    if (
      apply &&
      (report.postVerification.remainingMismatches > 0 ||
        report.postVerification.unresolvedManualReview > 0)
    ) {
      console.error(
        "Balance reconciliation is incomplete; resolve reported mismatches and manual-review records before resuming balance writes.",
      );
      process.exitCode = 1;
    }
  } finally {
    await client.close();
  }
}
