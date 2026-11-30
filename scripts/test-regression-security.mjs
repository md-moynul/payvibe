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

async function runAudit() {
  console.log("=== PayVibe Security & RBAC Regression Test Suite ===\n");

  // 1. Unauthenticated Security Tests
  console.log("1. Testing Unauthenticated Access Control (401 Expected):");
  {
    const resAccounts = await fetch(`${BASE_URL}/api/accounts`);
    assert("Unauthenticated GET /api/accounts is rejected with 401", resAccounts.status === 401, `Got ${resAccounts.status}`);

    const resLoans = await fetch(`${BASE_URL}/api/loans`);
    assert("Unauthenticated GET /api/loans is rejected with 401", resLoans.status === 401, `Got ${resLoans.status}`);

    const resRequests = await fetch(`${BASE_URL}/api/requests`);
    assert("Unauthenticated GET /api/requests is rejected with 401", resRequests.status === 401, `Got ${resRequests.status}`);

    const resTransactions = await fetch(`${BASE_URL}/api/transactions`);
    assert("Unauthenticated GET /api/transactions is rejected with 401", resTransactions.status === 401, `Got ${resTransactions.status}`);

    const resStaff = await fetch(`${BASE_URL}/api/staff`);
    assert("Unauthenticated GET /api/staff is rejected with 401", resStaff.status === 401, `Got ${resStaff.status}`);
  }

  // 2. Authenticate Personas
  console.log("\n2. Authenticating Test Personas:");
  const staffCookie = await login("staff@payvibe.com", "123456");
  assert("Staff authentication successful", Boolean(staffCookie));

  const adminCookie = await login("admin@payvibe.com", "admin123456");
  assert("Admin authentication successful", Boolean(adminCookie));

  const customerCookie = await login("customer@payvibe.com", "customer123456");
  assert("Customer authentication successful", Boolean(customerCookie));

  // 3. Staff RBAC Audit
  console.log("\n3. Testing Staff RBAC & Administrative Gates:");
  {
    // Staff attempting to access Admin staff management
    const resStaffList = await fetch(`${BASE_URL}/api/staff`, {
      headers: { Cookie: staffCookie }
    });
    assert("Staff CANNOT access GET /api/staff (403 Forbidden)", resStaffList.status === 403, `Got ${resStaffList.status}`);

    // Staff attempting to create a staff member
    const resCreateStaff = await fetch(`${BASE_URL}/api/staff`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: staffCookie },
      body: JSON.stringify({ name: "Hacker", email: "hacker@payvibe.com", password: "password123" })
    });
    assert("Staff CANNOT create staff via POST /api/staff (403 Forbidden)", resCreateStaff.status === 403, `Got ${resCreateStaff.status}`);

    // Staff attempting to approve customer KYC
    const resKyc = await fetch(`${BASE_URL}/api/customers/507f1f77bcf86cd799439011/kyc`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json", Cookie: staffCookie },
      body: JSON.stringify({ kycVerified: true })
    });
    assert("Staff CANNOT approve KYC via PATCH /api/customers/[id]/kyc (403 Forbidden)", resKyc.status === 403, `Got ${resKyc.status}`);

    // Staff attempting to directly approve loan
    const resApproveLoan = await fetch(`${BASE_URL}/api/loans/507f1f77bcf86cd799439011`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json", Cookie: staffCookie },
      body: JSON.stringify({ status: "Approved" })
    });
    assert("Staff CANNOT approve loans via PATCH /api/loans/[id] (403 Forbidden)", resApproveLoan.status === 403, `Got ${resApproveLoan.status}`);

    // Staff attempting to directly reject loan
    const resRejectLoan = await fetch(`${BASE_URL}/api/loans/507f1f77bcf86cd799439011`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json", Cookie: staffCookie },
      body: JSON.stringify({ status: "Rejected", rejectionReason: "Staff test rejection" })
    });
    assert("Staff CANNOT reject loans via PATCH /api/loans/[id] (403 Forbidden)", resRejectLoan.status === 403, `Got ${resRejectLoan.status}`);

    // Staff updating loan with "Under Review" and internal notes is permitted
    const resStaffNotes = await fetch(`${BASE_URL}/api/loans/507f1f77bcf86cd799439011`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json", Cookie: staffCookie },
      body: JSON.stringify({ status: "Under Review", staffNotes: "Verified applicant ID and payslip." })
    });
    // Status should be 404 (if ID not found) or 200 (if found), NOT 403 Forbidden!
    assert("Staff is authorized to forward loans to 'Under Review' (Non-403)", resStaffNotes.status !== 403, `Got ${resStaffNotes.status}`);
  }

  // 4. Customer Ownership & Data Isolation Audit
  console.log("\n4. Testing Customer Ownership & Data Isolation:");
  {
    // Customer fetching accounts
    const resCustAccounts = await fetch(`${BASE_URL}/api/accounts`, {
      headers: { Cookie: customerCookie }
    });
    const custAccountsData = await resCustAccounts.json();
    assert("Customer GET /api/accounts returns 200", resCustAccounts.status === 200, `Got ${resCustAccounts.status}`);
    const accounts = custAccountsData?.data ?? [];
    console.log(`    Customer has ${accounts.length} linked account(s).`);

    // Verify all returned accounts belong to customer
    const nonOwned = accounts.filter(acc => acc.ownerEmail && acc.ownerEmail !== "customer@payvibe.com");
    assert("Customer only sees their own accounts (no cross-tenant leakage)", nonOwned.length === 0, `Found leaked accounts: ${nonOwned.length}`);

    // Customer accessing an arbitrary or non-owned account ID
    const resArbitraryAccount = await fetch(`${BASE_URL}/api/accounts/507f1f77bcf86cd799439011`, {
      headers: { Cookie: customerCookie }
    });
    // Expected 404 (Not Found) or 403 (Forbidden), NEVER 200 with another customer's data!
    assert("Customer cannot access arbitrary account (403 or 404)", resArbitraryAccount.status === 403 || resArbitraryAccount.status === 404, `Got ${resArbitraryAccount.status}`);

    // Customer attempting to modify account limits
    const resModifyLimit = await fetch(`${BASE_URL}/api/accounts/507f1f77bcf86cd799439011`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json", Cookie: customerCookie },
      body: JSON.stringify({ dailyLimit: 9999999 })
    });
    assert("Customer CANNOT modify account limits via PATCH /api/accounts/[id] (403 Forbidden)", resModifyLimit.status === 403, `Got ${resModifyLimit.status}`);

    // Customer attempting to freeze an account
    const resFreeze = await fetch(`${BASE_URL}/api/accounts/507f1f77bcf86cd799439011`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json", Cookie: customerCookie },
      body: JSON.stringify({ status: "Frozen" })
    });
    assert("Customer CANNOT freeze accounts via PATCH /api/accounts/[id] (403 Forbidden)", resFreeze.status === 403, `Got ${resFreeze.status}`);

    // Customer attempting to access staff management
    const resCustStaff = await fetch(`${BASE_URL}/api/staff`, {
      headers: { Cookie: customerCookie }
    });
    assert("Customer CANNOT access GET /api/staff (403 Forbidden)", resCustStaff.status === 403, `Got ${resCustStaff.status}`);

    // Customer attempting to approve/reject requests
    const resCustRequest = await fetch(`${BASE_URL}/api/requests/507f1f77bcf86cd799439011`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json", Cookie: customerCookie },
      body: JSON.stringify({ status: "Approved" })
    });
    assert("Customer CANNOT approve requests via PATCH /api/requests/[id] (403 Forbidden)", resCustRequest.status === 403, `Got ${resCustRequest.status}`);

    // Customer attempting to view other applicant loan details
    const resApplicantInfo = await fetch(`${BASE_URL}/api/loans/507f1f77bcf86cd799439011/applicant-info`, {
      headers: { Cookie: customerCookie }
    });
    assert("Customer CANNOT view applicant-info via GET /api/loans/[id]/applicant-info (403 Forbidden)", resApplicantInfo.status === 403, `Got ${resApplicantInfo.status}`);

    // Customer repaying another customer's loan
    const resRepay = await fetch(`${BASE_URL}/api/loans/507f1f77bcf86cd799439011/repay`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: customerCookie },
      body: JSON.stringify({ amount: 1000 })
    });
    // Expected 400 (outside window), 403 (forbidden cross-tenant), or 404 (not found)
    assert("Customer cross-tenant loan repayment is prevented (Non-200)", resRepay.status !== 200, `Got ${resRepay.status}`);
  }

  // 5. Admin Privileges Audit
  console.log("\n5. Testing Admin Authorization:");
  {
    const resAdminStaff = await fetch(`${BASE_URL}/api/staff`, {
      headers: { Cookie: adminCookie }
    });
    assert("Admin CAN access GET /api/staff (200 OK)", resAdminStaff.status === 200, `Got ${resAdminStaff.status}`);

    const resAdminAccounts = await fetch(`${BASE_URL}/api/accounts`, {
      headers: { Cookie: adminCookie }
    });
    assert("Admin CAN access GET /api/accounts (200 OK)", resAdminAccounts.status === 200, `Got ${resAdminAccounts.status}`);
  }

  // 6. Proxy Route Protection Audit
  console.log("\n6. Testing Proxy Middleware Route Separation:");
  {
    // Staff visiting /dashboard/admin
    const resStaffToAdmin = await fetch(`${BASE_URL}/dashboard/admin`, {
      headers: { Cookie: staffCookie },
      redirect: "manual"
    });
    const staffRedirect = resStaffToAdmin.headers.get("location") || "";
    assert("Staff accessing /dashboard/admin is redirected to /unauthorized", resStaffToAdmin.status === 307 || resStaffToAdmin.status === 302, `Status ${resStaffToAdmin.status}, Loc: ${staffRedirect}`);
    assert("Redirect location contains /unauthorized", staffRedirect.includes("/unauthorized"), `Location: ${staffRedirect}`);

    // Customer visiting /dashboard/staff
    const resCustToStaff = await fetch(`${BASE_URL}/dashboard/staff`, {
      headers: { Cookie: customerCookie },
      redirect: "manual"
    });
    const custStaffRedirect = resCustToStaff.headers.get("location") || "";
    assert("Customer accessing /dashboard/staff is redirected to /unauthorized", resCustToStaff.status === 307 || resCustToStaff.status === 302, `Status ${resCustToStaff.status}, Loc: ${custStaffRedirect}`);
    assert("Redirect location contains /unauthorized", custStaffRedirect.includes("/unauthorized"), `Location: ${custStaffRedirect}`);

    // Customer visiting /dashboard/admin
    const resCustToAdmin = await fetch(`${BASE_URL}/dashboard/admin`, {
      headers: { Cookie: customerCookie },
      redirect: "manual"
    });
    const custAdminRedirect = resCustToAdmin.headers.get("location") || "";
    assert("Customer accessing /dashboard/admin is redirected to /unauthorized", resCustToAdmin.status === 307 || resCustToAdmin.status === 302, `Status ${resCustToAdmin.status}, Loc: ${custAdminRedirect}`);
    assert("Redirect location contains /unauthorized", custAdminRedirect.includes("/unauthorized"), `Location: ${custAdminRedirect}`);

    // Guest visiting /dashboard/customer
    const resGuestToCust = await fetch(`${BASE_URL}/dashboard/customer`, {
      redirect: "manual"
    });
    const guestRedirect = resGuestToCust.headers.get("location") || "";
    assert("Guest accessing /dashboard/customer is redirected to /login", resGuestToCust.status === 307 || resGuestToCust.status === 302, `Status ${resGuestToCust.status}, Loc: ${guestRedirect}`);
    assert("Guest redirect points to /login", guestRedirect.includes("/login"), `Location: ${guestRedirect}`);
  }

  // Summary
  console.log("\n=== Test Suite Execution Summary ===");
  const total = results.length;
  const passed = results.filter(r => r.pass).length;
  const failed = results.filter(r => !r.pass).length;
  console.log(`Total Assertions: ${total}`);
  console.log(`Passed: ${passed}`);
  console.log(`Failed: ${failed}`);

  if (failed > 0) {
    console.error(`\nFAILED TESTS (${failed}):`);
    results.filter(r => !r.pass).forEach(r => console.error(` - ${r.description}: ${r.details}`));
    process.exit(1);
  } else {
    console.log("\nALL SECURITY & REGRESSION TESTS PASSED (100%)");
    process.exit(0);
  }
}

runAudit().catch(err => {
  console.error("Test runner encountered error:", err);
  process.exit(1);
});
