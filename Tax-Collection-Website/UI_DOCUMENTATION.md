# Generalized Web UI Architecture & Design System

A clean, framework-agnostic design specification for modern executive web applications, dashboards, and admin portals. Use this document as a single source of truth for **spacing, padding, margins, typography, colors, KPI cards, responsive layouts, and reusable component patterns** across any project.

> **How to Reuse in Any Project:**
> Copy this file into your project and prompt:
> *"Build the UI following `UI_DOCUMENTATION.md` as the exact design system—matching its spacing, padding, margins, typography, color roles, KPI cards, responsive rules, and component patterns. Adapt only the brand palette, domain copy, and data fields."*

---

## 1. Core Principles & Recommended Stack

- **Light, High-Contrast Executive UI**: Crisp white cards on a soft neutral canvas with subtle `1px` borders and restrained shadows.
- **Mobile-First Responsive**: Every screen adapts smoothly from `375px` mobile to `1440px+` widescreen without horizontal overflow.
- **Numeric Precision**: Always apply `tabular-nums` (and monospace font) to currency, IDs, percentages, dates, and counters so columns align cleanly.
- **Consistent Density**: Use predictable padding and gap tiers so pages feel spacious yet information-dense.

| Layer | Recommended Standard |
|---|---|
| **Framework** | React / Next.js (App Router) or any component-based SPA |
| **Styling** | Tailwind CSS (v3 or v4) with CSS custom properties |
| **Typography** | **Sans**: `IBM Plex Sans` (`400, 500, 600, 700`) • **Mono**: `IBM Plex Mono` (`400–700`) |
| **Icons** | Crisp outline vector icons (e.g., `lucide-react`); avoid emojis as structural icons |
| **Motion** | Lightweight springs/transitions (`framer-motion` or CSS) honoring `prefers-reduced-motion` |

---

## 2. Color System & Semantic Tokens

Swap only the **Brand** tokens (`primary`, `primary-hover`, `accent`, `secondary`) to re-theme for any product. Keep the **Neutral Surface** and **Semantic Status** roles consistent for `>= 4.5:1` readability.

| Role | CSS Variable | Default Hex | Tailwind Example | Usage |
|---|---|---|---|---|
| **Primary** | `--color-primary` | `#047857` | `emerald-700` | Primary CTAs, brand mark, active states |
| **Primary Hover** | `--color-primary-hover` | `#065f46` | `emerald-800` | Primary button hover |
| **Accent / Live** | `--color-accent` | `#059669` | `emerald-600` | Focus rings, live dots, progress fills |
| **Secondary / Info** | `--color-secondary` | `#1d4ed8` | `blue-700` | Informational badges, links, secondary series |
| **Canvas (Page Bg)** | `--background` | `#f8fafc` | `bg-slate-50` | Main viewport background |
| **Surface (Card)** | `--color-card` | `#ffffff` | `bg-white` | Cards, sidebar, header, modals, inputs |
| **Muted Surface** | `--color-muted` | `#f1f5f9` | `bg-slate-100` | Table headers, inner stat chips, tracks |
| **Border (Hairline)** | `--color-border` | `#e2e8f0` | `border-slate-200` | Dividers, card outlines, input borders |
| **Text Primary** | `--foreground` | `#0f172a` | `text-slate-900` | Headings, KPI figures, key labels |
| **Text Secondary** | `--color-muted-foreground` | `#475569` | `text-slate-600` | Subtitles, table metadata, helper text |
| **Text Subtle** | — | `#64748b` | `text-slate-500` | Section kickers, placeholders, timestamps |
| **Success** | — | `#047857` / `#ecfdf5` | `emerald-800` / `bg-emerald-50` | Paid, active, completed states |
| **Pending / Info** | — | `#0369a1` / `#f0f9ff` | `sky-900` / `bg-sky-50` | Scheduled, in-progress, pending states |
| **Warning / Overdue** | `--color-warning` | `#d97706` / `#fffbeb` | `amber-900` / `bg-amber-50` | Attention required, overdue, alerts |
| **Destructive** | `--color-destructive` | `#dc2626` / `#fff1f2` | `red-600` / `bg-rose-50` | Delete actions, errors, sign-out, live tag |

---

## 3. Typography Scale

| Element | Font | Size (Mobile → Desktop) | Weight | Tracking / Leading | Example Classes |
|---|---|---|---|---|---|
| **Hero Title** | Sans | `24px → 36px` | `700` | `tracking-tight leading-tight` | `text-2xl sm:text-4xl font-bold tracking-tight` |
| **Page Header (`h1`)** | Sans | `15px → 18px` | `700` | `tracking-tight` | `text-[15px] sm:text-lg font-bold tracking-tight` |
| **Section Title (`h2`)** | Sans | `16px` | `700` | `tracking-tight` | `text-base font-bold tracking-tight` |
| **Card Title (`h3`)** | Sans | `14px` | `700` | `leading-snug` | `text-sm font-bold text-slate-950` |
| **KPI Hero Value** | Mono | `20px → 30px` | `700` | `tabular-nums leading-none` | `font-mono text-xl sm:text-2xl lg:text-3xl font-bold tabular-nums` |
| **Stat Card Value** | Mono | `14px → 16px` | `700` | `tabular-nums` | `font-mono text-sm sm:text-base font-bold tabular-nums` |
| **Body Text** | Sans | `14px` | `400–500` | `leading-relaxed` | `text-sm text-slate-700` |
| **UI Control / Nav** | Sans | `13px` | `600` | `whitespace-nowrap` | `text-[13px] font-semibold` |
| **Button / Table / Meta** | Sans | `12px` | `500–600` | `leading-normal` | `text-xs font-semibold` |
| **Label / Kicker** | Sans | `10px → 11px` | `700` | `uppercase tracking-wider` | `text-[11px] font-bold uppercase tracking-wider` |
| **Badge / Pill / Chip** | Sans / Mono | `10px → 11px` | `600–700` | `leading-none` | `text-[10px] font-bold` |

### Text Wrapping & Overflow Rules
- Always wrap flex children containing text in `min-w-0` so `truncate` works properly.
- Use `truncate` for single-line titles, emails, and IDs.
- Use `break-words leading-snug` for multi-value metadata (e.g., comma-separated tags/assignments) so text never overflows card borders.

---

## 4. Spacing, Padding & Margin System

All spacing follows a **4px base unit** (Tailwind's default `0.25rem` scale).

### 4.1 Quick Spacing Reference

| Token | Value | Primary Use |
|---|---|---|
| `1` | `4px` | Tiny icon-text adjustments, inline gaps |
| `1.5` | `6px` | Compact pill/button internal gaps, pagination controls |
| `2` | `8px` | Header button groups, compact label-to-value spacing |
| `2.5` | `10px` | Inner toolbar gaps, 2×2 sub-card grids, nav icon-to-label |
| `3` | `12px` | Mobile card grid gaps, mobile card spacing, form row gaps |
| `3.5` | `14px` | Compact card padding (mobile KPI), header vertical padding |
| `4` | `16px` | Desktop grid gaps, standard mobile/tablet padding, table cell `px` |
| `5` | `20px` | Standard desktop card padding, section-to-section vertical stack |
| `6` | `24px` | Auth card padding, desktop page vertical padding, modal padding |
| `8` | `32px` | Desktop horizontal container gutter (`lg:px-8`) |

### 4.2 Standard Layout Padding & Margin Table

| Surface / Region | Mobile (`< 640px`) | Tablet (`640–1023px`) | Desktop (`1024px+`) | Tailwind Classes |
|---|---|---|---|---|
| **Main Container (Expanded Sidebar)** | `px-4 py-4` | `px-6 py-6` | `px-8 py-6` (`max-w-7xl mx-auto`) | `mx-auto max-w-7xl px-4 py-4 sm:px-6 sm:py-6 lg:px-8` |
| **Main Container (Collapsed Sidebar)** | `px-4 py-4` | `px-3.5 py-6` | `px-4 py-6` (full width) | `w-full px-4 py-4 sm:px-3.5 sm:py-6 lg:px-4` |
| **Sticky Top Header** | `px-4 py-3.5` | `px-6 py-3.5` | `px-8 py-3.5` | `sticky top-0 z-30 border-b px-4 py-3.5 sm:px-6 lg:px-8` |
| **Sidebar (Expanded)** | Drawer `w-72` | Drawer `w-72` | `w-[268px] px-4 py-5` | `w-[268px] px-4 py-5` |
| **Sidebar (Collapsed)** | Hidden | Hidden | `w-[76px] px-2.5 py-5` | `w-[76px] px-2.5 py-5` |
| **Vertical Section Stack** | `space-y-4` | `space-y-5` | `space-y-5` | `space-y-4 sm:space-y-5` |
| **Standard Card Padding** | `p-4` | `p-5` | `p-5` | `p-4 sm:p-5` |
| **KPI Card Padding** | `p-3.5` | `p-5` | `p-5` | `p-3.5 sm:p-5` |
| **Inner Sub-Card Padding** | `p-3` | `p-3` | `p-3` | `p-3` |
| **Toolbar / Filter Bar** | `p-3.5` | `p-3.5` | `p-3.5` | `p-3.5` |
| **Table Header Cell (`th`)** | — | `px-4 py-3` | `px-4 py-3` | `px-4 py-3` |
| **Table Body Cell (`td`)** | — | `px-4 py-3.5` | `px-4 py-3.5` | `px-4 py-3.5` |
| **Auth / Login Card** | `p-5` | `p-6` | `p-6` | `p-5 sm:p-6` |
| **Modal Container Outer Pad** | `p-4` | `p-6` | `p-6` | `fixed inset-0 p-4 sm:p-6` |
| **Modal Body Padding** | `p-4` | `p-6` | `p-6` | `p-4 sm:p-6` |
| **Pagination Bar** | `px-4 py-3` | `px-4 py-3` | `px-4 py-3` | `px-4 py-3` |
| **Toast Notification** | `px-4 py-3` | `px-4 py-3` | `px-4 py-3` | `bottom-5 px-4 py-3` |

### 4.3 Margins Rule
- **Prefer `gap-*` and `space-y-*` over ad-hoc margins** on sibling cards, form fields, and buttons.
- Reserve `mt-*` for tight **vertical hierarchy inside a single card** (e.g., `mt-0.5` label→hint, `mt-1` label→value, `mt-3.5` title→progress bar, `mt-4` header→body grid).
- Use `pt-4 border-t` for separated card footers and sidebar bottom sections.

---

## 5. Border Radius, Borders, Elevation & Glass

| Element | Border Radius | Border | Shadow |
|---|---|---|---|
| **Large Cards, Tables, Modals, Auth Card** | `rounded-2xl` (`16px`) | `border border-slate-200` | `shadow-xs` (`shadow-xl` / `shadow-2xl` on modals & drawers) |
| **Buttons, Inputs, Nav Items, Inner Stat Boxes** | `rounded-xl` (`12px`) | `border border-slate-200` | `shadow-2xs` (optional) |
| **Compact Controls, Icon Buttons, Paginator Btns** | `rounded-lg` (`8px`) | `border border-slate-200` | None |
| **Pills, Status Badges, Avatars, Toggle Edges** | `rounded-full` (`9999px`) | `border` matching status | `shadow-sm` on floating toggles |

### Translucent / Glass Surfaces
Use sparingly for sticky chrome and overlays so content stays readable:
- **Sticky Header / Sidebar**: `bg-white/95 backdrop-blur-md border-slate-200`
- **Modal / Drawer Backdrop**: `bg-slate-900/45 backdrop-blur-xs` (or `bg-slate-900/50`)

---

## 6. Responsive Breakpoints & Grid Rules

| Breakpoint | Width | Layout Behavior |
|---|---|---|
| **Mobile (default)** | `375px–639px` | Single-column stacks; KPI strip is **2 columns**; sidebar is slide-over drawer; tables switch to card list; dropdowns merge/expand full width. |
| **`sm:`** | `>= 640px` | Header actions sit inline; floating chat/drawer detaches from fullscreen; filters split into independent inline dropdowns. |
| **`md:`** | `>= 768px` | Tables appear (`hidden md:block`, cards `md:hidden`); 2-column card grids activate (`md:grid-cols-2`). |
| **`lg:`** | `>= 1024px` | Desktop sticky sidebar appears (`hidden lg:flex`); 12-column analytics splits activate (`lg:grid-cols-12`). |
| **`xl:`** | `>= 1280px` | KPI strip expands to **4 columns** (`xl:grid-cols-4`). |
| **`max-w-7xl`** | `1280px` max | Caps main content width when sidebar is expanded; lifts to full fluid width when sidebar is collapsed. |

---

## 7. Standard Page Shells

### 7.1 Authentication / Portal Landing
- Split-screen desktop layout (`lg:grid-cols-12`):
  - **Left (`lg:col-span-7`)**: Brand headline, concise 1–2 line description, optional subtle visual backdrop.
  - **Right (`lg:col-span-5`)**: Single centered card (`rounded-2xl border border-slate-200 bg-white p-6 shadow-xs`) containing email, password (with show/hide toggle), inline error alert, primary submit button, and optional demo account quick-fill controls.

### 7.2 Dashboard Application Shell
- **Desktop Sidebar (`lg:flex`)**:
  - Sticky `h-screen shrink-0 border-r border-slate-200 bg-white py-5`.
  - Expanded: `w-[268px] px-4`. Collapsed: `w-[76px] px-2.5`.
  - Floating circular collapse chevron pinned on the right edge (`absolute -right-3.5 top-7 h-7 w-7 rounded-full`).
  - **Hover-to-Expand In-Flow**: Hovering a collapsed sidebar temporarily expands it to `268px` so the main area shifts cleanly beside it with **zero overlay clipping**.
  - **Nav Item**: `h-10 rounded-xl px-3 text-[13px] font-semibold` with active pill (`bg-emerald-50 text-emerald-800 ring-1 ring-emerald-200`).
  - **Profile Footer Card**: Avatar + Name + Role/ID + optional multi-line scope tag (`break-words`), plus full-width Sign Out button (`border-rose-200 bg-rose-50 text-rose-800`).
- **Mobile & Tablet Drawer (`< lg`)**:
  - Slide-over `w-72` drawer with backdrop overlay, brand header + close `X` button, same nav items, and profile/sign-out footer.
- **Sticky Top Header**:
  - Mobile: Drawer menu button + Title + icon-only utility actions on row 1; full-width secondary control (e.g., language selector) on row 2; balanced `grid-cols-2` primary CTAs on row 3.
  - Tablet/Desktop (`md+`): Single row with Title (+ optional scope badge) on the left and right-aligned utility + primary actions.

### 7.3 Subpages (Profile, Admin Management, Settings, 404)
- **Profile / Settings**: Hero identity card + 2-column info grid (`md:grid-cols-2 gap-4`).
- **Admin CRUD Page**: 3-card summary strip (`grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4`) + search bar + responsive cards/table + Create, Edit, and Confirm Delete modals.
- **404 Page**: Centered `max-w-md` card with icon, `HTTP 404` mono badge, short message, and primary return link.

---

## 8. Reusable Component Blueprints

### 8.1 KPI Cards (4-Card Clickable Strip)
Use at the top of the **Overview / Analytics** view (hide on dense CRUD tables to reduce clutter).

- **Grid**: `grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4`
- **Anatomy**:
  1. Uppercase label (`text-[11px] font-bold uppercase tracking-wider text-slate-600`) + optional small right icon (`h-4 w-4`).
  2. Primary metric (`mt-1.5 font-mono text-xl sm:text-2xl font-bold text-slate-950 tabular-nums`).
  3. Compact subtitle (`mt-1 text-[11px] sm:text-xs text-slate-600`). Always use proper singular/plural wording (e.g., `1 unpaid item` vs `2 unpaid items`, never `item(s)`).
- **Interactive Hover**: Make each card a `<button>` that drills down into the matching filtered list or tab.

```html
<!-- Grid Container -->
<div class="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
  <!-- Standard KPI Card -->
  <button
    type="button"
    class="rounded-2xl border border-slate-200 bg-white p-3.5 text-left shadow-xs transition hover:border-emerald-300 hover:bg-emerald-50/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 sm:p-5"
  >
    <p class="text-[11px] font-bold uppercase tracking-wider text-slate-600">
      Total Revenue
    </p>
    <p class="mt-1.5 font-mono text-xl font-bold text-slate-950 tabular-nums sm:text-2xl">
      $124,800
    </p>
    <p class="mt-1 text-[11px] text-slate-600 sm:text-xs">
      42 settled invoices
    </p>
  </button>

  <!-- Highlighted / Accent KPI Card (optional 1 per strip) -->
  <button
    type="button"
    class="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-3.5 text-left shadow-xs transition hover:border-emerald-400 hover:bg-emerald-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 sm:p-5"
  >
    <p class="text-[11px] font-bold uppercase tracking-wider text-emerald-900">
      Online Payments
    </p>
    <p class="mt-1.5 font-mono text-xl font-bold text-emerald-950 tabular-nums sm:text-2xl">
      $86,400
    </p>
    <p class="mt-1 text-[11px] text-emerald-800 sm:text-xs">
      Live auto-sync enabled
    </p>
  </button>
</div>
```

**Recommended Hover Tint Mapping**:
- Revenue / Positive → `hover:border-emerald-300 hover:bg-emerald-50/30`
- Pending / Warning → `hover:border-amber-300 hover:bg-amber-50/30`
- Informational / Total → `hover:border-blue-300 hover:bg-blue-50/30`

---

### 8.2 Buttons & Duplicate-Submit Protection
Always include `focus-visible:ring-2 focus-visible:ring-emerald-600` and `disabled:cursor-not-allowed disabled:opacity-50`. During async mutations, guard against double clicks and show an inline spinner (`Loader2 animate-spin h-3.5 w-3.5`).

| Variant | Standard Classes |
|---|---|
| **Primary** | `inline-flex h-9 items-center justify-center gap-2 rounded-xl bg-emerald-700 px-3.5 text-xs font-semibold text-white shadow-xs transition hover:bg-emerald-800` |
| **Secondary / Outline** | `inline-flex h-9 items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 text-xs font-semibold text-slate-900 shadow-2xs transition hover:bg-slate-50` |
| **Destructive Soft** | `inline-flex h-9 items-center justify-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 text-xs font-semibold text-rose-800 transition hover:bg-rose-100` |
| **Icon-Only** | `inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-slate-700 transition hover:bg-slate-100` |

---

### 8.3 Search Toolbar & Custom Dropdowns
- **Container**: `flex flex-wrap items-center gap-2.5 rounded-2xl border border-slate-200 bg-white p-3.5 shadow-xs sm:flex-nowrap`
- **Search Input**: `flex-1 min-w-0` (**never** cap with `max-w-xs` so it fills available width), `h-9 rounded-xl border border-slate-200 bg-slate-50 pl-9 pr-3 text-xs`.
- **Filter Dropdown Strategy**:
  - **Mobile (`< sm`)**: Merge multiple filters into a single full-width grouped dropdown (`w-full`).
  - **Tablet/Desktop (`sm+`)**: Split into independent inline dropdowns (`sm:w-40 lg:w-44` + `sm:w-32 lg:w-36`).
  - Prefer custom React button + `role="listbox"` popovers with outside-click and `Escape` close handlers so menus never clip on narrow viewports.
- **View Toggle (List / Grid)**: Compact `shrink-0` segmented control inside a `rounded-xl bg-slate-100 p-0.5` pill.

---

### 8.4 Data Tables, Responsive Cards & Pagination
- **List Mode**:
  - Mobile (`md:hidden`): Stacked cards (`space-y-3`) with `rounded-2xl border border-slate-200 bg-white p-4 shadow-xs`.
  - Desktop (`hidden md:block`): `overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-xs`. Header row `bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-600`, cells `px-4 py-3`; body rows `divide-y divide-slate-100 text-xs`, cells `px-4 py-3.5`.
- **Grid Mode**: `grid gap-4 md:grid-cols-2`.
- **Date Lifecycle Pattern**: Group related dates cleanly inside one column/strip: primary `Due Date` with urgency badge (`Overdue by X days`, `Due today`, `Due in X days`, `Settled`), plus muted `Settled On`, `Issued`, and `Updated` timestamps.
- **Pagination Bar**: Return `null` when `total === 0`.
  - Container: `flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 text-xs text-slate-600 shadow-xs`
  - Left: `Showing X–Y of Z records`
  - Right: `Prev` • `Page X / Y` (mono, inline spinner when loading) • `Next` (`gap-1.5`).

---

### 8.5 Analytics & Drill-Down Grid
Organize rich dashboards into 3 predictable rows (`space-y-5`):
1. **Row 1 (`grid gap-4 lg:grid-cols-12`)**:
   - **Left (`lg:col-span-5`)**: Overall rate `%` (`text-3xl font-mono font-bold`) + horizontal progress bar (`h-2.5 rounded-full bg-slate-200`) + **2×2 clickable sub-ledger cards** (`grid grid-cols-2 gap-2.5`) + channel split rows.
   - **Right (`lg:col-span-7`)**: Category breakdown progress bars with `%` pills and click-to-filter drill-downs.
2. **Row 2 (`grid gap-4 lg:grid-cols-2`)**: Two interactive donut/pie chart cards (`180×180` SVG, center KPI value, keyboard-focusable legend).
3. **Row 3 (`grid gap-4 lg:grid-cols-12`)**: Summary table (`lg:col-span-6`) + Priority action / follow-up list (`lg:col-span-6`).

---

### 8.6 Status Badges & Pills
```html
<!-- Success / Paid -->
<span class="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[10px] font-bold text-emerald-800">
  Paid
</span>

<!-- Pending / Info -->
<span class="inline-flex items-center gap-1 rounded-full border border-sky-200 bg-sky-50 px-2.5 py-0.5 text-[10px] font-bold text-sky-800">
  Pending
</span>

<!-- Warning / Overdue -->
<span class="inline-flex items-center gap-1 rounded-full border border-amber-300 bg-amber-50 px-2.5 py-0.5 text-[10px] font-bold text-amber-900">
  Overdue
</span>

<!-- Live Indicator -->
<span class="inline-flex items-center gap-1 rounded-full bg-red-600 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-white">
  <span class="h-1.5 w-1.5 rounded-full bg-white animate-pulse"></span>
  Live
</span>
```

---

### 8.7 Modals, Drawers & Floating Widgets
- **Standard Modal**: `fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs sm:p-6`. Inner dialog: `w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl sm:p-6` with `role="dialog" aria-modal="true"`.
- **Printable / Priority Modal**: Place above standard modals (`z-[60]`).
- **Floating Draggable / Minimisable Drawer** (for chat, support, or live simulator):
  - Mobile (`< 640px`): Full-screen `inset-0 h-[100dvh] w-full` (drag disabled).
  - Tablet/Desktop (`>= 640px`): Floating `sm:h-[580px] sm:w-[400px]` window, header-initiated drag, and `Minimise` / `Restore` toggle (`sm:w-[340px]` when minimized).
- **Toast Notification**: Pinned bottom-center so it stays visible at any scroll depth:
  - `fixed bottom-5 left-1/2 z-50 flex w-[calc(100vw-2rem)] max-w-lg -translate-x-1/2 items-center justify-between gap-3 rounded-2xl border px-4 py-3 text-xs shadow-xl backdrop-blur-md`

---

### 8.8 Skeleton Loaders
Match the real layout geometry (KPI grid, card rows, table columns) instead of showing a blank screen or centered spinner alone. Use a smooth horizontal shimmer gradient (`.skeleton-shimmer` in Section 10).

---

## 9. Accessibility & Quality Checklist

Before shipping any screen, verify:
- [ ] **Contrast**: `>= 4.5:1` for all body text, badges, and muted labels.
- [ ] **Focus**: Every interactive control has a visible `focus-visible:ring-2 focus-visible:ring-emerald-600` ring.
- [ ] **Numeric Alignment**: All currencies, percentages, dates, and IDs use `tabular-nums`.
- [ ] **No Overflow**: Test cleanly at `375px`, `768px`, `1024px`, and `1440px`.
- [ ] **Async Safety**: Buttons disable during submit, show spinners, and guard against duplicate requests.
- [ ] **Reduced Motion**: Animations respect `prefers-reduced-motion: reduce`.
- [ ] **Grammar**: Dynamic counts handle singular/plural cleanly (`1 record` vs `2 records`).

---

## 10. Copy-Paste Global CSS Starter (`globals.css`)

```css
@import "tailwindcss";

:root {
  --color-primary: #047857;
  --color-primary-hover: #065f46;
  --color-secondary: #1d4ed8;
  --color-accent: #059669;
  --background: #f8fafc;
  --foreground: #0f172a;
  --color-card: #ffffff;
  --color-muted: #f1f5f9;
  --color-muted-foreground: #475569;
  --color-border: #e2e8f0;
  --color-warning: #d97706;
  --color-destructive: #dc2626;
}

@theme inline {
  --font-sans: "IBM Plex Sans", ui-sans-serif, system-ui, sans-serif;
  --font-mono: "IBM Plex Mono", ui-monospace, SFMono-Regular, monospace;
}

html,
body,
.overflow-y-auto,
.overflow-x-auto,
.overflow-auto {
  scroll-behavior: smooth;
  -webkit-overflow-scrolling: touch;
}

body {
  background: var(--background);
  color: var(--foreground);
  font-family: var(--font-sans);
}

button:not(:disabled),
[role="button"]:not([aria-disabled="true"]),
a[href] {
  cursor: pointer;
}

.tabular-nums {
  font-variant-numeric: tabular-nums;
}

/* Shimmer Skeleton Loader */
@keyframes skeleton-shimmer {
  0% { background-position: 200% 0; }
  100% { background-position: -200% 0; }
}

.skeleton-shimmer {
  background: linear-gradient(90deg, #e2e8f0 0%, #f1f5f9 45%, #f8fafc 50%, #f1f5f9 55%, #e2e8f0 100%);
  background-size: 200% 100%;
  animation: skeleton-shimmer 1.6s ease-in-out infinite;
}

/* Accessible Reduced Motion */
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after {
    animation-duration: 0.01ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: 0.01ms !important;
    scroll-behavior: auto !important;
  }
}

/* Subtle Light Scrollbar */
::-webkit-scrollbar { width: 6px; height: 6px; }
::-webkit-scrollbar-track { background: #f1f5f9; }
::-webkit-scrollbar-thumb { background: #cbd5e1; border-radius: 9999px; }
::-webkit-scrollbar-thumb:hover { background: #94a3b8; }

/* A4 Portrait Print Isolation (add id="printable-area" to receipt/report card) */
@page { size: A4 portrait; margin: 12mm; }
@media print {
  html, body { background: #ffffff !important; height: auto !important; overflow: visible !important; }
  body * { visibility: hidden !important; }
  #printable-area, #printable-area * { visibility: visible !important; }
  #printable-area {
    position: fixed !important; left: 0 !important; top: 0 !important;
    width: 100% !important; max-width: 100% !important; margin: 0 !important; padding: 16px !important;
    border: 1px solid #cbd5e1 !important; box-shadow: none !important; background: #ffffff !important;
    page-break-inside: avoid !important; break-inside: avoid !important;
  }
  .no-print { display: none !important; }
}
```
