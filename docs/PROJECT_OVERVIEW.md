# PayVibe — Project Overview & Architecture Specification

**Project:** PayVibe  
**Tagline:** Bank Smart. Live Better.  
**Repository:** [https://github.com/md-moynul/payvibe](https://github.com/md-moynul/payvibe)  
**Live Application:** [https://payvibe.vercel.app/](https://payvibe.vercel.app/)  
**Document Version:** 1.0.0 (Pre-Redesign Foundation)  

---

## 1. Project Purpose

PayVibe is a full-stack, enterprise-grade digital banking management platform engineered to deliver modern, secure, and intuitive financial services for retail customers, bank operational staff, and system administrators. 

The application streamlines daily banking operations—including multi-tier account management, real-time internal and external fund transfers, deposit/withdrawal requests, loan application workflows, KYC audits, and transaction auditing—through a single, unified Next.js application backed by strict role-based access control (RBAC).

---

## 2. Technology Stack

PayVibe is built on modern web technologies ensuring high performance, type safety, and maintainability:

| Layer | Technology | Version | Purpose |
| :--- | :--- | :--- | :--- |
| **Framework** | Next.js (App Router, Turbopack) | `16.4.6` | Server-rendered pages, client routing, API routes, Turbopack bundling |
| **Runtime Library** | React & React DOM | `19.3.0` | Modern component architecture, server and client components |
| **Language** | TypeScript | `^5.0.0` | Strict static typing across models, slices, components, and API routes |
| **Styling & CSS** | Tailwind CSS (Turbopack Engine) | `4.3.3` | Utility-first CSS engine with `@theme` token definitions |
| **UI Component System** | HeroUI | `^3.2.8` | Accessible primitives (Table, Modal, Button, Chip, Tabs, Dropdown) |
| **Global State & Cache**| Redux Toolkit & React-Redux | `^2.15.0` / `^9.3.1` | Auth state slice, UI state, RTK Query caching & data invalidation |
| **Authentication** | NextAuth.js (Auth.js) | `^5.0.0-beta.32` | Credentials provider, JWT session handling, role extraction |
| **Database Adapter** | `@auth/mongodb-adapter` | `^3.11.3` | Native NextAuth MongoDB integration |
| **Database Engine** | MongoDB Official Driver | `^6.22.0` | NoSQL persistence for users, accounts, transactions, and loans |
| **Data Visualization** | Recharts | `^3.11.1` | Financial analytics charts, transaction volume, and trend curves |
| **Iconography** | Lucide React | `^1.79.0` | Consistent, accessible stroke icons |
| **Cryptography** | bcryptjs | `^3.0.3` | Secure password hashing and salt verification |

---

## 3. Existing Roles & Access Control Model

PayVibe enforces a strict 3-tier Role-Based Access Control (RBAC) model. Roles are normalized case-insensitively and verified at both edge routing middleware (`src/proxy.ts`) and server-side API guards (`src/lib/checkRole.ts`).

### 3.1. System Administrator (`admin`)
*Full platform visibility and governance.*
- **System Metrics:** High-level analytics on total bank capital, active users, loans, and system velocity.
- **Account Management:** View all bank accounts across customers, edit daily transfer limits, freeze/unfreeze accounts.
- **Staff Administration:** Onboard new bank staff, manage assignments, monitor activity.
- **Customer Oversight:** View complete customer directory, KYC compliance statuses, linked bank accounts.
- **Loan Approvals:** Comprehensive loan workflow review; approve, reject, or request collateral re-assessment.
- **Service Requests:** Global oversight of customer support and account change requests.
- **Transaction Audit Log:** Platform-wide immutable financial transaction ledger.

### 3.2. Bank Staff (`bank-staff`)
*Operational branch and customer management.*
- **Staff Dashboard:** Daily queue of pending approvals, new requests, and verification tasks.
- **Account Verification:** Review and inspect customer accounts and balance histories.
- **KYC Compliance:** Audit identity documents submitted by customers, update verification statuses.
- **Loan Processing:** Validate applicant information, calculate credit risk, and recommend approval/rejection.
- **Service Request Handling:** Process customer inquiries, balance adjustments, and account freeze requests.
- **Transaction Auditing:** Search and verify disputed transactions.

### 3.3. Retail Customer (`customer`)
*Personal banking and financial management.*
- **Personal Dashboard:** Account balance summary, recent transactions, quick action bar.
- **Account Overview:** Detailed view of checking/savings accounts, account numbers, and routing information.
- **Transfers:** Instant internal transfers between PayVibe users and external ACH/wire transfers.
- **Deposits & Withdrawals:** Submit fund deposit or withdrawal requests with tracking.
- **Loan Management:** Apply for personal/business loans, view payment schedules, and make repayments.
- **Transaction History:** Searchable, filterable personal transaction records with downloadable statements.

---

## 4. Existing Application Routes Inventory

### 4.1. Public & Shared Routes
- `/`: Public landing page showcasing PayVibe features and benefits.
- `/login`: Secure user authentication and credentials entry.
- `/unauthorized`: Dedicated 403 Access Restricted screen featuring detailed role metadata, target route inspection, and safe dashboard fallback navigation.
- `/dashboard`: Intelligent entry router redirecting users to their role-specific dashboard.

### 4.2. Administrator Routes (`/dashboard/admin/*`)
- `/dashboard/admin`: Admin dashboard overview and analytics.
- `/dashboard/admin/accounts`: Bank accounts management table with status filtering and limit controls.
- `/dashboard/admin/accounts/[id]`: Deep-dive account view with transaction history.
- `/dashboard/admin/customers`: Customer directory and verification portal.
- `/dashboard/admin/staff`: Staff onboarding and team management.
- `/dashboard/admin/loans`: Loan approval queue and decision engine.
- `/dashboard/admin/requests`: System-wide customer service requests.
- `/dashboard/admin/transactions`: Global audit log of all financial movements.

### 4.3. Bank Staff Routes (`/dashboard/staff/*`)
- `/dashboard/staff`: Staff operations dashboard.
- `/dashboard/staff/accounts`: Customer accounts list and search.
- `/dashboard/staff/accounts/[id]`: Account details inspection.
- `/dashboard/staff/customers`: Customer profiles and KYC documents.
- `/dashboard/staff/loans`: Loan application evaluation queue.
- `/dashboard/staff/requests`: Customer inquiries and support tickets.
- `/dashboard/staff/transactions`: Branch transaction records.

### 4.4. Customer Routes (`/dashboard/customer/*`)
- `/dashboard/customer`: Customer overview, quick balance, and account cards.
- `/dashboard/customer/account`: Primary account summary.
- `/dashboard/customer/accounts/[id]`: Individual account breakdown.
- `/dashboard/customer/transfers`: Fund transfer interface.
- `/dashboard/customer/deposits-withdrawals`: Deposit & withdrawal hub.
- `/dashboard/customer/deposits-withdrawals/deposits`: Deposit submission & history.
- `/dashboard/customer/deposits-withdrawals/withdrawals`: Withdrawal request portal.
- `/dashboard/customer/loans`: Personal loan applications and repayment.
- `/dashboard/customer/transactions`: Personal transaction ledger.
- `/dashboard/loans/[loanId]/applicant`: Detailed loan applicant profile preview.

---

## 5. Existing Backend API Routes

| Endpoint | HTTP Methods | Description | Role Restriction |
| :--- | :--- | :--- | :--- |
| `/api/auth/[...nextauth]` | `GET`, `POST` | NextAuth session, login, and callback processing | Public |
| `/api/auth/register` | `POST` | New user registration and account initialization | Public |
| `/api/accounts` | `GET`, `POST` | Retrieve accounts list, create new bank account | Authenticated |
| `/api/accounts/[id]` | `GET`, `PATCH`, `DELETE`| Retrieve account, update status/limits, close account | Role / Owner |
| `/api/customers` | `GET` | List customer records with search and pagination | Admin, Staff |
| `/api/customers/[id]` | `GET`, `PATCH` | Retrieve customer profile, update status | Admin, Staff, Owner |
| `/api/customers/[id]/kyc` | `GET`, `POST`, `PATCH` | KYC document verification and submission | Admin, Staff, Owner |
| `/api/loans` | `GET`, `POST` | List loans or apply for a new loan | Authenticated |
| `/api/loans/[id]` | `GET`, `PATCH` | Retrieve loan details, update status (approve/reject) | Admin, Staff, Owner |
| `/api/loans/[id]/applicant-info` | `GET` | Retrieve applicant background information | Admin, Staff |
| `/api/loans/[id]/repay` | `POST` | Submit loan installment repayment | Customer (Owner) |
| `/api/requests` | `GET`, `POST` | List service requests or create new request | Authenticated |
| `/api/requests/[id]` | `GET`, `PATCH` | Inspect request or update ticket status | Admin, Staff |
| `/api/staff` | `GET`, `POST` | List bank staff members or onboard new staff | Admin |
| `/api/staff/[id]` | `GET`, `PATCH`, `DELETE` | Manage staff member status and permissions | Admin |
| `/api/transactions` | `GET` | Paginated transaction history | Authenticated |
| `/api/transactions/[id]` | `GET` | Specific transaction receipt and audit trail | Authenticated |
| `/api/transactions/transfer` | `POST` | Execute atomic money transfer between accounts | Customer |

---

## 6. Architecture & Data Flow

```mermaid
flowchart TD
    Client["Next.js App Router Client (React 19)"]
    Proxy["Route Guard Middleware (src/proxy.ts)"]
    AuthGate{"Role Validation"}
    Unauthorized["/unauthorized (403 Safe Landing)"]
    Dashboard["Role Dashboard (/dashboard/admin | staff | customer)"]
    RTK["Redux Toolkit & RTK Query"]
    APIRoute["Server API Routes (/api/*)"]
    ServerGuard{"checkRole Guard"}
    DB[(MongoDB Database)]

    Client --> Proxy
    Proxy --> AuthGate
    AuthGate -- "Unauthorized Role" --> Unauthorized
    AuthGate -- "Authorized" --> Dashboard

    Dashboard --> RTK
    RTK --> APIRoute
    APIRoute --> ServerGuard
    ServerGuard -- "Invalid Perms" --> APIRoute
    ServerGuard -- "Authorized" --> DB
```

---

## 7. Current Application Functionality vs. Planned Enhancements

To maintain complete architectural integrity, existing operational components are strictly segregated from planned enhancements:

### Existing (In Production)
- Full NextAuth session lifecycle with MongoDB persistence.
- Complete role protection routing preventing customer escalation into admin/staff views.
- Functional bank accounts table with limits modal and account freeze mutations.
- Functional transaction transfers and ledger queries via RTK Query.
- Responsive 403 unauthorized handler with contextual diagnostic data.

### Planned (Post Brand-Setup Redesign)
- Complete visual overhaul aligning all views with the PayVibe Design System tokens (`#635BFF` primary, modern cards, refined typography).
- Responsive sidebar navigation layout replacing legacy header navigation in dashboards.
- Refined micro-interactions, skeleton loaders, and empty state illustrations.
- Official SVG vector logo assets integration upon receipt from project owner.
