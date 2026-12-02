# 💳 PayVibe — Enterprise Digital Banking & Financial Management Platform

<p align="center">
  <img src="https://raw.githubusercontent.com/md-moynul/payvibe/main/public/favicon.ico" alt="PayVibe Logo" width="64" height="64" />
</p>

<p align="center">
  <strong>A modern, enterprise-grade, role-based digital banking platform built with Next.js 16 (App Router), React 19, TypeScript, HeroUI, Tailwind CSS, Redux Toolkit (RTK Query), Auth.js (NextAuth v5), Recharts, and MongoDB.</strong>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Next.js-16.4.6-black?style=for-the-badge&logo=next.js" alt="Next.js" />
  <img src="https://img.shields.io/badge/React-19.3.0-blue?style=for-the-badge&logo=react" alt="React" />
  <img src="https://img.shields.io/badge/TypeScript-5.x-blue?style=for-the-badge&logo=typescript" alt="TypeScript" />
  <img src="https://img.shields.io/badge/Tailwind_CSS-4.x-38B2AC?style=for-the-badge&logo=tailwind-css" alt="Tailwind CSS" />
  <img src="https://img.shields.io/badge/HeroUI-3.2-purple?style=for-the-badge" alt="HeroUI" />
  <img src="https://img.shields.io/badge/Redux_Toolkit-RTK_Query-764ABC?style=for-the-badge&logo=redux" alt="Redux Toolkit" />
  <img src="https://img.shields.io/badge/MongoDB-6.x-green?style=for-the-badge&logo=mongodb" alt="MongoDB" />
  <img src="https://img.shields.io/badge/Auth.js-v5_Beta-orange?style=for-the-badge" alt="Auth.js" />
</p>

---

## 📌 Table of Contents

- [Overview](#-overview)
- [Key Features by Role](#-key-features-by-role)
  - [👑 Administrator Portal](#-administrator-portal)
  - [🏦 Bank Staff Operations Portal](#-bank-staff-operations-portal)
  - [👤 Customer Banking Portal](#-customer-banking-portal)
- [Design System & Theme Tokens](#-design-system--theme-tokens)
- [Security & Access Control Architecture](#-security--access-control-architecture)
  - [Next.js 16 Proxy Route Protection](#nextjs-16-proxy-route-protection)
  - [Role Normalization & Defense-in-Depth](#role-normalization--defense-in-depth)
  - [Dedicated 403 Forbidden Unauthorized Page](#dedicated-403-forbidden-unauthorized-page)
  - [Server-Side API Guards & Ownership Verification](#server-side-api-guards--ownership-verification)
- [Role Access Matrix](#-role-access-matrix)
- [Tech Stack](#-tech-stack)
- [Project Architecture & Directory Structure](#-project-architecture--directory-structure)
- [Getting Started](#-getting-started)
  - [Prerequisites](#prerequisites)
  - [Installation](#installation)
  - [Environment Configuration](#environment-configuration)
  - [Running the App](#running-the-app)
- [Testing & Quality Assurance Suites](#-testing--quality-assurance-suites)
- [Available Scripts](#-available-scripts)
- [API Endpoints Overview](#-api-endpoints-overview)
- [License](#-license)

---

## 🌟 Overview

**PayVibe** is a high-performance, full-stack digital banking and financial ledger application engineered to handle day-to-day banking workflows, real-time liquidity oversight, fund transfers, transaction accounting, loan origination and risk appraisal, customer verification, and compliance management.

It enforces strict separation of duties between **Bank Administrators**, **Staff Officers**, and **Banking Customers** through hardware-isolated middleware proxy guards, cryptographically secure PIN authentication, and rigorous ownership validation on all financial mutations.

---

## 🎯 Key Features by Role

### 👑 Administrator Portal (`/dashboard/admin`)
- **Executive Analytics Overview:** Real-time visibility into overall bank liquidity (`৳`), customer metrics, transaction velocity, active loan portfolios, and security governance with 8 left-aligned horizontal KPI cards.
- **Financial & Activity Recharts:**
  - *Cash Flow Movements:* Inflow (Deposits) vs Outflow (Withdrawals) with 7d, 15d, and 30d rolling windows.
  - *Transaction Volume:* Settled transaction volume bar chart with custom gradients.
  - *Loan Portfolio Distribution:* Visual stage breakdown (`Approved`, `Under Review`, `Rejected`, `Completed`).
  - *Monthly Banking Performance:* Multi-line frequency tracking of daily transactions and loan filings.
  - *Account Portfolio Distribution:* Interactive donut chart representing Savings, Current, and Business tiers.
  - *Meaningful Empty States:* Branded zero-state fallbacks for periods without ledger activity.
- **Customer Directory & KYC Management (`/dashboard/admin/customers`):** Review and approve customer KYC submissions, manage account verification statuses (`Active`, `Inactive`, `Flagged`), and inspect individual customer portfolios.
- **Bank Accounts Management (`/dashboard/admin/accounts`):** Sortable ledger view of all accounts (`Savings`, `Current`, `Business`). Set daily limits, single transaction maximums, and execute instantaneous **Freeze / Unfreeze** actions.
- **Bank Staff Administration (`/dashboard/admin/staff`):** Provision new staff credentials, assign operational permissions, and audit staff activities.
- **Loan Appraisal & Disbursement (`/dashboard/admin/loans`):** Review loan risk profiles, evaluate customer repayment track records, and execute final loan approvals with automatic balance disbursement.
- **Deposit & Withdrawal Processing (`/dashboard/admin/requests`):** Final review and authorization of customer funding requests.

### 🏦 Bank Staff Operations Portal (`/dashboard/staff`)
- **Staff Operations Dashboard (`/dashboard/staff`):** Overview of pending deposit/withdrawal requests, processed requests, loan review queues, and monitored transactions in unified horizontal KPI cards.
- **Consistent Data Table Design:** Every data table features the signature PayVibe **Primary Purple (`#635BFF`) header** with bold white typography, subtle borders, soft row hover effects, and numeric alignment.
- **Customer Management Desk (`/dashboard/staff/customers`):** Search by customer name, email, phone, or ID with an anchor **Filter Icon Badge**, instant search clearing, and detailed profile inspection modal.
- **Bank Accounts Desk (`/dashboard/staff/accounts`):** View account balances, monitor limits, inspect account profiles (`/dashboard/staff/accounts/[id]`), and freeze/unfreeze accounts for compliance.
- **Transaction Auditing (`/dashboard/staff/transactions`):** Live ledger auditing, flagging suspicious transaction activity for Admin review, and inspecting printable digital transaction receipts.
- **Funding Requests Desk (`/dashboard/staff/requests`):** Review customer deposit slips and withdrawal tickets with instant approval/rejection workflows and rejection reason notes.
- **Loan Assistance & Review (`/dashboard/staff/loans`):** Add internal verification notes and forward eligible applications to Admin for final decision.
- **Deep Applicant Risk Appraisal (`/dashboard/loans/[loanId]/applicant`):** Review applicant employment, income stability, existing account standing, and previous loan repayment timeliness (`Timely Paid`, `Late / Missed Installment`).

### 👤 Customer Banking Portal (`/dashboard/customer`)
- **Personalized Financial Dashboard:** Dynamic cards displaying available balance, cumulative deposits, cumulative withdrawals, and active loan balances.
- **My Bank Accounts (`/dashboard/customer/account`):** View account numbers, account types, balances, currency, and real-time transaction limit status.
- **Instant Fund Transfers (`/dashboard/customer/transfers`):** Send funds to any PayVibe account with multi-digit PIN verification, account freeze checks, daily limit tracking, and instant recipient balance credit.
- **Live Transaction Ledger (`/dashboard/customer/transactions`):** Full transaction history with instant filtering by Transaction ID, transaction type (`Transfer`, `Deposit`, `Withdrawal`, `Loan Disbursement`, `Loan Repayment`), date range, and downloadable/printable receipts.
- **Deposit & Withdrawal Requests (`/dashboard/customer/deposits-withdrawals`):** Submit digital deposit slips and withdrawal requests with real-time status updates (`Pending`, `Approved`, `Rejected`).
- **Loans & Credit Facility (`/dashboard/customer/loans`):** Apply for personal and business loans with transparent interest calculation, track approved loans, and repay monthly installments directly from active bank accounts.

---

## 🎨 Design System & Theme Tokens

PayVibe features a standardized, premium fintech design system supporting seamless **Light** and **Dark** themes:

| Element / Token | Light Theme | Dark Theme |
| :--- | :--- | :--- |
| **Page Background** | `#F7F8FC` (Cool Gray / Lavender) | `#0B1020` (Deep Space Navy) |
| **Card / Surface** | `#FFFFFF` (Pure White) | `#111A2E` (Navy Surface) |
| **Elevated Surface** | `#F1F2FA` | `#17233A` |
| **Borders** | `#E6E8F0` / `rgba(230, 232, 240, 0.8)` | `#1E293B` / `#26334D` |
| **Primary Brand** | `#635BFF` (Stripe/Fintech Purple) | `#635BFF` |
| **Primary Hover** | `#4F46E5` | `#5046E5` |
| **Table Headers** | `#635BFF` (with `#FFFFFF` text) | `#635BFF` (with `#FFFFFF` text) |
| **Primary Text** | `#101828` (Charcoal Black) | `#F8FAFC` (Off White) |
| **Secondary Text** | `#667085` (Slate Gray) | `#94A3B8` (Muted Slate) |

---

## 🛡️ Security & Access Control Architecture

PayVibe adheres to a zero-trust, multi-layered security model:

```
[ Incoming Request ]
         │
         ▼
[ Next.js 16 Proxy Guard (src/proxy.ts) ] ── (Unauthenticated) ──► Redirect to /login
         │
         ├─► [ Normalized Role Evaluator (src/lib/role.helper.ts) ]
         │         │
         │         ├─► (Authorized Role) ────────► Allowed to Page / Route
         │         └─► (Cross-Role / Forbidden) ──► Redirect to /unauthorized?from=...
         ▼
[ Server Component / Layout Defense ]
         │
         ▼
[ Protected REST API Handlers (src/app/api/*) ]
         │
         ├─► checkRole / checkAdminRole / checkCustomerRole
         └─► verifyResourceOwnership (Strict customer isolation)
```

### Next.js 16 Proxy Route Protection
Route protection is implemented in `src/proxy.ts` (Next.js 16's official convention replacing legacy `middleware.ts`), running on Node.js runtime before routes are rendered:
- Automatically validates JWT sessions via Auth.js v5.
- Intercepts unauthorized cross-role route visits (e.g. customer attempting `/dashboard/admin/*` or `/dashboard/staff/*`) and immediately redirects.
- Seamlessly redirects generic `/dashboard` access to each role's dedicated home.

### Role Normalization & Defense-in-Depth
Roles are normalized case-insensitively using `normalizeUserRole()`:
- Handles case variations (`ADMIN`, `admin`, `Admin`) and string variations (`bank staff`, `bank-staff`, `Staff`, `USER`, `customer`).
- **Mathematical Loop Prevention:** All redirect destinations are guaranteed to resolve strictly within the authenticated user's allowed domain, preventing redirect loops.

### Dedicated 403 Forbidden Unauthorized Page (`/unauthorized`)
- Tailored banking-grade 403 error page designed with HeroUI and Lucide icons.
- Displays current user credentials, assigned role chip, and the exact blocked route (`?from=...`).
- Direct action controls: **Return to My Dashboard**, **Go Back**, and **Sign in with another account**.

### Server-Side API Guards & Ownership Verification
- Every protected endpoint in `src/app/api/` enforces server-side role validation via `checkRole()`, `checkAdminRole()`, or `checkCustomerRole()`.
- Customer ownership checks ensure customers can **never** query or mutate bank accounts, transactions, or loans belonging to other users.

---

## 📊 Role Access Matrix

| Feature / Route Path | Admin | Bank Staff | Customer | Guest |
| :--- | :---: | :---: | :---: | :---: |
| `/dashboard/admin/*` | ✅ Full Access | ⛔ 403 Redirect | ⛔ 403 Redirect | 🔒 `/login` |
| `/dashboard/staff/*` | ⛔ 403 Redirect | ✅ Full Access | ⛔ 403 Redirect | 🔒 `/login` |
| `/dashboard/customer/*` | ⛔ 403 Redirect | ⛔ 403 Redirect | ✅ Own Data Only | 🔒 `/login` |
| `/dashboard/loans/*` (Credit Review) | ✅ Full Access | ✅ Full Access | ⛔ 403 Redirect | 🔒 `/login` |
| `/unauthorized` | ✅ Allowed | ✅ Allowed | ✅ Allowed | ✅ Allowed |
| `/dashboard` (Root) | 🔀 `/dashboard/admin` | 🔀 `/dashboard/staff` | 🔀 `/dashboard/customer` | 🔒 `/login` |
| Approve / Reject Loans | ✅ Yes | ❌ No (Forward Only)| ❌ No | ❌ No |
| KYC Document Verification | ✅ Yes | 👁️ View Only | ❌ No | ❌ No |
| Freeze / Unfreeze Accounts | ✅ Yes | ✅ Yes | ❌ No | ❌ No |
| Fund Transfers with PIN | ❌ N/A | ❌ N/A | ✅ Own Account | ❌ No |
| Apply for Loans & Repay | ❌ N/A | ❌ N/A | ✅ Own Account | ❌ No |

---

## 💻 Tech Stack

### Core Framework & Language
- **[Next.js 16](https://nextjs.org/)** — App Router, Server Components, Route Handlers, Turbopack, and Next.js 16 `proxy.ts`.
- **[React 19](https://react.dev/)** — Modern React primitives, Actions, and Hooks.
- **[TypeScript 5](https://www.typescriptlang.org/)** — Strict type safety across UI, API routes, and database layers.

### UI & Styling
- **[HeroUI](https://heroui.com/)** (`@heroui/react`, `@heroui/styles`) — Modern, accessible, banking-ready React component system.
- **[Tailwind CSS v4](https://tailwindcss.com/)** — Utility-first styling with modern token support.
- **[Lucide React](https://lucide.dev/)** — Consistent icon ecosystem.
- **[Recharts](https://recharts.org/)** — Financial charts, velocity metrics, and donut distribution.

### State Management & Data Fetching
- **[Redux Toolkit](https://redux-toolkit.js.org/)** — Centralized client-side state management.
- **[RTK Query](https://redux-toolkit.js.org/rtk-query/overview)** — Efficient API querying, caching, cache invalidation, and optimistic UI updates.

### Authentication & Database
- **[Auth.js (NextAuth v5 Beta)](https://authjs.dev/)** — Session management with JWT strategy and credentials provider.
- **[Bcrypt.js](https://github.com/dcodeIO/bcrypt.js)** — Strong cryptographic hashing for user passwords and transaction PINs.
- **[MongoDB Node Driver](https://www.mongodb.com/)** — High-throughput document database connectivity with aggregation pipelines.

---

## 📂 Project Architecture & Directory Structure

```text
payvibe/
├── scripts/                                 # Automated Database & Test Suites
│   ├── test-regression-security.mjs         # Live RBAC & Authorization suite (33 assertions)
│   ├── test-financial-workflows.mjs         # Financial mutations & balance audit (9 assertions)
│   ├── ensure-indexes.mjs                   # MongoDB performance index configuration
│   ├── reconcile-balances.mjs               # Core ledger balance integrity checks
│   ├── inspect-db.mjs                       # Database diagnostics script
│   └── seed.demo.mjs                        # Demo data seeder
├── src/
│   ├── app/                                 # Next.js App Router
│   │   ├── api/                             # REST API Route Handlers
│   │   │   ├── accounts/                    # Bank accounts API (CRUD, freeze, limits)
│   │   │   ├── admin/                       # Admin executive aggregations & analytics
│   │   │   ├── auth/                        # NextAuth handlers & customer registration
│   │   │   ├── customers/                   # Customer directory & KYC review
│   │   │   ├── loans/                       # Loan applications, appraisal & repayment
│   │   │   ├── requests/                    # Deposit & withdrawal request management
│   │   │   ├── staff/                       # Staff provisioning & administration
│   │   │   └── transactions/                # Ledger, receipt & transfer processing
│   │   ├── dashboard/                       # Protected Multi-Role Dashboards
│   │   │   ├── admin/                       # Administrator views & analytics
│   │   │   ├── staff/                       # Bank staff desk operations
│   │   │   ├── customer/                    # Customer banking, accounts & transfers
│   │   │   ├── loans/                       # Internal applicant risk evaluation
│   │   │   ├── layout.tsx                   # Dashboard sidebar & layout wrapper
│   │   │   └── page.tsx                     # Smart role-redirect entry point
│   │   ├── login/                           # Authentication sign-in portal
│   │   ├── unauthorized/                    # Dedicated 403 Forbidden page
│   │   ├── layout.tsx                       # Root layout & providers
│   │   ├── not-found.tsx                    # Custom 404 Error page
│   │   └── globals.css                      # Global theme variables & tokens
│   ├── components/                          # Modular Reusable React Components
│   │   ├── account/                         # AccountsTable, CreateAccountModal, FreezeModal
│   │   ├── admin/                           # AdminStatsGrid, Charts, Recent Tables, QuickHub
│   │   ├── brand/                           # PayVibeLogo component
│   │   ├── customer/                        # CustomerTable, CustomerFilters, KYC review modals
│   │   ├── loan/                            # LoanCards, ApplicationForms, Appraisal
│   │   ├── request/                         # RequestsTable, RequestFilters, Decision modals
│   │   ├── shared/                          # DashboardSidebar, Navbar, Footer, Receipts
│   │   ├── staff/                           # StaffOverviewStatsGrid, StaffTable, Form modals
│   │   └── transaction/                     # TransactionTable, TransactionFilters, TransferModal
│   ├── lib/                                 # Core Server & Utility Libraries
│   │   ├── auth.ts                          # NextAuth configuration & callbacks
│   │   ├── checkRole.ts                     # Server-side API role & ownership guards
│   │   ├── db.ts                            # MongoDB connection pool singleton
│   │   ├── loan.helper.ts                   # Financial calculations & interest rates
│   │   ├── role.helper.ts                   # Role normalization & route access logic
│   │   └── proxy.ts                         # Proxy export bridge
│   ├── proxy.ts                             # Next.js 16 Edge / Proxy Route Guard
│   ├── redux/                               # Redux Store & RTK Query
│   │   ├── store.ts                         # Store configuration
│   │   ├── rootReducer.ts                   # Combined feature reducers
│   │   ├── baseApi.ts                       # RTK Query base API definition
│   │   └── features/                        # Feature slices & endpoints (account, admin, auth, customer, loan, request, transaction)
│   └── types/                               # TypeScript Type Definitions
├── public/                                  # Static assets & brand graphics
├── .env.example                             # Environment template
├── package.json                             # Dependencies & scripts
└── tsconfig.json                            # TypeScript configuration
```

---

## 🚀 Getting Started

### Prerequisites

Ensure you have the following installed on your environment:
- **Node.js**: `v20.x` or higher (tested with `v24.x`)
- **npm** or **pnpm**
- **MongoDB**: A transaction-capable replica set, either locally configured or on [MongoDB Atlas](https://www.mongodb.com/cloud/atlas). Standalone MongoDB servers are not supported because account creation, transfers, and governance updates use multi-document transactions.

### Installation

1. **Clone the repository:**
   ```bash
   git clone https://github.com/md-moynul/payvibe.git
   cd payvibe
   ```

2. **Install project dependencies:**
   ```bash
   npm install
   ```

### Environment Configuration

Create a `.env.local` or `.env` file in the root directory:

```env
# NextAuth / Auth.js Configuration
AUTH_SECRET=your_super_secret_auth_token_here_generate_with_openssl_rand_base64_32
# Optional: enable IP-based login throttling behind a trusted ingress.
AUTH_TRUSTED_PROXY_SECRET=

# MongoDB Database Configuration
MONGODB_URI=mongodb+srv://<username>:<password>@cluster.mongodb.net/?retryWrites=true&w=majority
MONGODB_DB_NAME=payvibe_db

# Environment
NODE_ENV=development
```

### Trusted Client IP for Login Throttling

Auth.js receives a Web `Request`, which does not expose the connection socket
address. IP-based login throttling therefore uses only the
`x-payvibe-client-ip` and `x-payvibe-proxy-token` headers when the latter
matches `AUTH_TRUSTED_PROXY_SECRET`. Configure the ingress to replace both
headers on every request, set the client IP from the actual connection, and
never pass through client-supplied values. Restrict direct access to the
application origin as defense in depth.

When `AUTH_TRUSTED_PROXY_SECRET` is unset, IP-based throttling is skipped and
per-account lockout remains active. When the secret is configured, login
requests with missing or invalid proxy metadata are rejected; they do not fall
back to `x-forwarded-for` or `x-real-ip`.

### Database Index Deployment

Pause registration and other user phone writes during the migration and
application rollout. Pause admin fee-setting writes until the unique
`feeSettings.key` index is established, and pause login requests until the
unique `loginRateLimits.key` index is established. Review and apply the MongoDB
index setup:

```bash
node --env-file=.env scripts/ensure-indexes.mjs
node --env-file=.env scripts/ensure-indexes.mjs --apply
```

The apply step backfills canonical phone keys and creates the configured
indexes, including unique indexes for canonical phone numbers and
`feeSettings.key` and `loginRateLimits.key`. If legacy phone formats normalize
to the same number, it keeps every user record and assigns the canonical key to
one deterministic record; no user documents or original phone values are
deleted. Each application process also establishes the unique rate-limit key
index before its first IP-rate-limit upsert and does not proceed with that
upsert if index creation fails.
Resume writes only after every application instance stores the canonical phone
key and `--apply` exits successfully, so the unique index protects concurrent
registrations.

### Balance Reconciliation for Existing Data

Before deploying balance writers or resuming balance traffic, run the
reconciliation in dry-run mode, then apply it with a verified-backup reference:

```bash
node --env-file=.env scripts/reconcile-balances.mjs
node --env-file=.env scripts/reconcile-balances.mjs --apply --backup-verified=YOUR_BACKUP_ID_OR_PATH
```

Resume balance writes only when the apply report shows zero remaining mismatches
and zero unresolved manual-review records. Resolve flagged ownership or balance
data manually, then rerun the reconciliation. This establishes numeric user
totals from linked account balances before balance adjustments are applied.

> **Tip:** You can generate a secure `AUTH_SECRET` by running:
> ```bash
> openssl rand -base64 32
> ```

### Running the App

Start the development server with Turbopack:
```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to experience PayVibe.

---

## 🧪 Testing & Quality Assurance Suites

PayVibe includes dedicated end-to-end security, RBAC, and financial mutation verification suites:

### 1. Security & RBAC Regression Suite
```bash
node scripts/test-regression-security.mjs
```
- Validates **33 assertions** covering unauthenticated protection (`401`), customer cross-role prevention (`403`), staff permission boundaries, and admin-only endpoints.

### 2. Financial Workflow & Calculation Suite
```bash
node scripts/test-financial-workflows.mjs
```
- Validates **9 core assertions** verifying accurate BDT currency arithmetic, balance debits, transfer atomicity, and loan interest computations.

### 3. Static Type & Lint Verification
```bash
npx tsc --noEmit
npm run lint
```

---

## 🛠️ Available Scripts

| Script | Command | Purpose |
| :--- | :--- | :--- |
| `npm run dev` | `next dev` | Starts local development server with Turbopack |
| `npm run build` | `next build` | Compiles optimized production build |
| `npm run start` | `next start` | Runs the production build server |
| `npm run lint` | `eslint` | Runs ESLint to inspect code quality and conventions |
| `npx tsc --noEmit` | `tsc --noEmit` | Performs comprehensive TypeScript type-checking |

---

## 🔌 API Endpoints Overview

| Method | Endpoint | Description | Protected Roles |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/auth/register` | Register a new customer account | Public |
| `GET` | `/api/admin/analytics` | Executive platform metrics, rolling cash flow & queues | Admin Only |
| `GET` | `/api/accounts` | Retrieve bank accounts (owned or all) | Authenticated |
| `GET` | `/api/accounts/[id]` | Inspect specific account details | Authenticated + Ownership |
| `PATCH` | `/api/accounts/[id]` | Freeze / Unfreeze / Update daily limits | Admin / Bank Staff |
| `GET` | `/api/customers` | Query customer directory | Admin / Bank Staff |
| `PATCH` | `/api/customers/[id]/kyc` | Approve / Reject KYC verification | Admin Only |
| `GET` | `/api/staff` | List bank staff officers | Admin Only |
| `POST` | `/api/staff` | Provision a new bank staff member | Admin Only |
| `GET` | `/api/transactions` | Query ledger transactions with filters | Authenticated + Ownership |
| `POST` | `/api/transactions/transfer`| Execute instant fund transfer with PIN | Customer |
| `GET` | `/api/loans` | List loan applications (own or all) | Authenticated + Ownership |
| `PATCH` | `/api/loans/[id]` | Approve, reject, or annotate loans | Admin / Bank Staff |
| `POST` | `/api/loans/[id]/repay` | Repay monthly loan installment | Customer (Owner) |
| `GET` | `/api/requests` | List deposit & withdrawal requests | Authenticated + Ownership |
| `PATCH` | `/api/requests/[id]` | Approve / Reject deposit/withdrawal ticket | Admin / Bank Staff |

---

## 📄 License

Distributed under the **MIT License**. See `LICENSE` for more information.

---

<p align="center">
  Crafted with precision for modern, resilient digital banking.
</p>
