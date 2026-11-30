import { readFileSync } from "fs";
import { MongoClient } from "mongodb";

try {
  const envPath = new URL("../.env", import.meta.url).pathname;
  const lines = readFileSync(envPath, "utf8").split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eq = trimmed.indexOf("=");
    if (eq === -1) continue;
    const key = trimmed.slice(0, eq).trim();
    const value = trimmed.slice(eq + 1).trim().replace(/^"(.*)"$/, "$1");
    if (key && process.env[key] === undefined) {
      process.env[key] = value;
    }
  }
} catch {}

const client = new MongoClient(process.env.MONGODB_URI);
await client.connect();
const db = client.db(process.env.MONGODB_DB_NAME || "payvibe_db");

const userRoles = await db.collection("users").aggregate([
  { $group: { _id: "$role", count: { $sum: 1 }, verifiedKYC: { $sum: { $cond: ["$kycVerified", 1, 0] } } } }
]).toArray();
console.log("User stats:", userRoles);

const accountStats = await db.collection("accounts").aggregate([
  { $group: { _id: "$status", count: { $sum: 1 }, balance: { $sum: "$balance" } } }
]).toArray();
console.log("Account stats:", accountStats);

const loanStats = await db.collection("loans").aggregate([
  { $group: { _id: "$status", count: { $sum: 1 }, total: { $sum: "$requestedAmount" } } }
]).toArray();
console.log("Loan stats:", loanStats);

const requestStats = await db.collection("depositWithdrawalRequests").aggregate([
  { $group: { _id: { type: "$type", status: "$status" }, count: { $sum: 1 }, total: { $sum: "$amount" } } }
]).toArray();
console.log("Request stats:", requestStats);

const txnStats = await db.collection("transactions").aggregate([
  { $group: { _id: { type: "$type", status: "$status" }, count: { $sum: 1 }, total: { $sum: "$amount" } } }
]).toArray();
console.log("Txn stats:", txnStats);

await client.close();
