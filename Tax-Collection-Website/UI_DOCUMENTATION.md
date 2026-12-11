# Standard Web UI Architecture & Design System Specification

> **How to Use This Document in Future Website Projects (Prompt-Ready Blueprint):**
> When starting any new web application, attach or paste this `UI_DOCUMENTATION.md` file into your prompt and instruct:
> *"Implement the UI of this project using `UI_DOCUMENTATION.md` as the exact design system, layout shell, responsive rules, skeleton loaders, and component patterns—adapting only the brand name, domain copy, and data fields."*
>
> **Auto-Sync Rule (Current Project):** Whenever any UI component, page, modal, layout, style, or design token is modified in this project, **update this document** and append an entry to **Section 8 (UI Change Log)**.
> **Current Project Design System Source:** [`design-system/civictax/MASTER.md`](./design-system/civictax/MASTER.md)

---

## 1. Tech Stack & Core Setup (Copy-Paste Standard)

| Layer | Package / Tool | Implementation Standard |
|---|---|---|
| **Framework** | Next.js 15 (App Router) | App Router under `src/app/` (`layout.tsx`, `page.tsx`, `not-found.tsx`, `dashboard/`) |
| **Styling** | Tailwind CSS v4 (`@import "tailwindcss"`) | Theme variables & utilities in `src/app/globals.css` (`@theme inline`) |
| **Typography** | `next/font/google` (`IBM_Plex_Sans` + `IBM_Plex_Mono`) | Sans (`400, 500, 600, 700`) for UI + Mono (`400–700`) for IDs, currency, dates, and counters |
| **Icons** | `lucide-react` | Crisp vector SVG icons everywhere; **never use emojis as structural UI icons** |
| **Motion** | `framer-motion` | Micro-interactions, shared `layoutId` active bars, spring modals, draggable drawer; wrapped globally in `<MotionConfig reducedMotion="user">` |
| **Server State** | `@tanstack/react-query` | Configured in `src/components/QueryProvider.tsx` (`staleTime: 2500`, `retry: 1`, `refetchOnWindowFocus: true`) |
| **Optional 3D / WebGL** | `three` | Self-contained `useEffect` canvases with `ResizeObserver` & `renderer.dispose()` cleanup |

### Root Layout Contract (`src/app/layout.tsx`)
- Load Sans (`--font-ibm-plex-sans`) and Mono (`--font-ibm-plex-mono`) on `<html>`.
- Body classes: `min-h-screen bg-slate-50 font-sans text-slate-900 antialiased selection:bg-emerald-600/15 selection:text-emerald-950`.
- Wrap `{children}` in `<QueryProvider>`.

---

## 2. Exact Design Tokens & Global CSS (`src/app/globals.css`)

### 2.1 Semantic Color Palette (Light Executive Theme)

Swap only `--color-primary`, `--color-primary-hover`, `--color-secondary`, and `--color-accent` if re-theming for another brand; keep neutral slate surfaces for high-contrast (`>= 4.5:1`) executive readability.

| Role | CSS Variable | Default Hex | Tailwind Equivalent / Usage |
|---|---|---|---|
| **Primary** | `--color-primary` | `#047857` | Primary CTAs, brand badge, active nav (`emerald-700`) |
| **Primary Hover** | `--color-primary-hover` | `#065f46` | Hover state on primary buttons (`emerald-800`) |
| **Secondary** | `--color-secondary` | `#1d4ed8` | Informational badges, links (`blue-700`) |
| **Accent / Live** | `--color-accent` | `#059669` | Focus rings, live indicators (`emerald-600`) |
| **Canvas** | `--background` | `#f8fafc` | Page background (`bg-slate-50`) |
| **Foreground Ink** | `--foreground` | `#0f172a` | Primary headings & text (`text-slate-900`) |
| **Card Surface** | `--color-card` | `#ffffff` | Cards, sidebar, modals (`bg-white`) |
| **Muted Surface** | `--color-muted` | `#f1f5f9` | Table headers, inner stat boxes (`bg-slate-100`) |
| **Muted Ink** | `--color-muted-foreground` | `#475569` | Labels, metadata (`text-slate-600`) |
| **Hairline Border** | `--color-border` | `#e2e8f0` | `1px` dividers (`border-slate-200`) |
| **Warning** | `--color-warning` | `#d97706` | Overdue / attention pills (`amber-600`) |
| **Destructive** | `--color-destructive` | `#dc2626` | Errors, delete buttons, `LIVE` badge (`red-600`) |

### 2.2 Global CSS Rules to Include Verbatim (`src/app/globals.css`)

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
  --font-sans: var(--font-ibm-plex-sans), "IBM Plex Sans", ui-sans-serif, system-ui, sans-serif;
  --font-mono: var(--font-ibm-plex-mono), "IBM Plex Mono", ui-monospace, SFMono-Regular, monospace;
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

/* Smooth Shimmer Skeleton Loader */
@keyframes skeleton-shimmer {
  0% { background-position: 200% 0; }
  100% { background-position: -200% 0; }
}

.skeleton-shimmer {
  background: linear-gradient(90deg, #e2e8f0 0%, #f1f5f9 45%, #f8fafc 50%, #f1f5f9 55%, #e2e8f0 100%);
  background-size: 200% 100%;
  animation: skeleton-shimmer 1.6s ease-in-out infinite;
}

@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after {
    animation-duration: 0.01ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: 0.01ms !important;
    scroll-behavior: auto !important;
  }
}

::-webkit-scrollbar { width: 6px; height: 6px; }
::-webkit-scrollbar-track { background: #f1f5f9; }
::-webkit-scrollbar-thumb { background: #cbd5e1; border-radius: 9999px; }
::-webkit-scrollbar-thumb:hover { background: #94a3b8; }

/* A4 Portrait Print Isolation */
@page { size: A4 portrait; margin: 12mm; }
@media print {
  html, body { background: #ffffff !important; height: auto !important; overflow: visible !important; }
  body * { visibility: hidden !important; }
  #printable-invoice-card, #printable-invoice-card * { visibility: visible !important; }
  #printable-invoice-card {
    position: fixed !important; left: 0 !important; top: 0 !important;
    width: 100% !important; max-width: 100% !important; margin: 0 !important; padding: 16px !important;
    border: 1px solid #cbd5e1 !important; box-shadow: none !important; background: #ffffff !important;
    page-break-inside: avoid !important; break-inside: avoid !important;
  }
  .no-print { display: none !important; }
}
```

### 2.3 Liquid Glass & Responsive Breakpoint Standards
- **Liquid Glass Panels**: Combine translucent surfaces (`bg-white/95 backdrop-blur-md`) with hairline `border-slate-200` on sticky headers, sidebars, dropdown popovers, and modal overlays (`bg-slate-900/50 backdrop-blur-xs`).
- **Breakpoints**: Every screen must work cleanly at `375px` (mobile), `768px` (`md:` tablet), `1024px` (`lg:` laptop), and `1440px` (`max-w-7xl` desktop).

---

## 3. Standard Page Shells & Layouts

### 3.1 Split-Screen Authentication / Portal Landing (`src/app/page.tsx`)
- **Top Institutional Header**: Brand mark (`h-10 w-10 rounded-xl bg-emerald-700 text-white font-bold`) + Portal title + concise status pills.
- **Left Column (`lg:col-span-7`)**: Headline and concise platform overview.
- **Right Column (`lg:col-span-5`)**: Clean authentication card (`rounded-2xl border border-slate-200 bg-white p-6 shadow-xs`) with email, password (`Eye`/`EyeOff` toggle), inline error alert banner, submit button, and optional demo account quick-fill buttons.

### 3.2 Collapsible + Hover-to-Expand Dashboard Shell (`src/app/dashboard/page.tsx` & `src/components/DashboardSidebarShell.tsx`)
- **Desktop Sidebar (`lg:flex`)**:
  - Sticky in-flow (`sticky top-0 z-40 h-screen shrink-0 flex-col justify-between border-r border-slate-200 bg-white py-5 transition-all duration-200 ease-out`).
  - **Widths**: `w-[268px] px-4` when expanded; `w-[76px] px-2.5` when collapsed.
  - **Chevron Toggle**: Edge button (`absolute -right-3.5 top-7 z-40 h-7 w-7 rounded-full border border-slate-200 bg-white`) synced to `isSidebarExpanded = !sidebarCollapsed || sidebarHovered`.
  - **Hover-to-Expand In-Flow**: Hovering a collapsed sidebar expands it in-flow (`268px`) so main content shifts cleanly beside it with **zero overlap**.
  - **Nav Items**: `h-10 rounded-xl px-3 text-[13px] font-semibold` with emerald active pill (`bg-emerald-50 text-emerald-800 ring-1 ring-emerald-200`) and hover micro-interactions (`hover:bg-emerald-50/60`, icon `group-hover:scale-110`, label `group-hover:translate-x-0.5`).
  - **Profile Footer Card**: Clickable `<Link href="/dashboard/profile">` with `min-w-0 flex-1` and `break-words leading-snug` on multi-value fields (like multiple wards) so text **never overflows** the card border on any viewport; plus a full-width `Sign Out` button (`border-rose-200 bg-rose-50 text-rose-800`).
- **Mobile & Tablet Drawer (`< lg`)**: `AnimatePresence` spring-animated slide-over (`w-72`) with `bg-slate-900/45 backdrop-blur-xs` overlay.
- **Adaptive Main Workspace & Padding**:
  - When `isSidebarExpanded`: `mx-auto max-w-7xl px-4 sm:px-6 lg:px-8` across `/dashboard` and all `DashboardSidebarShell` subpages.
  - When `!isSidebarExpanded` (sidebar collapsed on tablet/laptop): removes `max-w-7xl` and tightens padding (`px-4 sm:px-3.5 lg:px-4`) so tables and cards expand cleanly across the full viewport.
- **Sticky Top Bar (`<header>`)**:
  - **Mobile (`< md`)**: Row 1 = Drawer `Menu` button (`lg:hidden`) + Title + icon-only `Refresh` & `Logout` buttons; Row 2 = Language Dropdown (`w-full`); Row 3 = Balanced `grid-cols-2` primary actions (`Simulator` + `Add`).
  - **Tablet & Desktop (`md+`)**: Single-row layout with Title (+ optional `Ward:` scope pill with `truncate`) on the left, **Language Dropdown** (`md:ml-auto`) in the middle, and right-aligned action bar (`Simulator`, `Add`, `Refresh`, `md`-only `Logout`).
- **Shared Shell Across Subpages**: `/dashboard/profile` and `/dashboard/collectors` wrap their content in `DashboardSidebarShell` (no redundant "Back to Dashboard" button; sidebar Command Modules link to `/dashboard?tab=<id>`).

### 3.3 4-Card Clickable KPI Strip (Overview/Analytics Tab Only)
- Layout: `grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4`.
- Scoped strictly to `activeTab === "analytics"` so data tables stay uncluttered.
- Every KPI card is a `<button>` that drills down to its related tab/filter or opens the simulator.
- Always use proper singular/plural labels (`1 unpaid bill` vs `2 unpaid bills`, never `bill(s)`).

### 3.4 Profile (`/dashboard/profile`), Admin Management (`/dashboard/collectors`), & `404` (`/not-found.tsx`)
- **Profile Page**: Hero identity card + 2-column grid (`Account & Jurisdiction` + `Role Permissions & Active Session`).
- **Admin Management Page** (`ADMIN`-only): 3-card summary strip, search bar, responsive mobile cards + desktop table, **Register Modal**, **Edit Modal** (name, multi-select pill picker, optional password reset, active toggle), and **Confirm Delete Modal**.
- **`404` Page**: Centered `max-w-md` card with icon, `HTTP 404` mono badge, and return link to `/`.

---

## 4. Reusable UI Component Patterns

### 4.1 Responsive Toolbar & Viewport-Constrained Custom Dropdowns
- **Rule**: Never use native `<select>` for complex mobile filters (native popovers overflow narrow screens). Use custom React button + `role="listbox"` popovers with outside-click and `Escape` dismissal.
- **Row 1**: `flex items-center gap-2.5` with Search input (`flex-1 min-w-0` — **no** `max-w-xs` cap so it fills available row width) + List/Grid toggle (`shrink-0`).
- **Filter Strategy**:
  - **Mobile (`< sm`)**: Single unified grouped dropdown (`w-full`, merging `By Category` + `By Status`).
  - **Tablet & Laptop (`sm+`)**: Split into independent inline dropdowns (`sm:w-40 lg:w-44` + `sm:w-32 lg:w-36`) allowing combined multi-axis filtering.

### 4.2 Responsive Data Views, Date Lifecycle & Pagination
- **List Mode**: Mobile cards (`space-y-3 md:hidden`) + Desktop `overflow-x-auto` table (`hidden md:block`, `rounded-2xl border border-slate-200 bg-white shadow-xs`) with sortable `ArrowUpDown` headers.
- **Grid Mode**: `grid gap-4 md:grid-cols-2` cards.
- **Clean Date Organization**: Surface `Due Date` (with live urgency badges: `Overdue by X days`, `Due today`, `Due in X days`, `Settled`), `Settled On` (`paidAt` for paid items), `Issued` (`createdAt`), and `Updated` (`updatedAt`) in a compact structured strip.
- **Pagination (`src/components/Pagination.tsx`)**: Returns `null` when `total === 0`; shows `Showing X–Y of Z records` and `Prev` / `Page X / Y` / `Next`.

### 4.3 High-Contrast Analytics & Drill-Down Grid (`AnalyticsOverviewTab` + `AnalyticsPieChart`)
- **Row 1 (`lg:grid-cols-12`)**:
  - `lg:col-span-5`: Overall rate `%` + progress bar + 2×2 clickable ledger cards (`Total Billed`, `Collected`, `Pending Dues`, `Overdue Arrears`) + Channel split rows.
  - `lg:col-span-7`: Category recovery progress bars with `%` pills and one-click drill-down.
- **Row 2 (`lg:grid-cols-2`)**: Two `AnalyticsPieChart` SVG donut charts (`180×180`, `radius=72`, interactive hover/focus stroke expansion, center metric, keyboard-focusable legend).
- **Row 3 (`lg:grid-cols-12`)**: Clickable entity/ward summary table (`col-span-6`) + Priority Follow-Up cards (`col-span-6`) with `Broadcast Overdue`, `Send Reminder`, `Inspect`, and `Collect` actions.

### 4.4 Draggable & Minimisable Floating Drawer (`WhatsAppBotWidget.tsx` Pattern)
- **Mobile (`< 640px`)**: Full-screen `inset-0 h-[100dvh] w-full` with drag disabled.
- **Tablet & Laptop (`>= 640px`)**: Floating `sm:h-[580px] sm:w-[400px]` window, header-initiated drag (`useDragControls` + unconditionally mounted `dragConstraintsRef`), and `Minimise` / `Restore` (`Minus` <-> `Maximize2`, `sm:w-[340px]`).
- **Header & Coordination**: Red `LIVE` pill (`bg-red-600 text-white`), `min-w-0 flex-1` text so buttons never clip, cache-busted `Refresh` (`cache: "no-store"`), `refreshTrigger` prop for external sync, and auto-closes when primary modals open.

### 4.5 Smooth Shimmer Skeleton Loaders (`src/components/Skeleton.tsx`)
Always match the real layout geometry using `.skeleton-shimmer`:
- `DashboardShellSkeleton`, `AnalyticsSkeleton`, `ResponsiveListTableSkeleton` (adapts to `viewMode: "list" | "grid"`), `ProfilePageSkeleton`, `CollectorsPageSkeleton`, `VaultListSkeleton`, and chat shimmer bubbles.

### 4.6 Multi-Language i18n, Modals & Floating Toast
- **i18n Pattern**: Default `"en"`; header language dropdown updates `DASHBOARD_TEXT[lang]` across sidebar, header, KPIs, analytics, toolbars, and syncs with the floating assistant. When persisting non-ASCII scripts to legacy DB encodings, encode as `\uXXXX` in JSON metadata and decode on render.
- **Modals**: Accessible `role="dialog" aria-modal="true"` with `backdrop-blur-xs`; printable modal (`InvoiceModal`) uses `z-[60]` and `#printable-invoice-card`.
- **Viewport-Pinned Toast**: `fixed bottom-5 left-1/2 z-50 w-[calc(100vw-2rem)] max-w-lg -translate-x-1/2` so action confirmations remain visible regardless of scroll position.

---

## 5. Quality & Accessibility Checklist (Mandatory for Any Project)
1. Contrast `>= 4.5:1` for all body text and badges; `tabular-nums` on all numbers/IDs/dates.
2. Visible `focus-visible:ring-2 focus-visible:ring-emerald-600` on all interactive controls.
3. No horizontal overflow at `375px`, `768px`, `1024px`, or `1440px`.
4. All fetches driving live dashboards use `{ cache: "no-store" }` and abort/guard stale responses on rapid switches.
5. `npx tsc --noEmit` passes with exit code `0`.

---

## 6. Current Project Component & File Index

| File | Exported Component / Role |
|---|---|
| `src/app/globals.css` | Design tokens, `.skeleton-shimmer`, `.tabular-nums`, smooth scrolling, A4 print styles |
| `src/app/layout.tsx` | `RootLayout` (Fonts & `QueryProvider`) |
| `src/app/page.tsx` | `OfficerLoginPage` (Split-screen portal & interactive capability cards) |
| `src/app/not-found.tsx` | `NotFound` (Branded 404 page) |
| `src/app/dashboard/page.tsx` | `OfficerDashboardPage` (Shell, sidebar, top bar, KPI strip, Taxes/Properties/Invoices tabs, Add Tax modal) |
| `src/app/dashboard/profile/page.tsx` | `OfficerProfilePage` (Officer profile & role permissions) |
| `src/app/dashboard/collectors/page.tsx` | `TaxCollectorsAdminPage` (Admin-only Tax Collector registration, password reset, deletion & ward assignment) |
| `src/app/dashboard/users/page.tsx` | `WardUsersPage` (Admin & multi-ward Tax Collector Ward User delegation & ward assignment) |
| `src/app/dashboard/_components/AnalyticsOverviewTab.tsx` | `AnalyticsOverviewTab` (High-contrast analytics, drill-downs & overdue reminder broadcast) |
| `src/app/dashboard/_components/CloudinaryVaultTab.tsx` | `CloudinaryVaultTab` (Media upload & archive vault) |
| `src/app/dashboard/_components/EditTaxModal.tsx` | `EditTaxModal` (Assessment update modal) |
| `src/app/dashboard/types.ts` | Shared TypeScript UI data contracts |
| `src/components/DashboardSidebarShell.tsx` | `DashboardSidebarShell` (Shared collapsible sidebar, mobile drawer & sticky top bar) |
| `src/components/Skeleton.tsx` | `Skeleton`, `DashboardShellSkeleton`, `AnalyticsSkeleton`, `ResponsiveListTableSkeleton`, `ProfilePageSkeleton`, `CollectorsPageSkeleton`, `VaultListSkeleton` |
| `src/components/AnalyticsPieChart.tsx` | `AnalyticsPieChart` (Interactive SVG donut chart) |
| `src/components/InvoiceModal.tsx` | `InvoiceModal` (Printable A4 receipt modal) |
| `src/components/WhatsAppBotWidget.tsx` | `WhatsAppBotWidget` (Draggable/minimisable trilingual citizen simulator) |
| `src/components/Pagination.tsx` | `Pagination` (Reusable list/table pager) |
| `src/components/QueryProvider.tsx` | `QueryProvider` (React Query + `MotionConfig`) |
| `src/lib/dashboard-i18n.ts` | `DASHBOARD_TEXT` (English, Hindi, Odia dashboard translations) |
| `src/lib/whatsapp-i18n.ts` | `WHATSAPP_UI_TEXT` & ASCII-safe Unicode helpers |

---

## 7. Maintenance Workflow

Any UI change in `src/app/**`, `src/components/**`, `src/app/globals.css`, or `design-system/**` is governed by [`.agent/rules/ui-documentation.md`](../.agent/rules/ui-documentation.md), which requires keeping this specification accurate and appending a summary row to Section 8.

---

## 8. UI Change Log

| Date | Scope / Files Changed | Summary of UI Update |
|---|---|---|
| 2026-12-08 | Initial baseline (`UI_DOCUMENTATION.md`) | Documented complete CivicTax UI architecture, design tokens, routes (`/`, `/dashboard`, `404`), all shared & dashboard components, props, modals, and styling contracts. |
| 2026-12-08 | `src/app/dashboard/page.tsx`, `WhatsAppBotWidget.tsx` | Refined mobile & desktop top bar, built collapsible + hover-to-expand in-flow sidebar, and made WhatsApp Simulator full-screen on mobile (`100dvh`) and draggable/minimisable on `sm+`. |
| 2026-12-08 | `AnalyticsOverviewTab.tsx`, `profile/page.tsx`, `globals.css` | Upgraded Data Analytics to high-contrast drill-down grid, added `/dashboard/profile`, scoped 4 clickable KPI cards to Analytics, enabled smooth scrolling, and merged/custom-styled mobile filters. |
| 2026-12-09 | `src/app/page.tsx`, `UI_DOCUMENTATION.md` | Made login capability cards interactive (`layoutId` + `AnimatePresence`), split `All Categories` and `All Statuses` on `sm+`, expanded search bars, and tightened collapsed-sidebar padding. |
| 2026-12-09 | `WhatsAppBotWidget.tsx`, `InvoiceModal.tsx`, `whatsapp-bot.ts`, `whatsapp-i18n.ts` | Added `View & Print Official Receipt` modal flow (`z-[60]`), removed `Submit Enquiry`, added English/Hindi/Odia switcher, and fixed stale citizen-switch race conditions. |
| 2026-12-09 | `Skeleton.tsx`, `collectors/page.tsx`, `DashboardSidebarShell.tsx`, `dashboard-i18n.ts`, `ward-scope.ts` | Added smooth shimmer skeletons across all pages/tables/cards, Dashboard Language Dropdown, WhatsApp Overdue Reminder Broadcast + floating toast, Admin Tax Collector Management (`/dashboard/collectors`) with password reset & deletion, ward hierarchy scoping, `Due & Dates` urgency columns, and shared `DashboardSidebarShell`. |
| 2026-12-09 | `collectors/page.tsx`, `profile/page.tsx`, `officers/route.ts` | Removed unused `AUDITOR` role fields and dropdown options so the portal cleanly focuses on `ADMIN` and `TAX_COLLECTOR` roles. |
| 2026-12-10 | `UI_DOCUMENTATION.md` | Upgraded `UI_DOCUMENTATION.md` into a self-contained, prompt-ready UI Architecture & Design System Specification with copy-pasteable CSS tokens, exact Tailwind layout geometry, and reusable component blueprints so future website projects can replicate this UI as-is. |
| 2026-12-10 | `prisma/schema.prisma`, `src/app/api/users/*`, `src/app/dashboard/users/page.tsx`, `DashboardSidebarShell.tsx`, `dashboard/page.tsx` | Added 3-tier **Ward User (`WARD_USER`)** hierarchy module: Admins (top) and multi-ward Tax Collectors can register, edit, password-reset, and delete `WARD_USER` accounts and assign wards from their jurisdiction; `WARD_USER`s see only their assigned ward data & analytics. |
| 2026-12-10 | `prisma/seed.ts`, `src/app/api/officers/route.ts`, `collectors/page.tsx`, `users/page.tsx` | Seeded multi-ward collector `Rahul Verma` and 3 `WARD_USER` accounts (`Rohan Sahoo`, `Neha Mishra`, `Suman Jena`), and added Admin visibility showing how many Ward Users each Collector assigned and which ward(s) each user manages. |
| 2026-12-10 | `src/components/DashboardSidebarShell.tsx` | Matched `DashboardSidebarShell` `<main>` container width (`max-w-7xl`) and vertical padding (`py-4 sm:py-6`) to the main dashboard pages. |
| 2026-12-10 | `src/app/page.tsx` | Removed the 3 interactive capability cards (`Property & Shop Ledger`, `WhatsApp Citizen Pay`, `Receipts & Cloudinary`) and detail panel from the Officer Sign-In page. |
| 2026-12-10 | `src/components/Pagination.tsx`, `src/app/page.tsx`, `src/app/dashboard/page.tsx`, `src/app/dashboard/_components/EditTaxModal.tsx`, `src/components/DashboardSidebarShell.tsx`, `src/app/dashboard/profile/page.tsx`, `src/app/dashboard/collectors/page.tsx`, `src/app/dashboard/users/page.tsx`, `src/components/WhatsAppBotWidget.tsx` | Added loading indicators (`Loader2` spinners, `Pagination` `loading` prop disabling `Prev`/`Next`, and top indeterminate progress bar during dashboard refetches) and duplicate-click/submit guards (`if (loading/isPending/refreshing/loggingOut) return;`) across login, logout, pagination, tax collection, reminder, CRUD modals, and WhatsApp simulator actions. |
| 2026-12-10 | `src/components/LoginMatrixScene.tsx`, `src/app/page.tsx` | Added responsive Three.js `LoginMatrixScene` 15×15 interactive 3D ledger matrix to the Officer Sign-In page (`h-[240px] sm:h-[300px] lg:h-[340px]`) with responsive camera FOV/distance scaling, pointer hover/tap ripples, and WebGL fallback. |
| 2026-12-10 | `src/components/LoginMatrixScene.tsx`, `src/app/page.tsx` | Switched `LoginMatrixScene` to a light emerald/mint green palette (`#ecfdf5`–`#10b981`) with light fog (`#f8fafc`) and positioned it as the full-bleed background of the left-side hero section with a soft white readability scrim so overlay text remains high-contrast and responsive across all devices. |
| 2026-12-10 | `src/app/page.tsx` | Removed the top header, `3D Ward Ledger Matrix` badge, `Real-time Municipal Telemetry Grid` label, and `Move cursor or click to ripple` pill from the login page; promoted `LoginMatrixScene` to a full-viewport (`fixed inset-0`) interactive background behind the vertically centered hero copy and frosted-white login card. |
| 2026-12-10 | `src/components/SkylineBackdrop.tsx`, `src/app/page.tsx` | Added responsive emerald-and-slate architectural `SkylineBackdrop` with horizon reflection effect layered behind the transparent WebGL `LoginMatrixScene` (`z-0` under `z-[1]`), so buildings rise cleanly above the 3D ledger tile horizon into the upper whitespace. |
| 2026-12-10 | `src/components/LoginMatrixScene.tsx`, `src/components/SkylineBackdrop.tsx` | Expanded `LoginMatrixScene` to a `33×18` edge-to-edge tile field with raised horizon camera (`lookY: 0.35`, `z: -1.0`) so tiles cover the left/right whitespace completely, and tightened `SkylineBackdrop` building spacing with ground flush at `y=340` directly where the 3D tile surface begins. |
| 2026-12-10 | `src/components/LoginMatrixScene.tsx`, `src/components/SkylineBackdrop.tsx` | Tightened 3D tile spacing (`0.97` pitch with `0.92` tiles), added a solid mint plaza floor mesh beneath the tiles (`#e9f7f0`), reduced horizon fog (`0.014`), and extended `SkylineBackdrop` to `h-[39vh] sm:h-[40vh]` with solid ground-floor opacity so the 3D tiles seamlessly begin below the building bases without floating. |
| 2026-12-10 | `src/components/SkylineBackdrop.tsx`, `src/components/LoginMatrixScene.tsx` | Aligned `SkylineBackdrop` height to `h-[25.5vh]` and trimmed the plaza floor mesh edge (`z: 0.2`) so the entire building skyline sits cleanly above the horizon and the 3D tiles begin right where the ground meets the bottom of the buildings. |
| 2026-12-10 | `src/components/LoginMatrixScene.tsx` | Reduced tile count to `25×16` (`400` tiles) and increased spacing to `1.38` pitch with `1.06` tile size (`0.32` unit gap) while preserving full edge-to-edge horizon coverage. |
| 2026-12-10 | `package.json`, `src/app/layout.tsx`, `src/app/globals.css` | Replaced `next/font/google` (`IBM_Plex_Sans` / `IBM_Plex_Mono`) with self-hosted `@fontsource/ibm-plex-sans` and `@fontsource/ibm-plex-mono` CSS imports to eliminate Vercel build-time Google Fonts network dependency (`nextFontGoogleFontLoader` `TypeError`). |
| 2026-12-10 | `src/components/SkylineBackdrop.tsx` | Redesigned the skyline with crisp architectural windows (`grid`, `horizontal`, and `vertical` styles), stepped spires, gabled/slanted roofs, and symmetrical center/wing framing so the windowed buildings render cleanly across mobile, tablet, and laptop viewports. |
| 2026-12-11 | `src/app/page.tsx` | Replaced the single Tax Collector demo button with two responsive `<select>` dropdowns in the Demo Municipal Officer Accounts panel (`Tax Collectors`: Meera Kulkarni, Rahul Verma; `Ward Users`: Rohan Sahoo, Neha Mishra, Suman Jena) alongside the Vikram Deshmukh Admin quick-fill button. |
| 2026-12-11 | `src/components/LoginMatrixScene.tsx` | Refined the 3D tile color ramp so resting tiles stay crisp mint-white (`#f0fdf4`–`#dcfce7`) while hovered and rippled tiles transition into rich, darker emerald (`#10b981` -> `#047857` -> `#064e3b`) with balanced low-emissive lighting (`0.04`). |
| 2026-12-11 | `src/components/SkylineBackdrop.tsx` | Added seamless, GPU-composited horizontal parallax scrolling (`70s` far silhouettes, `42s` foreground windowed buildings) across 3 tiled SVG instances so buildings scroll smoothly left-right across mobile, tablet, and ultrawide screens without stretching. |
| 2026-12-11 | `src/lib/tax-penalty.ts`, `src/app/api/taxes/route.ts`, `src/app/api/taxes/[id]/route.ts`, `src/app/dashboard/_components/EditTaxModal.tsx`, `src/app/dashboard/page.tsx` | Added percentage-based overdue late-payment penalty interest (`1.5%` per 30-day overdue period on eligible unpaid `baseAmount - rebateAmount`), automatic backend calculation on creation/update to `OVERDUE`, `Auto-Calc 1.5%/mo` buttons, `Due Date` & `Billing Status` fields in Add Tax, and live interest breakdown banners. |
| 2026-12-11 | `src/components/SkylineBackdrop.tsx`, `src/components/LoginMatrixScene.tsx`, `src/app/page.tsx` | Lowered the skyline and 3D tile horizon (`h-[32vh]` with `lookY: 0.78`), added an auto-gliding and horizontally draggable Sun orb (`z-[25]`) that arcs left-to-right, and synced dynamic sunrise/noon/dusk light colors plus subtle elevation waves across both the skyline buildings and 3D tiles. |
| 2026-12-11 | `src/components/SkylineBackdrop.tsx`, `src/app/page.tsx` | Reduced the draggable Sun orb size (`h-7 w-7 sm:h-8 sm:w-8`) and slowed its left-to-right arc speed to a `65s` cycle. |
| 2026-12-11 | `src/components/SkylineBackdrop.tsx`, `src/components/LoginMatrixScene.tsx`, `src/app/page.tsx` | Removed the draggable Sun orb and sun-based lighting/height effects while preserving the lowered skyline (`h-[32vh]` with `top-[6vh]`) and 3D tile horizon (`lookY: 0.78`). |
