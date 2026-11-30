import { MongoClient, ServerApiVersion } from "mongodb";
import bcrypt from "bcryptjs";
import { readFileSync } from "fs";

const envPath = new URL(".env", import.meta.url).pathname;
try {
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
} catch {
  // .env is optional; env vars must be provided externally otherwise
}

const MONGODB_URI = process.env.MONGODB_URI;
const DB_NAME = process.env.MONGODB_DB_NAME || "payvibe_db";

if (!MONGODB_URI) {
  throw new Error(
    'Missing MONGODB_URI. Copy .env.example to .env and fill in your MongoDB connection string.'
  );
}

// These roles match the auth normalizer in src/lib/auth.ts: "staff" is stored
// as "bank-staff" and routed to /dashboard/staff after login.
const DEMO_USERS = [
  { name: "Admin Demo", email: "admin@payvibe.com", password: "admin123456", role: "admin" },
  { name: "Customer Demo", email: "customer@payvibe.com", password: "customer123456", role: "customer" },
  { name: "Staff Demo", email: "staff@payvibe.com", password: "123456", role: "staff" },
];

async function main() {
  const client = new MongoClient(MONGODB_URI, {
    serverApi: {
      version: ServerApiVersion.v1,
      strict: true,
      deprecationErrors: true,
    },
  });

  await client.connect();
  try {
    const db = client.db(DB_NAME);
    const users = db.collection("users");

    for (const demo of DEMO_USERS) {
      const passwordHash = await bcrypt.hash(demo.password, 10);

      await users.updateOne(
        { email: demo.email },
        {
          $set: {
            name: demo.name,
            email: demo.email,
            passwordHash,
            role: demo.role,
            status: "Active",
            isActive: true,
            updatedAt: new Date().toISOString(),
          },
          $setOnInsert: { createdAt: new Date().toISOString() },
        },
        { upsert: true }
      );

      console.log(`Seeded demo user: ${demo.email} (role: ${demo.role})`);
    }

    console.log("Demo seed complete.");
  } finally {
    await client.close();
  }
}

main().catch((error) => {
  console.error("Seed failed:", error);
  process.exit(1);
});
