# PayVibe — UI/UX Guidelines & Interaction Specification

**Design Foundation:** Modern, Trustworthy, Premium  
**Accessibility Target:** WCAG 2.1 AA  
**Responsive Strategy:** Mobile-First Adaptive  
**Document Version:** 1.0.0  

---

## 1. Navigation Architecture

Navigation in PayVibe provides clear spatial orientation while strictly enforcing Role-Based Access Control (RBAC).

```mermaid
flowchart TD
    User([Authenticated User])
    RootNav["Primary Global Shell"]
    Sidebar["Collapsible Sidebar Navigation (Desktop)"]
    Drawer["Mobile Off-Canvas Drawer (< 1024px)"]
    Header["Top Utility Bar (Breadcrumbs, Quick Actions, Profile)"]
    
    User --> RootNav
    RootNav --> Sidebar
    RootNav --> Drawer
    RootNav --> Header
```

### 1.1. Navigation Guidelines
1. **Zero Dead Ends:** Every sub-page (e.g. `/dashboard/admin/accounts/[id]`) must provide breadcrumb hierarchy and a safe back button with router history fallback.
2. **Role-Scoped Visibility:** Navigation items belonging to restricted roles (e.g., admin staff management) must never render in customer or bank-staff navigation menus.
3. **Current View State:** Active navigation items must display a solid indicator pill with `--primary-soft` background, `--primary` text, and a distinct left edge bar (`border-l-4 border-primary`).

---

## 2. Sidebar Component Specification

The sidebar is the primary anchor of desktop dashboard views.

- **Desktop Width (Expanded):** `260px` fixed width with sticky positioning (`sticky top-0 h-screen`).
- **Collapsed Mode (Tablet / User Toggle):** `72px` showing centered icon triggers with accessible hover tooltips.
- **Mobile Mode (< 1024px):** Fully hidden, triggered via a slide-out hamburger drawer (`z-50`) with backdrop blur.

### 2.1. Anatomy of the PayVibe Sidebar
1. **Header Area:** PayVibe logo (`<PayVibeLogo />`) linked to the user's role-specific dashboard.
2. **Main Navigation List:** Grouped logically:
   - *Core Banking:* Dashboard, Accounts, Transfers, Deposits & Withdrawals.
   - *Operations:* Customers, Loan Applications, Service Requests.
   - *System:* Staff Management, Global Audit Log, Security.
3. **Footer User Pill:**
   - User display name and email.
   - Role badge chip (`Customer`, `Bank Staff`, or `Admin`).
   - Quick sign-out trigger with confirmation.

---

## 3. Dashboard Layout & Grid System

Dashboards use a responsive 12-column grid layout with standard padding:

### 3.1. Standard Page Container
```tsx
<main className="min-h-screen bg-[var(--bg-app)] px-4 py-6 sm:px-6 lg:px-8">
  <div className="mx-auto max-w-7xl space-y-6">
    {/* Page Header with Action Bar */}
    <header className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[var(--text-primary)]">
          Bank Accounts
        </h1>
        <p className="text-sm text-[var(--text-secondary)]">
          Manage corporate and customer depository accounts and limits.
        </p>
      </div>
      <div className="flex items-center gap-3">
        <button className="h-10 px-4 rounded-lg bg-[var(--primary)] text-white text-sm font-medium">
          Create Account
        </button>
      </div>
    </header>

    {/* Metric Overview Cards (KPIs) */}
    <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {/* Metric Cards */}
    </section>

    {/* Primary Data Table / View */}
    <section className="space-y-4">
      {/* Table / Content */}
    </section>
  </div>
</main>
```

---

## 4. Responsive Breakpoints

| Breakpoint | Viewport Width | Layout Behavior |
| :--- | :--- | :--- |
| **Mobile (`sm`)** | `< 640px` | Single-column stack. Tables convert to card lists or horizontal scroll wrappers. Minimum touch targets `44px`. |
| **Tablet (`md`)** | `640px – 1023px` | 2-column KPI grids. Collapsed or drawer sidebar. Data tables with priority columns visible. |
| **Desktop (`lg`)** | `1024px – 1279px`| Full fixed sidebar (`260px`). Complete multi-column data tables. |
| **Wide Desktop (`xl`)** | `≥ 1280px` | 4-column metric rows. Centered canvas (`max-w-7xl`) preventing ultra-wide eye strain. |

---

## 5. Accessibility (WCAG 2.1 AA Compliance)

To serve all users equitably and satisfy banking regulatory compliance:

1. **Color Contrast:**
   - Body copy (`--text-primary` on `--surface` or `--bg-app`) maintains a contrast ratio of at least `7:1`.
   - Secondary text (`--text-secondary`) maintains at least `4.8:1`.
   - Never convey status solely through color—always pair colors with text labels or icons (e.g. `[CheckIcon] Active`).
2. **Keyboard Navigation:**
   - Every interactive control must be focusable via the `Tab` key.
   - Focus rings must be sharply visible: `focus-visible:ring-2 focus-visible:ring-[var(--brand-primary)] focus-visible:outline-none`.
   - Modals trap focus and close upon `Escape` key press.
3. **Screen Readers:**
   - Non-decorative icons must feature `aria-label` or `sr-only` descriptions.
   - Financial tables use `th scope="col"` and clear column header associations.
   - Asynchronous updates announce via `aria-live="polite"`.

---

## 6. System State Guidelines

### 6.1. Loading States
- **Skeletons over Spinners:** For initial page loads, display pulse skeletons matching the exact dimensions of cards and tables to prevent cumulative layout shift (CLS).
- **In-Button Spinners:** During async mutations (transfer processing, limit changes), replace button text with a spinner while keeping button dimensions fixed.

### 6.2. Empty States
Every table and list must handle empty data states gracefully:
- **Visual Anchor:** Clean stroke illustration or badge icon.
- **Clear Explanation:** Specific message describing the situation (e.g. *"No transactions found for the selected date range."*).
- **Corrective Action:** Single primary CTA button (e.g. *"Reset Filters"* or *"Initiate First Transfer"*).

### 6.3. Error States
Financial applications must never leave the user guessing when an operation fails:
- **Human-Readable Message:** Avoid raw server error dumps. Translate API codes into actionable guidance.
- **Reference / Correlation ID:** Provide transaction reference code for customer support.
- **Immediate Recovery Action:** Explicit retry button or direct link to support.

### 6.4. Access Denied (403 Unauthorized)
When an RBAC violation occurs:
- Isolate the error cleanly in the `/unauthorized` route.
- Clearly present the user's current account, assigned role, and attempted target URL.
- Provide unambiguous navigation: "Return to My Dashboard", "Go Back", or "Sign in with another account".
