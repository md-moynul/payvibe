# PayVibe — Design System & Component Specification

**Framework:** Next.js 16 + Tailwind CSS v4 + HeroUI  
**Typography:** Inter  
**Primary Accent:** `#635BFF` (Light) / `#8B83FF` (Dark)  
**Document Version:** 1.0.0  

---

## 1. Design Tokens & CSS Custom Properties

PayVibe standardizes design tokens through semantic CSS variables defined in `src/app/globals.css`. These variables automatically adapt to the user's selected theme (Light vs. Dark mode).

### 1.1. Color Tokens Reference

```css
/* Light Theme */
:root {
  --brand-primary: #635BFF;
  --brand-primary-dark: #4F46E5;
  --brand-primary-light: #A5B4FC;
  --brand-dark-navy: #101828;

  --bg-app: #F5F7FB;
  --surface: #FFFFFF;
  --surface-secondary: #F8FAFC;
  --text-primary: #101828;
  --text-secondary: #475467;
  --text-muted: #667085;
  --border: #E4E7EC;

  --primary: #635BFF;
  --primary-hover: #4F46E5;
  --primary-soft: #EDEBFF;

  --success: #16B887;
  --warning: #F59E0B;
  --error: #EF4444;
  --info: #3882F6;
}

/* Dark Theme */
.dark, [data-theme="dark"] {
  --brand-primary: #8B83FF;
  --brand-primary-dark: #635BFF;
  --brand-primary-light: #A5A0FF;
  --brand-dark-navy: #101828;

  --bg-app: #0B0F1A;
  --surface: #111827;
  --surface-secondary: #1F2937;
  --text-primary: #F8FAFC;
  --text-secondary: #CBD5E1;
  --text-muted: #94A3B8;
  --border: #334155;

  --primary: #8B83FF;
  --primary-hover: #A5A0FF;
  --primary-soft: #252044;

  --success: #34D399;
  --warning: #FBBF24;
  --error: #F87171;
  --info: #60A5FA;
}
```

---

## 2. Spacing & Sizing Scale

PayVibe enforces a strict 4px grid system:

| Token | Pixels | Tailwind Utility | Standard Banking Context |
| :--- | :--- | :--- | :--- |
| `1` | `4px` | `p-1`, `gap-1` | Badge padding, icon micro-spacing |
| `2` | `8px` | `p-2`, `gap-2` | Button inner padding, small chips |
| `3` | `12px` | `p-3`, `gap-3` | Input vertical padding, list item gaps |
| `4` | `16px` | `p-4`, `gap-4` | Standard card inner padding (compact) |
| `5` | `20px` | `p-5`, `gap-5` | Medium card padding, modal body inset |
| `6` | `24px` | `p-6`, `gap-6` | Standard desktop card padding, section gaps |
| `8` | `32px` | `p-8`, `gap-8` | Dashboard widget separation, modal margins |
| `10` | `40px` | `p-10`, `gap-10` | Major dashboard grid gutters |
| `12` | `48px` | `p-12`, `gap-12` | Empty state container vertical padding |
| `16` | `64px` | `p-16`, `gap-16` | Hero section padding, public page blocks |

---

## 3. Border Radius Hierarchy

Geometric consistency creates visual harmony across dense financial tables and soft modal surfaces:

| Token | Value | Tailwind Class | Application |
| :--- | :--- | :--- | :--- |
| `sm` | `6px` | `rounded-sm` | Status tags, badge pills, compact chips |
| `md` | `8px` | `rounded-md` | Form input fields, dropdown trigger buttons |
| `lg` | `12px` | `rounded-lg` | Standard action buttons, alert banners |
| `xl` | `16px` | `rounded-xl` | Metric cards, financial tables, charts |
| `2xl` | `20px` | `rounded-2xl` | Floating modals, dialogs, drawers |
| `3xl` | `24px` | `rounded-3xl` | Promotional containers, onboarding cards |

---

## 4. Typography Scale

Configured with font family `Inter` and optimized tracking:

| Element | Size / Line-Height | Weight | Tailwind Class | Usage |
| :--- | :--- | :--- | :--- | :--- |
| **Display** | `32px / 40px` | Bold (`700`) | `text-3xl font-bold tracking-tight` | Landing hero, total net-worth display |
| **Heading 1** | `24px / 32px` | Bold (`700`) | `text-2xl font-bold tracking-tight` | Dashboard view titles (e.g. "Bank Accounts") |
| **Heading 2** | `20px / 28px` | SemiBold (`600`) | `text-xl font-semibold` | Card headers, modal titles |
| **Heading 3** | `16px / 24px` | SemiBold (`600`) | `text-base font-semibold` | Widget section titles, table column group |
| **Body (Default)** | `14px / 20px` | Regular (`400`) | `text-sm font-normal` | Table rows, form descriptions, body copy |
| **Body Medium** | `14px / 20px` | Medium (`500`) | `text-sm font-medium` | Form labels, button text, user names |
| **Caption / Small**| `12px / 16px` | Regular (`400`) | `text-xs text-text-muted` | Sub-labels, account routing numbers |
| **Micro Tag** | `11px / 14px` | SemiBold (`600`) | `text-[11px] font-semibold tracking-wide` | Status pills ("ACTIVE", "FROZEN", "PENDING") |

---

## 5. UI Component Specifications

### 5.1. Buttons
Buttons are the primary interactive drivers of financial transactions.

```tsx
// 1. Primary Action Button
<button className="h-10 px-4 rounded-lg bg-[var(--primary)] hover:bg-[var(--primary-hover)] text-white text-sm font-medium transition-colors shadow-sm focus:outline-none focus:ring-2 focus:ring-[var(--brand-primary-light)]">
  Transfer Funds
</button>

// 2. Secondary / Outline Button
<button className="h-10 px-4 rounded-lg bg-[var(--surface)] hover:bg-[var(--surface-secondary)] border border-[var(--border)] text-[var(--text-primary)] text-sm font-medium transition-colors">
  Export Statement
</button>

// 3. Danger / Destructive Action Button
<button className="h-10 px-4 rounded-lg bg-[var(--error)] hover:opacity-90 text-white text-sm font-medium transition-opacity">
  Freeze Account
</button>

// 4. Soft Ghost Button
<button className="h-10 px-3 rounded-lg text-[var(--primary)] hover:bg-[var(--primary-soft)] text-sm font-medium transition-colors">
  View Details
</button>
```

### 5.2. Cards
Cards structure financial metrics, balances, and operational blocks.

```tsx
<div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-6 shadow-sm transition-all hover:shadow-md">
  <div className="flex items-center justify-between pb-4">
    <span className="text-sm font-medium text-[var(--text-secondary)]">Checking Account</span>
    <span className="rounded-md bg-[var(--primary-soft)] px-2 py-0.5 text-xs font-semibold text-[var(--primary)]">
      Active
    </span>
  </div>
  <p className="text-2xl font-bold tracking-tight text-[var(--text-primary)]">$14,250.00</p>
  <p className="mt-1 text-xs text-[var(--text-muted)]">Acc: •••• 4892</p>
</div>
```

### 5.3. Form Controls & Inputs
Forms handle deposits, transfers, KYC submissions, and loan details.

```tsx
<div className="space-y-1.5">
  <label className="text-xs font-medium text-[var(--text-secondary)]">Transfer Amount (USD)</label>
  <input
    type="text"
    placeholder="0.00"
    className="w-full h-10 px-3.5 rounded-lg border border-[var(--border)] bg-[var(--surface)] text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--primary)] focus:outline-none focus:ring-2 focus:ring-[var(--brand-primary-light)]/30 transition-all"
  />
  <span className="text-xs text-[var(--text-muted)]">Daily transfer limit: $10,000.00</span>
</div>
```

### 5.4. Data Tables
Data tables display bank accounts, audit logs, and customer registries with maximum scannability.

```tsx
<div className="overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--surface)] shadow-sm">
  <table className="w-full text-left border-collapse">
    <thead>
      <tr className="border-b border-[var(--border)] bg-[var(--surface-secondary)] text-xs font-semibold uppercase text-[var(--text-secondary)] tracking-wider">
        <th className="px-5 py-3">Account Holder</th>
        <th className="px-5 py-3">Account Number</th>
        <th className="px-5 py-3">Balance</th>
        <th className="px-5 py-3">Status</th>
        <th className="px-5 py-3 text-right">Actions</th>
      </tr>
    </thead>
    <tbody className="divide-y divide-[var(--border)] text-sm text-[var(--text-primary)]">
      <tr className="hover:bg-[var(--surface-secondary)]/60 transition-colors">
        <td className="px-5 py-4 font-medium">Jane Doe</td>
        <td className="px-5 py-4 font-mono text-xs">PV-8392-1092</td>
        <td className="px-5 py-4 font-semibold">$5,420.50</td>
        <td className="px-5 py-4">
          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400">
            Active
          </span>
        </td>
        <td className="px-5 py-4 text-right">
          <button className="text-xs font-medium text-[var(--primary)] hover:underline">View</button>
        </td>
      </tr>
    </tbody>
  </table>
</div>
```

### 5.5. Modals & Dialogs
Modals require high focus isolation and accessible escape paths.
- Backdrop: `backdrop-blur-sm bg-black/50`
- Surface: `bg-[var(--surface)] border border-[var(--border)] rounded-2xl shadow-2xl`
- Padding: `p-6`
- Widths: `sm` (400px), `md` (540px), `lg` (720px), `xl` (900px)

---

## 6. Elevation & Shadow Tokens

PayVibe avoids harsh, outdated black drop-shadows. Shadows are tinted with `--brand-dark-navy`:

| Level | Value | Usage |
| :--- | :--- | :--- |
| **`shadow-xs`** | `0 1px 2px 0 rgba(16, 24, 40, 0.05)` | Small buttons, pills, subtle inputs |
| **`shadow-sm`** | `0 1px 3px 0 rgba(16, 24, 40, 0.1), 0 1px 2px -1px rgba(16, 24, 40, 0.06)` | Standard cards, table wrappers |
| **`shadow-md`** | `0 4px 6px -1px rgba(16, 24, 40, 0.1), 0 2px 4px -2px rgba(16, 24, 40, 0.06)` | Hovered cards, dropdown menus |
| **`shadow-lg`** | `0 10px 15px -3px rgba(16, 24, 40, 0.1), 0 4px 6px -4px rgba(16, 24, 40, 0.05)` | Sticky navigation bars, popovers |
| **`shadow-2xl`**| `0 25px 50px -12px rgba(16, 24, 40, 0.25)` | Centered modals, confirmation dialogs |
