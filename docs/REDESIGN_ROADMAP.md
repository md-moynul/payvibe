# PayVibe — UI Redesign Roadmap & Implementation Plan

**Project:** PayVibe  
**Target:** Modern, Trustworthy, Premium Digital Banking UI  
**Phase Status:** Phase 0 Completed (Awaiting Owner Review)  
**Document Version:** 1.0.0  

---

## 1. Executive Summary

This roadmap defines the structured, phase-by-phase execution plan for the complete visual and interactive redesign of the PayVibe banking platform. 

> [!IMPORTANT]
> **Zero Disruption Policy:** Redesign activities strictly modify UI presentation and layout components. Authentication logic, API endpoints, database schemas, business validation rules, and route names will remain untouched.

---

## 2. Phase-by-Phase Implementation Plan

```mermaid
flowchart LR
    P0["Phase 0: Brand & Design Tokens (CURRENT)"]
    P1["Phase 1: Shared Shell & Navigation"]
    P2["Phase 2: Customer Portal"]
    P3["Phase 3: Bank Staff Portal"]
    P4["Phase 4: Admin Governance"]
    P5["Phase 5: Polish & QA"]

    P0 --> P1
    P1 --> P2
    P2 --> P3
    P3 --> P4
    P4 --> P5
```

### Phase 0: Brand Identity & Design Tokens Setup *(CURRENT)*
- [x] Configure brand color tokens in `src/app/globals.css` (`#635BFF` primary, surface tokens, light/dark palettes).
- [x] Configure typography in `src/app/layout.tsx` (`Inter` Latin font weights 400, 500, 600, 700).
- [x] Implement `<PayVibeLogo />` supporting 4 variants, custom monochrome recoloring via CSS masks, and icon/wordmark modes.
- [x] Prepare asset directory structure (`public/branding/`) awaiting official SVG vector assets.
- [x] Author comprehensive documentation suite in `docs/`.
- [ ] Receive project owner approval before writing application UI changes.

### Phase 1: Shared Shell & Navigation Redesign
*Focus: Establishing the responsive container, dashboard sidebar, and top utility bar.*
- [ ] Implement responsive `PayVibeSidebar` component with collapsible desktop state (`260px` / `72px`) and mobile off-canvas drawer.
- [ ] Implement `DashboardHeader` with breadcrumbs, role badge, user profile menu, and sign-out action.
- [ ] Refresh Public Shell (`/`, `/login`, `/unauthorized`) to use standard brand tokens and `<PayVibeLogo />`.
- [ ] Verify light/dark theme toggle persistence across dashboard layouts.

### Phase 2: Retail Customer Portal Redesign
*Focus: Personal financial dashboard, balance metrics, seamless money movement.*
- [ ] `/dashboard/customer`: Transform dashboard overview with modern account cards, quick transfer widget, and recent activity timeline.
- [ ] `/dashboard/customer/account` & `/dashboard/customer/accounts/[id]`: High-density account details with copyable account numbers.
- [ ] `/dashboard/customer/transfers`: Multi-step transfer wizard with immediate balance deduction feedback.
- [ ] `/dashboard/customer/deposits-withdrawals`: Streamlined deposit/withdrawal request cards and history.
- [ ] `/dashboard/customer/transactions`: Filterable, searchable transaction table with export options.
- [ ] `/dashboard/customer/loans`: Personal loan status cards, repayment modal, and eligibility estimator.

### Phase 3: Bank Staff Operations Portal Redesign
*Focus: Fast queue triage, customer inspection, operational workflows.*
- [ ] `/dashboard/staff`: Operational KPI header (pending requests, loan reviews, new accounts).
- [ ] `/dashboard/staff/accounts` & `/dashboard/staff/accounts/[id]`: Account inspection view with balance logs.
- [ ] `/dashboard/staff/customers`: Customer directory with KYC verification drawer and document preview.
- [ ] `/dashboard/staff/loans`: Loan application workbench with applicant background viewer.
- [ ] `/dashboard/staff/requests`: Ticket management with status filter and quick response actions.
- [ ] `/dashboard/staff/transactions`: Branch transaction records with dispute flags.

### Phase 4: Administrator Governance Portal Redesign
*Focus: Platform health analytics, strict limit governance, staff onboarding.*
- [ ] `/dashboard/admin`: Comprehensive platform analytics with Recharts visualizations.
- [ ] `/dashboard/admin/accounts` & `.../[id]`: Enterprise accounts table with inline limit adjustment modal and freeze/unfreeze controls.
- [ ] `/dashboard/admin/staff`: Staff roster table, role assignment controls, and add-staff modal.
- [ ] `/dashboard/admin/customers`: Full customer audit log.
- [ ] `/dashboard/admin/loans`: Loan approval decision center with risk tier badges.
- [ ] `/dashboard/admin/requests`: System-wide request triage.
- [ ] `/dashboard/admin/transactions`: Immutable platform transaction audit ledger.

### Phase 5: Verification, Accessibility & Quality Assurance
- [ ] End-to-end audit for WCAG 2.1 AA accessibility (color contrast, keyboard focus rings, screen reader landmarks).
- [ ] Full responsiveness test across Mobile (iPhone/Pixel), Tablet (iPad), and Desktop viewports.
- [ ] Performance benchmarking (Lighthouse score targets: Performance > 90, Accessibility > 95).
- [ ] Strict verification that all route guards (`src/proxy.ts`) and API permissions (`src/lib/checkRole.ts`) remain intact.

---

## 3. Existing Page Inventory to Redesign

| Route Path | Current Role | Current State | Target Redesign Focus |
| :--- | :--- | :--- | :--- |
| `/` | Public | Functional landing page | Elevate typography, brand primary accents, premium hero |
| `/login` | Public | Standard form | Brand logo integration, refined card border & inputs |
| `/unauthorized` | Shared (403) | Modernized 403 card | Retain security emblem, connect brand logo |
| `/dashboard/customer` | Customer | Basic card overview | Premium net-worth card, modern transaction list |
| `/dashboard/customer/transfers` | Customer | Basic transfer forms | Multi-step interactive flow with safety confirmations |
| `/dashboard/customer/transactions`| Customer | Table view | Enhanced filtering, search, and category chips |
| `/dashboard/customer/loans` | Customer | Loan cards | Progress bars for repayments, application modal |
| `/dashboard/staff/*` | Bank Staff | Functional operational views | Dense data tables, KYC verification drawers |
| `/dashboard/admin/*` | Admin | Functional admin views | Analytics dashboards, limits modals, staff tables |

---

## 4. Reusable Component Inventory

To ensure modularity and code reuse, the redesign will standardize the following components:

```
src/components/
├── brand/
│   ├── PayVibeLogo.tsx             # Approved brand logo component
│   └── BrandBadge.tsx              # Role & environment pills
├── shared/
│   ├── PayVibeSidebar.tsx          # Responsive navigation sidebar
│   ├── DashboardHeader.tsx         # Header bar with user profile & breadcrumbs
│   ├── StatCard.tsx                # Metric KPI card with trend indicator
│   ├── DataTable.tsx               # Standardized accessible table container
│   ├── StatusChip.tsx              # Semantic status pills (Success, Warning, Error)
│   ├── EmptyState.tsx              # Clean empty state with icon & CTA
│   └── SkeletonLoader.tsx          # Card and table loading skeletons
└── modals/
    ├── ConfirmModal.tsx            # Generic destructive action confirmation
    └── LimitsModal.tsx             # Admin account limits configuration
```

---

## 5. Testing & Verification Checklist

Before advancing any redesign phase into production:
- [ ] **Typecheck:** `npx tsc --noEmit` runs with 0 errors.
- [ ] **Linter:** `npm run lint` passes with 0 warnings/errors.
- [ ] **RBAC Isolation:** Verify customer cannot navigate to `/dashboard/admin/*` or `/dashboard/staff/*`.
- [ ] **Theme Stability:** Verify seamless transitions between light and dark modes with no text contrast clipping.
- [ ] **Asset Purity:** Verify no substitute, fake, or distorted logos are present in the build.
