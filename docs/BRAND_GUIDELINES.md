# PayVibe — Brand Guidelines & Identity System

**Brand Name:** PayVibe  
**Brand Tagline:** Bank Smart. Live Better.  
**Personality:** Modern, Trustworthy, Premium  
**Primary Color:** Electric Royal Purple (`#635BFF`)  
**Typography:** Inter (Weights: 400, 500, 600, 700)  
**Document Version:** 1.0.0  

---

## 1. Brand Core & Personality

PayVibe represents the future of consumer and enterprise financial technology. The brand exists to eliminate financial complexity through seamless, secure, and intuitive digital banking experiences.

### 1.1. Core Values & Traits
- **Modern:** Fluid, responsive, and minimalist interface design devoid of legacy banking friction.
- **Trustworthy:** Strict cryptographic security, role-based safety gates, transparent audits, and deterministic financial operations.
- **Premium:** Crisp typography, elevated visual depth, balanced micro-interactions, and carefully calibrated contrast in both light and dark themes.

---

## 2. Approved Logo Assets & Usage

The PayVibe brand logo is anchored by the **Approved Wallet Icon** and custom typography. 

> [!IMPORTANT]
> **Strict Logo Policy:** The PayVibe logo geometry is finalized. Under no circumstances should team members or automated tooling redraw, modify proportions, distort vector paths, or generate synthetic AI substitutes. All logo integrations must consume the official vector assets directly.

### 2.1. Expected Asset Structure
Official vector assets reside in the `public/branding/` root:

```
public/branding/
├── logo-full-color.svg     # Default brand logo (Full color on supported surfaces)
├── logo-light.svg          # Optimized for high-contrast light surfaces
├── logo-dark.svg           # Optimized for dark mode surfaces (#0B0F1A / #111827)
├── logo-monochrome.svg     # Single-tone vector geometry for dynamic coloring
├── logo-icon.svg           # Compact icon-only mark (collapsible sidebars / mobile)
└── favicon.svg             # Scalable browser favicon
```

### 2.2. Approved Logo Variants

| Variant | Recommended Surface | Purpose & Usage Rules |
| :--- | :--- | :--- |
| **Full Color** | Light neutral backgrounds (`#F5F7FB`, `#FFFFFF`) | Default brand expression across landing pages, public navigation, and marketing assets. |
| **Light** | Light grey/slate cards & surfaces | Use when subtle background contrast requires crisp, calibrated brand tones. |
| **Dark** | Dark theme surfaces (`#0B0F1A`, `#111827`, `#1F2937`) | High-legibility variant featuring soft luminous accents for dark mode dashboards. |
| **Monochrome** | High-contrast single-color applications | Used for custom color theming, single-ink documents, or user-selected brand highlights. |
| **Icon Only** | Mobile headers, collapsed sidebars, browser tabs | Standalone wallet icon when viewport space is restricted (< 768px). |

### 2.3. Logo Clearspace & Sizing Rules
- **Minimum Clearspace:** Maintain a minimum exclusion zone equal to 50% of the logo height around all edges.
- **Minimum Size (Full Wordmark):** Desktop: `120px` width; Mobile: `100px` width.
- **Minimum Size (Icon Only):** `24px × 24px`.
- **Prohibited Modifications:**
  - ❌ Do NOT stretch, condense, or distort the aspect ratio.
  - ❌ Do NOT apply drop shadows, blurs, or glow filters to the logo mark.
  - ❌ Do NOT alter the spacing between the icon and the "PayVibe" wordmark.
  - ❌ Do NOT replace the wallet icon with third-party or generic icon sets.

---

## 3. Monochrome Logo & Dynamic Recoloring Rules

PayVibe supports custom monochrome logo coloring via the `<PayVibeLogo variant="monochrome" color="#HEX" />` component.

### 3.1. Technical Implementation Rule
To safeguard the original geometry, custom coloring **must** be implemented via CSS mask clipping rather than inline path rewriting:

```tsx
<div
  role="img"
  aria-label="PayVibe Logo"
  style={{
    backgroundColor: customColor,
    maskImage: 'url("/branding/logo-monochrome.svg")',
    WebkitMaskImage: 'url("/branding/logo-monochrome.svg")',
    maskSize: 'contain',
    WebkitMaskSize: 'contain',
    maskRepeat: 'no-repeat',
    WebkitMaskRepeat: 'no-repeat',
  }}
/>
```

### 3.2. Governance & RBAC Protection
- **Ordinary Customers (`customer`):** Must **NOT** be permitted to alter or override the global PayVibe brand identity.
- **Tenancy / System Branding:** Only authenticated System Administrators with explicit branding privileges may configure workspace accent colors.

---

## 4. Brand Color Palettes & Tokens

PayVibe utilizes a unified, tokenized color palette across CSS custom properties and Tailwind CSS `@theme` variables.

### 4.1. Primary Brand Spectrum

| Color Token | CSS Variable | HEX Code | Purpose |
| :--- | :--- | :--- | :--- |
| **Brand Primary** | `--brand-primary` | `#635BFF` | Core brand identity, primary CTA buttons, active tabs |
| **Brand Primary Dark** | `--brand-primary-dark` | `#4F46E5` | Hover states, active pressed states |
| **Brand Primary Light**| `--brand-primary-light` | `#A5B4FC` | Soft focus rings, accent borders, subtle tags |
| **Dark Navy** | `--brand-dark-navy` | `#101828` | High-contrast headers, dark surface anchors |

### 4.2. Light Theme Palette

```css
:root {
  --bg-app: #F5F7FB;             /* Application canvas background */
  --surface: #FFFFFF;            /* Cards, modals, elevated surfaces */
  --surface-secondary: #F8FAFC;  /* Table headers, input fills, tab bars */
  --text-primary: #101828;       /* Primary headlines, high-contrast labels */
  --text-secondary: #475467;     /* Subheadings, body copy, descriptions */
  --text-muted: #667085;         /* Timestamps, helper text, placeholders */
  --border: #E4E7EC;             /* Card borders, table dividers */
  --primary: #635BFF;            /* Primary interactive elements */
  --primary-hover: #4F46E5;      /* Button hover states */
  --primary-soft: #EDEBFF;       /* Badges, active pill backgrounds */
}
```

### 4.3. Dark Theme Palette

```css
.dark, [data-theme="dark"] {
  --bg-app: #0B0F1A;             /* Midnight navy canvas background */
  --surface: #111827;            /* Deep surface cards & dropdowns */
  --surface-secondary: #1F2937;  /* Table rows hover, subtle containers */
  --text-primary: #F8FAFC;       /* Primary white text */
  --text-secondary: #CBD5E1;     /* High-legibility secondary text */
  --text-muted: #94A3B8;         /* Subdued annotations & muted data */
  --border: #334155;             /* Card edges, modal dividers */
  --primary: #8B83FF;            /* Adjusted luminous purple for dark mode */
  --primary-hover: #A5A0FF;      /* Luminous hover state */
  --primary-soft: #252044;       /* Deep purple badge background */
}
```

### 4.4. Semantic Status Colors

| Semantic State | Light Theme | Dark Theme | Purpose & Standard Components |
| :--- | :--- | :--- | :--- |
| **Success** | `#16B887` | `#34D399` | Approved transactions, active accounts, completed loans |
| **Warning** | `#F59E0B` | `#FBBF24` | Pending KYC, pending approvals, daily limit thresholds |
| **Error** | `#EF4444` | `#F87171` | Frozen accounts, rejected loans, 403 access denials |
| **Info** | `#3882F6` | `#60A5FA` | System notifications, informational banners, tooltips |

---

## 5. Typography System

PayVibe utilizes **Inter** across all UI touchpoints.

### 5.1. Font Hierarchy & Weight Distribution
- **Font Family:** `Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif`
- **Headings (H1, H2, H3):** Weight `700` (Bold) or `600` (SemiBold) with `-0.02em` tracking.
- **Section Headers (H4, H5):** Weight `600` (SemiBold).
- **Interactive Controls (Buttons, Tabs, Badges):** Weight `500` (Medium) or `600` (SemiBold).
- **Body & Data Grid Cells:** Weight `400` (Regular) for readability; numbers use tabular figures (`font-variant-numeric: tabular-nums`).
- **Code & Account Numbers:** Monospace numerals for exact alignment.

---

## 6. Brand Consistency & Quality Gates

To ensure strict brand integrity during future development phases:
1. **Zero Hardcoded Colors:** UI components must reference Tailwind theme classes (`bg-primary`, `text-text-primary`, `border-border`) or CSS custom properties.
2. **Accessible Contrast Ratios:** All text-to-background combinations must meet or exceed WCAG 2.1 AA standards (minimum `4.5:1` for regular text, `3:1` for large text).
3. **Deterministic Elevation:** Shadows and borders must adhere to the design system scale.
