import { readFileSync } from "fs";

// Load .env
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

const BASE_URL = "http://localhost:3000";
const results = [];

function assert(description, condition, details = "") {
  if (condition) {
    console.log(`  [PASS] ${description}`);
    results.push({ description, pass: true });
  } else {
    console.error(`  [FAIL] ${description} ${details ? "- " + details : ""}`);
    results.push({ description, pass: false, details });
  }
}

async function login(email, password) {
  const csrfRes = await fetch(`${BASE_URL}/api/auth/csrf`);
  const csrfData = await csrfRes.json();
  const csrfCookies = csrfRes.headers.getSetCookie();
  const cookieJar = csrfCookies.map(c => c.split(';')[0]).join('; ');

  const form = new URLSearchParams();
  form.append('csrfToken', csrfData.csrfToken);
  form.append('email', email);
  form.append('password', password);
  form.append('redirect', 'false');

  const res = await fetch(`${BASE_URL}/api/auth/callback/credentials`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
      'Cookie': cookieJar
    },
    body: form.toString(),
    redirect: 'manual'
  });

  const sessionCookies = res.headers.getSetCookie();
  const sessionToken = sessionCookies.find(c => c.startsWith('authjs.session-token='));
  return sessionToken ? sessionToken.split(';')[0] : null;
}

async function runFinancialTests() {
  console.log("=== PayVibe Financial Workflows Regression Test Suite ===\n");

  const customerCookie = await login("customer@payvibe.com", "customer123456");
  const staffCookie = await login("staff@payvibe.com", "123456");

  // 1. Transfer Validation Tests
  console.log("1. Testing Fund Transfer Validation & Restrictions:");
  {
    // Test transfer with missing PIN
    const resNoPin = await fetch(`${BASE_URL}/api/transactions/transfer`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: customerCookie },
      body: JSON.stringify({ recipientAccountNumber: "PV-12345678", amount: 100, pin: "" })
    });
    assert("Transfer without valid PIN is rejected with 400", resNoPin.status === 400, `Got ${resNoPin.status}`);

    // Test transfer with invalid PIN format
    const resBadPin = await fetch(`${BASE_URL}/api/transactions/transfer`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: customerCookie },
      body: JSON.stringify({ recipientAccountNumber: "PV-12345678", amount: 100, pin: "abc" })
    });
    assert("Transfer with non-numeric PIN is rejected with 400", resBadPin.status === 400, `Got ${resBadPin.status}`);

    // Test transfer with negative or 0 amount
    const resZeroAmount = await fetch(`${BASE_URL}/api/transactions/transfer`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: customerCookie },
      body: JSON.stringify({ recipientAccountNumber: "PV-12345678", amount: 0, pin: "1234" })
    });
    assert("Transfer with zero amount is rejected with 400", resZeroAmount.status === 400, `Got ${resZeroAmount.status}`);

    // Test transfer to non-existent account
    const resNonExistent = await fetch(`${BASE_URL}/api/transactions/transfer`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: customerCookie },
      body: JSON.stringify({ recipientAccountNumber: "PV-99999999", amount: 10, pin: "1234" })
    });
    // Expected 404 (Recipient not found) or 401 (PIN invalid)
    assert("Transfer to non-existent account is safely rejected (404/401)", resNonExistent.status === 404 || resNonExistent.status === 401, `Got ${resNonExistent.status}`);
  }

  // 2. Deposit & Withdrawal Request Validation Tests
  console.log("\n2. Testing Deposit & Withdrawal Request Creation:");
  {
    // Request with zero amount
    const resZeroReq = await fetch(`${BASE_URL}/api/requests`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: customerCookie },
      body: JSON.stringify({ type: "Deposit", amount: 0, accountId: "507f1f77bcf86cd799439011" })
    });
    assert("Request with zero amount is rejected with 400", resZeroReq.status === 400, `Got ${resZeroReq.status}`);

    // Request with invalid type
    const resBadType = await fetch(`${BASE_URL}/api/requests`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: customerCookie },
      body: JSON.stringify({ type: "Investment", amount: 1000, accountId: "507f1f77bcf86cd799439011" })
    });
    assert("Request with invalid type is rejected with 400", resBadType.status === 400, `Got ${resBadType.status}`);
  }

  // 3. Loan Application Validation Tests
  console.log("\n3. Testing Loan Application Validation:");
  {
    // Loan with zero amount
    const resZeroLoan = await fetch(`${BASE_URL}/api/loans`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: customerCookie },
      body: JSON.stringify({ loanType: "Personal Loan", requestedAmount: 0, durationMonths: 12 })
    });
    assert("Loan application with zero amount is rejected with 400", resZeroLoan.status === 400, `Got ${resZeroLoan.status}`);

    // Loan with invalid duration
    const resBadDuration = await fetch(`${BASE_URL}/api/loans`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: customerCookie },
      body: JSON.stringify({ loanType: "Personal Loan", requestedAmount: 50000, durationMonths: 0 })
    });
    assert("Loan application with zero duration is rejected with 400", resBadDuration.status === 400, `Got ${resBadDuration.status}`);
  }

  // 4. Staff Request Decision Validation Tests
  console.log("\n4. Testing Staff Request Decision Processing:");
  {
    // Invalid status transition
    const resInvalidDecision = await fetch(`${BASE_URL}/api/requests/507f1f77bcf86cd799439011`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json", Cookie: staffCookie },
      body: JSON.stringify({ status: "Cancelled" })
    });
    assert("Staff request decision with status other than Approved/Rejected is rejected with 400", resInvalidDecision.status === 400, `Got ${resInvalidDecision.status}`);
  }

  console.log("\n=== Financial Workflows Regression Summary ===");
  const total = results.length;
  const passed = results.filter(r => r.pass).length;
  const failed = results.filter(r => !r.pass).length;
  console.log(`Total Assertions: ${total}`);
  console.log(`Passed: ${passed}`);
  console.log(`Failed: ${failed}`);

  if (failed > 0) {
    process.exit(1);
  } else {
    console.log("\nALL FINANCIAL WORKFLOW REGRESSION TESTS PASSED (100%)");
    process.exit(0);
  }
}

runFinancialTests().catch(err => {
  console.error("Test runner error:", err);
  process.exit(1);
});
