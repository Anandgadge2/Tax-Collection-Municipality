# Standard Web UI Architecture & Design System Blueprint

> **Purpose:** This document is a **generalized, reusable UI architecture and design-system reference** designed to be carried forward into **future website projects**, while also documenting the concrete implementation of the current **CivicTax Municipal Command Center** workspace.
> **Auto-Sync Rule:** Whenever any UI component, page, modal, layout, style, or design token is modified in this project, **update this document** and append an entry to the [UI Change Log](#8-ui-change-log).
> **Project Design System Source:** [`design-system/civictax/MASTER.md`](./design-system/civictax/MASTER.md)

---

## Quick Reuse Guide for Future Website Projects

When starting a new web application from this UI blueprint:
1. **Swap Brand & Semantic Tokens** in `src/app/globals.css` (`--color-primary`, `--color-secondary`, `--color-accent`, `--background`, `--foreground`).
2. **Swap Typography Pair** in `src/app/layout.tsx` (keep 1 crisp Sans-Serif + 1 Monospace font for IDs, amounts, and metrics).
3. **Keep the Core Layout Shells**:
   - Split-screen institutional/SaaS Login Portal (`/`)
   - Collapsible + hover-to-expand sticky in-flow Sidebar + Mobile Drawer + Sticky Top Bar (`/dashboard`)
   - User/Operator Profile (`/dashboard/profile`) and Branded 404 (`/not-found`)
4. **Reuse the Battle-Tested UI Patterns**: Liquid Glass surfaces, Custom Viewport-Constrained Dropdowns, Responsive Search + View-Toggle toolbars, Clickable KPI Drill-Down Strips, Draggable/Minimisable Floating Assistant Drawers, and A4 Print-Isolated Modals.

---

## 1. UI Tech Stack & Styling Architecture

| Layer | Standard Technology | Generalized Role | Current Project Notes |
|---|---|---|---|
| **Framework** | Next.js 15 (App Router) | Server/Client routing, layouts, API integration | Pages & components under `src/app/` |
| **Styling** | Tailwind CSS v4 (`@import "tailwindcss"`) | Utility-first styling + CSS theme variables | Configured in `src/app/globals.css` with `@theme inline` |
| **Typography** | Sans + Mono Google Fonts (`next/font/google`) | Readable UI copy + aligned tabular/IDs | `IBM_Plex_Sans` (400–700) & `IBM_Plex_Mono` (400–700) in `src/app/layout.tsx` |
| **Icons** | `lucide-react` | Crisp vector iconography (no structural emojis) | Used exclusively across nav, buttons, badges, and empty states |
| **Motion** | `framer-motion` | Micro-interactions, shared-layout tabs, modals, drawers | Wrapped globally in `MotionConfig reducedMotion="user"` |
| **3D / WebGL** | `three` | Optional ambient backgrounds & 3D telemetry scenes | `CivicScene3D.tsx` & `FinancialLedgerGrid.tsx` |
| **Server State** | `@tanstack/react-query` | Caching, background polling, mutation invalidation | Configured in `QueryProvider.tsx` (`staleTime: 2500ms`) |

---

## 2. Generalized Design Tokens & Global CSS (`src/app/globals.css`)

### 2.1 Semantic Color Token Matrix

Use semantic CSS variables so future themes (e.g., Navy Gov, Slate FinTech, Teal HealthTech) only require updating token values:

| Semantic Role | CSS Variable | Current Reference Value | Usage Guidelines |
|---|---|---|---|
| **Primary** | `--color-primary` | `#047857` (Civic Emerald) | Primary CTAs, brand mark, active nav highlights |
| **Primary Hover** | `--color-primary-hover` | `#065F46` | Hover/active states for primary buttons |
| **Secondary** | `--color-secondary` | `#1D4ED8` (Trust Blue) | Secondary badges, informational highlights, links |
| **Accent / Live** | `--color-accent` | `#059669` | Keyboard focus rings, live sync/online indicators |
| **Background Canvas** | `--background` | `#F8FAFC` (`bg-slate-50`) | Root page canvas |
| **Foreground Ink** | `--foreground` | `#0F172A` (`text-slate-900`) | Primary headings and body text (`>= 4.5:1` contrast) |
| **Card Surface** | `--color-card` | `#FFFFFF` | Elevated cards, sidebars, modals |
| **Muted Surface** | `--color-muted` | `#F1F5F9` | Subtle containers, table headers, scrollbar track |
| **Muted Foreground** | `--color-muted-foreground` | `#475569` (`text-slate-600`) | Captions, metadata, helper labels |
| **Hairline Border** | `--color-border` | `#E2E8F0` (`border-slate-200`) | 1px dividers for cards, tables, and headers |
| **Warning** | `--color-warning` | `#D97706` | Overdue/attention states and caution alerts |
| **Destructive** | `--color-destructive` | `#DC2626` | Errors, sign-out/delete actions, live-recording badges |

### 2.2 Reusable CSS Utilities & Accessibility Standards

- **Liquid Glass Surfaces (`.liquid-glass` & `.liquid-glass-emerald`)**:
  - Semi-transparent frosted glass panels (`backdrop-filter: blur(...) saturate(...)`) with subtle specular inner highlights and hairline borders.
  - Applied to sticky headers, desktop sidebar, mobile drawer, floating simulator/assistant headers, dropdown popovers, and modal backdrops.
- **Tabular Numerics (`.tabular-nums`)**:
  - Enforces `font-variant-numeric: tabular-nums` on all currency values, KPI counters, percentages, dates, and reference IDs so columns never jitter on live updates.
- **Global Smooth Scrolling**:
  - `scroll-behavior: smooth` and `-webkit-overflow-scrolling: touch` applied to `html`, `body`, and `.overflow-y-auto`, `.overflow-x-auto`, `.overflow-auto` containers, automatically disabled when `prefers-reduced-motion: reduce` is active.
- **Interactive Cursor Enforcement**:
  - `button:not(:disabled)`, `[role="button"]:not([aria-disabled="true"])`, `a[href]` enforce `cursor: pointer`.
- **Custom Thin Scrollbar**:
  - `6px` width/height, `#f1f5f9` track, `#cbd5e1` rounded thumb (`#94a3b8` on hover).
- **A4 Print Isolation (`@media print` & `@page`)**:
  - Configured for `A4 portrait` (`12mm` margin). Hides app chrome (`.no-print`) and isolates `#printable-invoice-card` so printable receipts/documents output cleanly on 1 page.
- **Responsive Breakpoint Standard**:
  - `375px` (Mobile: card stacks, full-screen overlays, 2-column action bars)
  - `768px` (`md`: horizontal tables, single-row top bar)
  - `1024px` (`lg`: persistent collapsible sidebar, multi-column analytics grid)
  - `1440px` (`max-w-7xl` centered workspace container)

---

## 3. Standard Application Shell & Page Archetypes

### 3.1 Root Layout Pattern (`src/app/layout.tsx`)
- **Pattern**: Load Sans + Mono fonts via `next/font/google` as CSS variables on `<html>`, apply clean canvas & selection styles on `<body>`, and wrap `{children}` in a client `<QueryProvider>` (combining React Query + Framer Motion `MotionConfig reducedMotion="user"`).
- **Current Implementation**: `RootLayout` (`IBM_Plex_Sans` + `IBM_Plex_Mono`, `bg-slate-50 text-slate-900`, `<QueryProvider>`).

### 3.2 Split-Screen Authentication / Portal Landing (`src/app/page.tsx`)
- **Pattern**:
  - **Top Institutional Header**: Brand badge + Portal title + concise status pills.
  - **Left Column (`lg:col-span-7`)**: Value proposition + **Interactive Capability Cards** (`motion.button` grid with staggered reveal, hover lift, shared `layoutId` active underline bar, and an `AnimatePresence` detail panel updating dynamically on click).
  - **Right Column (`lg:col-span-5`)**: Clean authentication card with email/password inputs, `Eye`/`EyeOff` visibility toggle, inline error banner, and optional demo-account quick-fill buttons for staging/review.
- **Current Implementation (`OfficerLoginPage`)**:
  - Exclusively for Municipality Officers (`POST /api/auth/login` -> redirects to `/dashboard`).
  - 3 interactive capability cards: `Property & Shop Ledger`, `WhatsApp Citizen Pay`, and `Receipts & Cloudinary`.

### 3.3 Command Center / Admin Dashboard Shell (`src/app/dashboard/page.tsx`)
- **Pattern**:
  - **Collapsible + Hover-to-Expand Sticky In-Flow Desktop Sidebar (`lg:flex`)**:
    - Width toggles between `268px` (expanded) and `76px` (collapsed) via an edge chevron button (`ChevronLeft` / `ChevronRight`).
    - When collapsed, hovering smoothly expands the sidebar **in-flow** (`sticky top-0 shrink-0`) so main content adjusts beside it with zero overlapping headings or cards, and auto-syncs the chevron state.
    - **Adaptive Content Width & Padding**: When the sidebar is closed/collapsed on tablet & laptop (`!isSidebarExpanded`), the sticky top bar and `<main>` workspace expand full-width (`max-w-none`) with tighter horizontal padding (`sm:px-3.5 lg:px-4` vs `mx-auto max-w-7xl sm:px-6 lg:px-8` when expanded).
    - Navigation items use subtle tint hover states, icon micro-scaling, and floating tooltips when collapsed.
    - Footer contains a clickable **User Profile Card** (navigating to `/dashboard/profile`) and a **Sign Out** button.
  - **Mobile / Tablet Slide-Over Drawer (`< lg`)**: Off-canvas navigation triggered from the top bar menu button.
  - **Responsive Sticky Top Bar**:
    - **Mobile (`< md`)**: Compact single-row header (Menu button + Title + icon-only `Refresh` & `Logout` buttons) above a balanced `grid-cols-2` primary action bar.
    - **Tablet & Desktop (`md+`)**: Clean single-row header with Title on the left and right-aligned action buttons (`WhatsApp Simulator`, `Add Tax`, `Refresh`, `Logout`).
  - **Clickable KPI Summary Strip (`grid-cols-2 xl:grid-cols-4`)**:
    - Scoped to the primary Overview/Analytics tab only (keeps data-entry/table tabs uncluttered).
    - Every KPI card is a clickable button that navigates or applies pre-filtered drill-downs.
    - Uses proper singular/plural helper text (e.g., `1 unpaid bill` vs `2 unpaid bills`, never `bill(s)`).
- **Current Implementation (`OfficerDashboardPage`)**:
  - Protected by JWT middleware (`src/middleware.ts`).
  - 5 Command Modules: `Data Analytics`, `Tax Assessments`, `Property & Shops`, `Receipts & Invoices`, `Cloudinary Vault`.
  - 4 Clickable KPI Cards on `Data Analytics`: `Pending / Overdue`, `Revenue Collected`, `WhatsApp Paid`, `Total Tax Bills`.

### 3.4 Operator / User Profile Page (`src/app/dashboard/profile/page.tsx`)
- **Pattern**: Dedicated protected route linked from the sidebar user card. Includes sticky back-navigation bar, identity hero card (avatar, name, active status badge, role/ID, jurisdiction, and primary dashboard CTA), and a 2-column details grid (**Account & Jurisdiction** + **Role Permissions & Session Security**).
- **Current Implementation (`OfficerProfilePage`)**: Backed by `GET /api/auth/me`, displaying `ADMIN` / `TAX_COLLECTOR` permissions and HTTP-only JWT session status.

### 3.5 Branded 404 Error Page (`src/app/not-found.tsx`)
- **Pattern**: Centered `max-w-md` card with brand icon, monospace `HTTP 404` status label, clear heading, and safe return link to `/`.

---

## 4. Reusable UI Component Patterns & Contracts

### 4.1 Custom Viewport-Constrained Dropdown & Responsive Toolbar (`src/app/dashboard/page.tsx`)
- **Problem Solved**: Native `<select>` menus on mobile viewports ignore container widths and overflow off-screen.
- **Reusable Pattern**:
  - **Row 1 (Mobile & Desktop)**: `flex items-center gap-2.5` with Search input (`flex-1 min-w-0`) expanding cleanly to fill available width alongside the List/Grid view toggle (`shrink-0`).
  - **Responsive Filter Strategy**:
    - **Mobile (`< sm`)**: A single unified custom React dropdown (`w-full`, merging `By Category` and `By Status` sections) sits cleanly on Row 2.
    - **Tablet & Laptop (`sm+`)**: Splits into two independent custom React dropdowns (**All Categories** + **All Statuses**) inline between the expanding search bar and view toggle, allowing combined category + status filtering.
  - **Popover Styling**: Styled with `.liquid-glass` (`bg-white/95`) with outside-click and `Escape` key dismissal.

### 4.2 Responsive Data Display Pattern (`src/app/dashboard/page.tsx` + `Pagination.tsx`)
- **Mobile (`md:hidden`)**: Stacked high-contrast summary cards with clear action buttons.
- **Desktop (`hidden md:block`)**: `overflow-x-auto` table wrapper with `min-w-[...]` and `.tabular-nums` alignment.
- **`Pagination` (`src/components/Pagination.tsx`)**: Props `page`, `totalPages`, `total`, `limit`, `onPageChange`. Returns `null` when `total === 0`; renders `Showing X–Y of Z records` and `Prev` / `Page X / Y` / `Next`.

### 4.3 High-Contrast Analytics & Drill-Down Grid (`AnalyticsOverviewTab.tsx` + `AnalyticsPieChart.tsx`)
- **Pattern**:
  - **Loading State**: 2-column `animate-pulse` skeleton cards.
  - **Row 1 (`lg:grid-cols-12`)**:
    - Left (`col-span-5`): Overall completion/collection rate progress bar, 2×2 clickable ledger breakdown cards (`Total Billed`, `Collected`, `Pending Dues`, `Overdue Arrears`), and channel split summary.
    - Right (`col-span-7`): Category recovery cards with progress bars, `%` badges, and one-click drill-down (`onDrillDownTaxes`) into the filtered table view.
  - **Row 2 (`lg:grid-cols-2`)**: Interactive SVG Donut Charts (`AnalyticsPieChart.tsx` — `180×180` SVG ring, hover/focus stroke expansion, center metric overlay, keyboard-focusable legend buttons).
  - **Row 3 (`lg:grid-cols-12`)**: Entity/Ward performance summary table (`col-span-6`, clickable rows) + Priority Follow-Up actionable cards (`col-span-6`, inspect + quick-action buttons).

### 4.4 Draggable & Minimisable Floating Assistant / Simulator Drawer (`WhatsAppBotWidget.tsx`)
- **Pattern** (reusable for any live chat widget, AI copilot, or simulator):
  - **Mobile (`< 640px`)**: Opens full-screen (`inset-0 h-[100dvh] w-full`) with drag disabled/reset so nothing clips.
  - **Tablet & Laptop (`>= 640px`)**: Floating window (`sm:h-[580px] sm:w-[400px]`), header-initiated drag via Framer Motion `useDragControls` bounded by an unconditionally mounted `dragConstraintsRef`, plus a `Minimise` / `Restore` toggle (`Minus` <-> `Maximize2`, collapsing to a `sm:w-[340px]` bar).
  - **Header Hygiene**: `min-w-0 flex-1` on titles/selectors so `Refresh` (`cache: "no-store"` + `animate-spin`) and `Close` (`X`) buttons never clip.
  - **Modal Coordination**: Automatically closes (`onOpenChange(false)`) whenever a conflicting primary modal (e.g., `Add Tax`) is opened.
- **Current Implementation**: `WhatsAppBotWidget` with red `LIVE` badge (`bg-red-600 text-white`), citizen phone selector, **Language Switcher (`English` default, `हिंदी (Hindi)`, `ଓଡ଼ିଆ (Odia)` via `src/lib/whatsapp-i18n.ts`)**, quick-reply chips (`Hi / Sync Citizen Dues`, `View Taxes & Dues`, `View & Pay`, `Paid Receipts & Invoices`), `View & Print Official Receipt` modal preview (`InvoiceModal` via `GET /api/whatsapp/receipt`), and live payment sync callback (`onPaymentSuccess`).

### 4.5 Printable Document / Invoice Modal (`InvoiceModal.tsx`)
- **Pattern**: Framer Motion `AnimatePresence` backdrop + spring-animated `#printable-invoice-card` (`max-w-xl`). Groups official reference IDs (`Invoice`, `Acknowledgement`, `Receipt`), channel badge, itemized breakdown, audit badge, and `.no-print` `Print / Save PDF` (`window.print()`) trigger.

### 4.6 CRUD Create & Edit Modals (`EditTaxModal.tsx` & Add Tax Modal)
- **Pattern**: Accessible `role="dialog"` (`aria-modal="true"`, `aria-labelledby`), contextual entity subtitle, numeric inputs with live-computed payable summary banner, and optimistic/query-invalidating submit.

### 4.7 Categorized Media / Document Vault (`CloudinaryVaultTab.tsx`)
- **Pattern**: 2-column layout (`lg:grid-cols-12`) pairing a drag/click upload dropzone + category selector (`col-span-5`) with a searchable/categorized asset list featuring file size, uploader attribution, one-click `Copy URL` feedback, and external preview link (`col-span-7`).

### 4.8 Optional 3D / WebGL Components (`CivicScene3D.tsx`, `FinancialLedgerGrid.tsx`)
- **Pattern**: Self-contained Three.js `useEffect` canvas wrappers with `ResizeObserver` / window resize handling, pointer parallax, and strict `cancelAnimationFrame` + `renderer.dispose()` cleanup on unmount.

---

## 5. State, Data Fetching & TypeScript Contracts

- **Query Configuration (`src/components/QueryProvider.tsx`)**: Global `QueryClient` with `staleTime: 2500`, `retry: 1`, `refetchOnWindowFocus: true`, paired with `MotionConfig reducedMotion="user"`.
- **Polling & Sync**: Active financial/invoice views poll (`4000ms` interval) and invalidate shared query keys immediately after counter payments, WhatsApp simulator payments, or assessment edits.
- **Data Contracts (`src/app/dashboard/types.ts`)**: Centralized interfaces (`OfficerProfile`, `CitizenInfo`, `PropertyInfo`, `TaxRecordItem`, `InvoiceRecord`, `PaginationMeta`, `AnalyticsData`) shared across tabs and modals.

---

## 6. Current Project Component & File Index

| File | Exported Component / Role |
|---|---|
| `src/app/globals.css` | Design tokens, `.liquid-glass`, `.tabular-nums`, smooth scrolling, A4 print styles |
| `src/app/layout.tsx` | `RootLayout` (Fonts & `QueryProvider`) |
| `src/app/page.tsx` | `OfficerLoginPage` (Split-screen portal & interactive capability cards) |
| `src/app/not-found.tsx` | `NotFound` (Branded 404 page) |
| `src/app/dashboard/page.tsx` | `OfficerDashboardPage` (Shell, sidebar, top bar, KPI strip, Taxes/Properties/Invoices tabs, Add Tax modal) |
| `src/app/dashboard/profile/page.tsx` | `OfficerProfilePage` (Officer profile & role permissions) |
| `src/app/dashboard/collectors/page.tsx` | `TaxCollectorsAdminPage` (Admin-only Tax Collector registration & ward assignment) |
| `src/app/dashboard/_components/AnalyticsOverviewTab.tsx` | `AnalyticsOverviewTab` (High-contrast analytics & drill-down grid) |
| `src/app/dashboard/_components/CloudinaryVaultTab.tsx` | `CloudinaryVaultTab` (Media upload & archive vault) |
| `src/app/dashboard/_components/EditTaxModal.tsx` | `EditTaxModal` (Assessment update modal) |
| `src/app/dashboard/types.ts` | Shared TypeScript UI data contracts |
| `src/components/AnalyticsPieChart.tsx` | `AnalyticsPieChart` (Interactive SVG donut chart) |
| `src/components/InvoiceModal.tsx` | `InvoiceModal` (Printable A4 receipt modal) |
| `src/components/WhatsAppBotWidget.tsx` | `WhatsAppBotWidget` (Draggable/minimisable citizen simulator) |
| `src/components/DashboardSidebarShell.tsx` | `DashboardSidebarShell` (Shared collapsible sidebar, mobile drawer, and sticky top bar for `/dashboard/profile` and `/dashboard/collectors`) |
| `src/components/Pagination.tsx` | `Pagination` (Reusable list/table pager) |
| `src/components/Skeleton.tsx` | `Skeleton`, `DashboardShellSkeleton`, `AnalyticsSkeleton`, `ResponsiveListTableSkeleton`, `ProfilePageSkeleton`, `CollectorsPageSkeleton`, `VaultListSkeleton` (Smooth shimmer loaders) |
| `src/components/QueryProvider.tsx` | `QueryProvider` (React Query + `MotionConfig`) |
| `src/components/CivicScene3D.tsx` | `CivicScene3D` (3D ward status scene) |
| `src/components/FinancialLedgerGrid.tsx` | `FinancialLedgerGrid` (3D animated ledger grid) |

---

## 7. Maintenance Workflow

Any UI change in `src/app/**`, `src/components/**`, `src/app/globals.css`, or `design-system/**` is governed by [`.agent/rules/ui-documentation.md`](../.agent/rules/ui-documentation.md), which requires keeping this blueprint accurate and appending a summary row to Section 8.

---

## 8. UI Change Log

| Date | Scope / Files Changed | Summary of UI Update |
|---|---|---|
| 2026-12-08 | Initial baseline (`UI_DOCUMENTATION.md`) | Documented complete CivicTax UI architecture, design tokens, routes (`/`, `/dashboard`, `404`), all shared & dashboard components, props, modals, and styling contracts. |
| 2026-12-08 | `src/app/dashboard/page.tsx` | Refined Sticky Top Bar header layout: removed awkward `truncate` clipping, balanced mobile (`< md`) top-right `Refresh` + `Logout` icons and `grid-cols-2` primary action bar, and removed mobile officer pill and redundant subtitle. |
| 2026-12-08 | `src/app/dashboard/page.tsx` | Built collapsible + hover-to-expand sticky in-flow desktop sidebar (`268px` / `76px`) synced with the chevron toggle, emerald hover micro-interactions, and collapsed tooltips. |
| 2026-12-08 | `src/components/WhatsAppBotWidget.tsx`, `src/app/api/whatsapp/chat/route.ts`, `src/app/dashboard/page.tsx` | Made WhatsApp Simulator full-screen on mobile (`100dvh`, drag disabled), draggable & minimisable (`Minus` <-> `Maximize2`) on tablet/laptop, styled `LIVE` badge red, fixed `Refresh` (`cache: "no-store"`), removed `Submit Enquiry` chip, and auto-closed simulator when opening `Add Tax`. |
| 2026-12-08 | `src/app/dashboard/_components/AnalyticsOverviewTab.tsx`, `CloudinaryVaultTab.tsx` | Upgraded Data Analytics to a high-contrast grid with 2×2 clickable ledger breakdown and one-click drill-downs; removed static Cloudinary status pill. |
| 2026-12-08 | `src/app/dashboard/page.tsx`, `src/app/dashboard/profile/page.tsx` | Removed `WhatsApp & Enquiries` tab, scoped 4 clickable KPI cards (`Pending / Overdue`, `Revenue Collected`, `WhatsApp Paid`, `Total Tax Bills`) exclusively to `Data Analytics` with proper singular/plural text, and added clickable `/dashboard/profile` page. |
| 2026-12-08 | `src/app/dashboard/page.tsx`, `src/app/globals.css` | Aligned Search + List/Grid toggle on the same row on mobile, merged Category & Status filters into a viewport-constrained custom React dropdown, and enabled global smooth scrolling + `.liquid-glass` utilities. |
| 2026-12-09 | `src/app/page.tsx` | Removed `PostgreSQL ACID Ledger...` badge and 3D telemetry card; made the 3 capability cards interactive with restrained government-grade Framer Motion animations (`layoutId` active bar & `AnimatePresence` detail panel). |
| 2026-12-09 | `UI_DOCUMENTATION.md` | Generalized `UI_DOCUMENTATION.md` into a portable, reusable UI Architecture & Design System Blueprint for future website projects while preserving all current project UI specifications and change history. |
| 2026-12-09 | `src/app/dashboard/page.tsx` | Expanded the `Tax Assessments` search bar (`flex-1` without `sm:max-w-xs`) to fill available toolbar width, and split `All Categories` and `All Statuses` into two independent custom dropdowns on tablet & laptop (`sm+`) while retaining the merged dropdown on mobile (`< sm`). |
| 2026-12-09 | `src/app/dashboard/page.tsx` | Decreased left/right horizontal padding (`sm:px-3.5 lg:px-4`) and removed `max-w-7xl` constraint across the dashboard header and all tab views when the sidebar is closed/collapsed on tablet & laptop. |
| 2026-12-09 | `src/app/dashboard/page.tsx` | Expanded `Property & Shops` and `Receipts & Invoices` search bars (`flex-1` without `sm:max-w-xs`) to cleanly fill available toolbar row width across all viewports. |
| 2026-12-09 | `src/components/WhatsAppBotWidget.tsx`, `src/lib/whatsapp-bot.ts`, `src/lib/pdf-receipt.ts`, `src/app/api/whatsapp/receipt/route.ts` | Added official A4 PDF download buttons (`Download Official Receipt (PDF)`) inside WhatsApp post-payment invoice cards and `Paid Receipts & Invoices` history cards, backed by `GET /api/whatsapp/receipt`. |
| 2026-12-09 | `src/components/WhatsAppBotWidget.tsx`, `src/components/InvoiceModal.tsx`, `src/app/api/whatsapp/receipt/route.ts` | Switched WhatsApp receipt buttons to **View & Print Official Receipt**, opening `InvoiceModal` (`z-[60]`) with A4 print/Save-as-PDF preview instead of direct file download. |
| 2026-12-09 | `src/components/WhatsAppBotWidget.tsx`, `src/lib/whatsapp-bot.ts`, `src/app/api/enquiries` | Removed the `Submit Enquiry` quick-reply option, enquiry chat flows, and `/api/enquiries` API routes from the WhatsApp Simulator and project. |
| 2026-12-09 | `src/lib/whatsapp-i18n.ts`, `src/lib/whatsapp-bot.ts`, `src/app/api/whatsapp/chat/route.ts`, `src/components/WhatsAppBotWidget.tsx` | Added multi-language support (**English** default, **Hindi**, **Odia**) to the WhatsApp Chatbot with a header language switcher and localized chats, quick replies, status badges, and simulator info. |
| 2026-12-09 | `src/app/dashboard/page.tsx` | Fixed the dashboard `Refresh` button to bypass HTTP cache (`cache: "no-store"`), force-refetch active queries (`refetchQueries`), and display spin + `"Refreshing..."` feedback. |
| 2026-12-09 | `src/app/api/whatsapp/reminder/route.ts`, `src/app/dashboard/_components/AnalyticsOverviewTab.tsx`, `src/app/dashboard/page.tsx`, `src/components/WhatsAppBotWidget.tsx` | Added **WhatsApp Overdue Reminder Broadcast**: `Send Reminder` / `Remind` buttons on priority follow-ups & unpaid tax assessments plus `Broadcast Overdue` to push official trilingual (`en`/`hi`/`or`) overdue notices directly into citizens' WhatsApp chats with a `View in WhatsApp` toast action. |
| 2026-12-09 | `src/lib/dashboard-i18n.ts`, `src/app/dashboard/page.tsx`, `src/app/dashboard/_components/AnalyticsOverviewTab.tsx`, `src/components/WhatsAppBotWidget.tsx` | Added a **Dashboard Language Dropdown** (`English` default, `हिंदी (Hindi)`, `ଓଡ଼ିଆ (Odia)`) positioned between the command center heading and the `WhatsApp Simulator` button, translating the full dashboard (sidebar, header, KPIs, analytics, tabs) and syncing with `WhatsAppBotWidget`. |
| 2026-12-09 | `src/app/globals.css`, `src/components/Skeleton.tsx`, `src/app/dashboard/page.tsx`, `src/app/dashboard/profile/page.tsx`, `AnalyticsOverviewTab.tsx`, `CloudinaryVaultTab.tsx`, `WhatsAppBotWidget.tsx` | Added responsive smooth shimmer skeleton loaders (`.skeleton-shimmer`) across the dashboard shell, KPI cards, analytics charts/tables, Tax Assessments, Property & Shops, Receipts & Invoices, Officer Profile, Cloudinary Vault, and WhatsApp Simulator chat history. |
| 2026-12-09 | `src/app/dashboard/collectors/page.tsx`, `src/app/api/officers/route.ts`, `src/app/api/officers/[id]/route.ts`, `src/app/dashboard/page.tsx` | Added Admin-only **Tax Collector Management** page (`/dashboard/collectors`) to register new tax collectors, assign single or multiple wards (`WardMultiSelector`), and edit collector names, ward assignments, and active status, with a `Tax Collectors` sidebar link for `ADMIN` officers. |
| 2026-12-09 | `src/components/Skeleton.tsx`, `src/app/dashboard/collectors/page.tsx`, `src/app/dashboard/profile/page.tsx` | Added `CollectorsPageSkeleton` (3-card summary strip, search toolbar, responsive mobile cards & desktop table) to `/dashboard/collectors` alongside `ProfilePageSkeleton` on `/dashboard/profile`. |
| 2026-12-09 | `src/app/api/officers/[id]/route.ts`, `src/app/dashboard/collectors/page.tsx` | Added Admin password reset/update in the Edit Tax Collector modal (`PATCH`) and confirmed collector registration deletion (`DELETE` with `Confirm Delete` modal preserving historical payments/invoices). |
| 2026-12-09 | `src/app/dashboard/types.ts`, `src/app/dashboard/page.tsx` | Surfaced `dueDate` (with sortable `Due & Dates` column and live `Overdue by X days` / `Due in X days` urgency badges), `createdAt` (Issued), `updatedAt` (Last Updated), and `payment.paidAt` (Settled Date) cleanly across Mobile Cards, Desktop Table, and Grid Cards in `Tax Assessments`. |
| 2026-12-09 | `src/app/dashboard/page.tsx`, `src/components/WhatsAppBotWidget.tsx` | Made the `Send Reminder` / `Broadcast Overdue` confirmation banner a viewport-pinned floating toast (`fixed bottom-5`) so it stays visible while scrolled down to Priority Follow-Ups, and added `refreshTrigger` so an open WhatsApp Simulator reloads immediately when a reminder is sent. |
| 2026-12-09 | `src/lib/ward-scope.ts`, `src/app/api/*`, `src/app/dashboard/page.tsx` | Enforced **Admin vs. Tax Collector Ward Hierarchy**: `ADMIN` sees all wards, while `TAX_COLLECTOR` sees and operates exclusively on data, analytics, properties, invoices, reminders, and counter collections for their assigned ward(s), with a `Ward:` scope pill in the header. |
| 2026-12-09 | `src/components/DashboardSidebarShell.tsx`, `src/app/dashboard/profile/page.tsx`, `src/app/dashboard/collectors/page.tsx`, `src/app/dashboard/page.tsx` | Added the shared collapsible + hover-to-expand sidebar and mobile drawer to both `/dashboard/profile` and `/dashboard/collectors`, removed `Back to Dashboard` buttons, and wired `/dashboard?tab=...` navigation. |
| 2026-12-09 | `src/app/dashboard/page.tsx`, `src/components/DashboardSidebarShell.tsx` | Fixed multi-ward overflow in the desktop sidebar, mobile/tablet drawer profile cards (`min-w-0 flex-1` + `break-words`), and header `Ward:` pill (`truncate`) across mobile, tablet, and laptop viewports. |
| 2026-12-09 | `src/app/dashboard/collectors/page.tsx`, `src/app/dashboard/profile/page.tsx`, `src/app/api/officers/route.ts` | Removed unused `AUDITOR` role fields and dropdown options so the portal cleanly focuses on `ADMIN` and `TAX_COLLECTOR` roles. |
