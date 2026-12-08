# CivicTax — Standard UI Documentation

> **Auto-Sync Rule:** Whenever any UI component, page, modal, layout, style, or design token is modified in this project, **update this document** and append an entry to the [UI Change Log](#9-ui-change-log) at the bottom.
> **Design System Source:** [`design-system/civictax/MASTER.md`](./design-system/civictax/MASTER.md)

---

## 1. UI Tech Stack & Styling Architecture

| Layer | Technology / Source | Notes |
|---|---|---|
| Framework | Next.js 15 (App Router) | Client & server components under `src/app/` |
| Styling | Tailwind CSS v4 (`@import "tailwindcss"`) | Configured in `src/app/globals.css` with `@theme inline` |
| Typography | `IBM_Plex_Sans` (400, 500, 600, 700) & `IBM_Plex_Mono` (400–700) | Loaded via `next/font/google` in `src/app/layout.tsx` |
| Icons | `lucide-react` | Standard SVG icons across all UI; no emojis as structural icons |
| Motion | `framer-motion` | Page/header entrances, modal transitions (`InvoiceModal`), simulator drawer; wrapped in `MotionConfig reducedMotion="user"` |
| 3D Visualization | `three` (`CivicScene3D.tsx`) | WebGL 3D architectural ward buildings colored by live collection status |
| Data Fetching | `@tanstack/react-query` (`QueryProvider.tsx`) | Live polling (`4000ms` on invoices, `staleTime: 2500ms`) & cache invalidation across dashboard tabs |

---

## 2. Design Tokens & Global CSS (`src/app/globals.css` & `MASTER.md`)

### 2.1 Color Palette (Light Executive Civic)

| Role | Hex | CSS Variable | Usage |
|---|---|---|---|
| Primary (Civic Emerald) | `#047857` | `--color-primary` | Primary CTAs, brand badge, active nav accents |
| Primary Hover | `#065F46` | `--color-primary-hover` | Hover state for primary buttons |
| Secondary (Trust Blue) | `#1D4ED8` | `--color-secondary` | Enquiry badges, secondary highlights |
| Accent / WhatsApp Live | `#059669` | `--color-accent` | Focus rings, WhatsApp live indicators |
| Background Canvas | `#F8FAFC` | `--background` | App canvas (`bg-slate-50`) |
| Foreground Ink | `#0F172A` | `--foreground` | Primary text (`text-slate-900`) |
| Card Surface | `#FFFFFF` | `--color-card` | Cards, sidebar, modals |
| Muted Surface | `#F1F5F9` | `--color-muted` | Subtle containers, table headers, scrollbar track |
| Muted Foreground | `#475569` | `--color-muted-foreground` | Secondary labels (`text-slate-600`) |
| Hairline Border | `#E2E8F0` | `--color-border` | Card/table/header dividers (`border-slate-200`) |
| Warning / Overdue | `#D97706` | `--color-warning` | Overdue tax status & alerts |
| Destructive | `#DC2626` | `--color-destructive` | Errors, destructive actions |

### 2.2 Global Utility & Accessibility Rules

- **Tabular Numerics**: `.tabular-nums` (`font-variant-numeric: tabular-nums`) applied to all currency (`₹`), assessment IDs, invoice/receipt numbers, and KPI counters.
- **Smooth Scrolling**: `scroll-behavior: smooth` and `-webkit-overflow-scrolling: touch` applied globally to `html`, `body`, and all `.overflow-y-auto` / `.overflow-x-auto` / `.overflow-auto` containers (respecting `prefers-reduced-motion`).
- **Interactive Cursors**: `button:not(:disabled)`, `[role="button"]:not([aria-disabled="true"])`, `a[href]` enforce `cursor: pointer`.
- **Custom Scrollbar**: `6px` width/height, `#f1f5f9` track, `#cbd5e1` rounded thumb (`#94a3b8` on hover).
- **Print Styles (`@media print` & `@page`)**: Configured for `A4 portrait` (`12mm` margin). Hides everything except `#printable-invoice-card` (`.no-print` elements hidden) so `InvoiceModal` prints as a clean 1-page official receipt.
- **Responsive Breakpoints**: Designed for `375px` (mobile cards + slide-over drawer), `768px` (`md:` tables), `1024px` (`lg:` persistent sidebar), and `1440px` (`max-w-7xl` container).

---

## 3. Application Routes & Pages

### 3.1 Root Layout (`src/app/layout.tsx`)
- **Component**: `RootLayout`
- **Fonts**: Loads `IBM_Plex_Sans` (`--font-ibm-plex-sans`) and `IBM_Plex_Mono` (`--font-ibm-plex-mono`) on `<html>`.
- **Body Styling**: `min-h-screen bg-slate-50 font-sans text-slate-900 antialiased selection:bg-emerald-600/15 selection:text-emerald-950`.
- **Providers**: Wraps `{children}` in `<QueryProvider>`.

### 3.2 `/` — Officer Sign-In Portal (`src/app/page.tsx`)
- **Component**: `OfficerLoginPage`
- **Access**: Public entry point exclusively for Municipality Officers (Citizens have no web portal login; they interact via WhatsApp).
- **Layout**:
  - Top institutional header with `CT` brand badge (`bg-emerald-700`), title (`CivicTax Municipal Command Center`), and status pills (`WhatsApp Citizen Sync`, `Authorized Officers Only`).
  - **Left Column (`lg:col-span-7`)**: Architecture overview, 3 capability summary cards (`Property & Shop Ledger`, `WhatsApp Inbox & Enquiries`, `Receipts & Cloudinary`), and WhatsApp citizen self-service flow summary.
  - **Right Column (`lg:col-span-5`)**: Officer authentication card posting to `POST /api/auth/login` with email/password inputs, show/hide password toggle (`Eye` / `EyeOff`), error alert banner, and quick-fill demo officer account buttons (`Officer@123`). Redirects to `/dashboard` on success.

### 3.3 `/dashboard` — Municipality Officer Command Center (`src/app/dashboard/page.tsx`)
- **Component**: `OfficerDashboardPage` (JWT-protected via `src/middleware.ts`).
- **Shell Layout**:
  - **Desktop Sidebar (`lg:flex`)**: Sticky in-flow collapsible (`268px` expanded / `76px` collapsed) via edge chevron toggle with **hover-to-expand** when collapsed (smoothly widens in-flow to `268px` so main content adjusts alongside it with zero overlap), `CT` brand header (`CivicTax Portal` / `Municipal Officer Desk`), 5 `Command Modules` navigation buttons (`Data Analytics`, `Tax Assessments`, `Property & Shops`, `Receipts & Invoices`, `Cloudinary Vault`) featuring emerald-tinted hover states (`hover:bg-emerald-50/60`, subtle icon scale & label shift), clickable officer profile card linking to `/dashboard/profile`, and Sign Out button.
  - **Mobile/Tablet Drawer (`< lg`)**: Slide-over navigation drawer triggered from the sticky top bar.
  - **Sticky Top Bar**: Responsive executive header (`md:flex-row md:items-center md:justify-between`) with:
    - **Mobile (`< md`)**: Top bar with drawer menu button, `Municipality Officer Command Center` title, and top-right `Refresh` + `Logout` icon buttons; plus a balanced `grid-cols-2` primary action bar (`WhatsApp Sim` + `Add Tax`).
    - **Tablet & Desktop (`md+`)**: Clean single-row header with `Municipality Officer Command Center` title and right-hand action bar (`WhatsApp Simulator`, `Add Tax`, `Refresh`, and `md`-only `Logout`).
  - **4-Card KPI Strip (`grid-cols-2 xl:grid-cols-4`, rendered on `analytics` tab only, all 4 cards clickable)**:
    1. `Pending / Overdue`: `₹` total due (amber-700) + unpaid bill count; clicking opens `Tax Assessments` filtered to `OVERDUE` (or `PENDING`).
    2. `Revenue Collected`: `₹` total paid (emerald-700) + settled invoice count; clicking opens `Receipts & Invoices`.
    3. `WhatsApp Paid`: `₹` collected via WhatsApp self-service sync (emerald-50/70 highlight card); clicking opens the `Citizen WhatsApp Simulator`.
    4. `Total Tax Bills`: Clicking resets filters and opens `Tax Assessments`; displays total tax bills (`settled • due`).

### 3.4 `/dashboard/profile` — Municipality Officer Profile (`src/app/dashboard/profile/page.tsx`)
- **Component**: `OfficerProfilePage` (JWT-protected via `src/middleware.ts`).
- **Layout**:
  - Sticky top bar with `Back to Dashboard` link, `Municipality Officer Profile` title, and `Sign Out` button.
  - Profile hero card displaying officer avatar, name, `Active Officer` badge, `employeeId • role`, `Assigned Ward`, and `Open Command Center` CTA.
  - 2-column details grid: **Account & Jurisdiction** (`Employee ID`, `Official Email`, `Ward Jurisdiction`, `Portal Role`) and **Role Permissions & Security** (`ADMIN` / `TAX_COLLECTOR` / `AUDITOR` scope + active HTTP-only JWT session status).

### 3.5 `404` — Not Found (`src/app/not-found.tsx`)
- **Component**: `NotFound`
- **Layout**: Centered card (`max-w-md`) with `Landmark` icon (`bg-emerald-50 text-emerald-700`), `HTTP 404` mono label, `Municipal Page Not Found` heading, and `Back to Officer Portal` link to `/`.

---

## 4. Shared UI Components (`src/components/`)

### 4.1 `CivicScene3D` (`src/components/CivicScene3D.tsx`)
- **Purpose**: Interactive Three.js WebGL 3D architectural ward visualization colored by real-time tax collection status.
- **Props**:
  - `taxes?: TaxBlockVisual[]` (`{ category: string; status: string }[]`)
  - `compact?: boolean` (sets height to `h-[240px]` vs `h-[340px] md:h-[380px]`)
- **Visual & Interaction Details**:
  - Perspective camera (`fov: 45`), fog (`0xf1f5f9`), studio lighting (`AmbientLight` + 2 `DirectionalLight`s), architectural `GridHelper` (`16x24`).
  - Renders 4 category buildings (`PROPERTY_TAX`, `SHOP_RENT_TAX`, `WATER_TAX`, `TRADE_LICENSE`) with white wireframe `EdgesGeometry` outlines.
  - **Status Colors**: `PAID` -> `#10b981` (`0x10b981`), `OVERDUE` -> `#f59e0b` (`0xf59e0b`), `PENDING` / default -> `#0284c7` (`0x0284c7`).
  - Subtle idle bobbing + pointer-move parallax tilt; cleans up animation frame, resize listener, and WebGL renderer on unmount.

### 4.2 `AnalyticsPieChart` (`src/components/AnalyticsPieChart.tsx`)
- **Purpose**: Accessible SVG donut chart with interactive hover/focus segment highlighting and tabular legend fallback.
- **Props**:
  - `title: string`, `subtitle?: string`
  - `slices: PieSlice[]` (`{ label: string; value: number; color: string }[]`)
  - `centerLabel?: string` (default `"Total"`), `centerValue?: string` (default `₹total`)
- **Visual & Interaction Details**:
  - `180x180` SVG donut (`radius = 72`, `strokeWidth = 26`, expands to `30` on hover/focus); empty state renders `#e2e8f0` ring.
  - Top-right pill shows `{slices.length} segments`.
  - Center overlay shows default total or hovered slice label + percentage.
  - Keyboard-focusable legend buttons (`focus-visible:ring-2 focus-visible:ring-emerald-600`) display color dot, label, `₹` value, and `(%)`.

### 4.3 `InvoiceModal` (`src/components/InvoiceModal.tsx`)
- **Purpose**: Official printable 1-page Municipal Invoice, Receipt & Acknowledgement modal.
- **Props**:
  - `invoice: InvoiceModalData | null` (includes `citizenName`, `citizenId`, `citizenPhone`, `parcelOrShopNo`, `wardNo`, `assessmentId`, `taxTitle`, `category`, `location`, `financialYear`, `baseAmount`, `penaltyAmount`, `totalAmount`, `channel`, `transactionRef`, `invoiceNumber`, `acknowledgementNumber`, `receiptNumber`, `paidAt`)
  - `onClose: () => void`
- **Visual & Interaction Details**:
  - Framer Motion `AnimatePresence` backdrop (`bg-slate-900/50 backdrop-blur-xs`) and spring-animated card (`#printable-invoice-card`, `max-w-xl`).
  - Header with department label and `.no-print` close button (`X`).
  - Metadata grid (`sm:grid-cols-2`) highlighting `Invoice Number` (emerald-700), `Acknowledgement ID` (sky-700), `Receipt Number` (amber-700), `Payment Channel` pill (`MessageCircle` for `WHATSAPP`, `Landmark` for counter), Citizen details, and Property/Shop unit.
  - Amount breakdown (`Base Tax`, `Late Penalty`, `Total Paid` in emerald-600) + `Transaction Ref` & timestamp.
  - Footer with `ShieldCheck` audit badge and `.no-print` `Print / Save PDF` button (`window.print()`).

### 4.4 `WhatsAppBotWidget` (`src/components/WhatsAppBotWidget.tsx`)
- **Purpose**: Built-in Officer WhatsApp Citizen Simulator (floating button + slide-up chat drawer) that syncs live with citizen dues and triggers dashboard query refreshes on payment.
- **Props**:
  - `defaultPhone?: string`
  - `onPaymentSuccess?: () => void`
  - `open?: boolean`, `onOpenChange?: (open: boolean) => void`
  - `hideFloatingButton?: boolean`
- **Visual & Interaction Details**:
  - Floating bottom-right trigger (`bg-emerald-700 rounded-full`) when closed and not hidden.
  - Drawer (`aria-label="Citizen WhatsApp Simulator"`) renders **full-screen (`inset-0 h-[100dvh] w-full`) on mobile (`< 640px`)** with dragging completely disabled; on tablet & laptop (`>= 640px`), renders as a draggable floating window (`sm:h-[580px] sm:w-[400px]`) with `Minimise` / `Restore` toggle (`Minus` when expanded, `Maximize2` when minimized, `sm:w-[340px]` compact header bar); `Refresh` button (`handleRefreshSimulator`) refetches citizens + chat history (`cache: "no-store"`) with spin indicator; `min-w-0 flex-1` header & citizen selector so buttons never clip; automatically closes when opening the `Add Tax` modal.
  - Phone selector/input (`placeholder="+9198..."`) with quick citizen presets and `Sync` action.
  - Message stream distinguishing `USER` vs `BOT` bubbles, inline status badge parsing (`[OVERDUE]` amber, `[PENDING]` sky, `[PAID]` emerald), and embedded invoice summary cards.
  - Quick-reply chips (`Hi / Sync Citizen Dues`, `View Taxes & Dues`, `View & Pay`, `Submit Enquiry`) and message input (`placeholder="Type 'view taxes', 'pay 1', 'enquiry'..."`).

### 4.5 `Pagination` (`src/components/Pagination.tsx`)
- **Purpose**: Reusable pagination bar for tables and card lists.
- **Props**: `page: number`, `totalPages: number`, `total: number`, `limit: number`, `onPageChange: (nextPage: number) => void`.
- **Visual & Interaction Details**: Returns `null` when `total === 0`. Renders `Showing X–Y of Z records`, `Prev` button, `Page X / Y` mono indicator, and `Next` button with disabled states at bounds.

### 4.6 `QueryProvider` (`src/components/QueryProvider.tsx`)
- **Purpose**: Root client provider configuring TanStack React Query (`staleTime: 2500`, `retry: 1`, `refetchOnWindowFocus: true`) and Framer Motion (`MotionConfig reducedMotion="user"`).

---

## 5. Dashboard Tab Components (`src/app/dashboard/_components/` & Inline Tabs)

### 5.1 `AnalyticsOverviewTab` (`src/app/dashboard/_components/AnalyticsOverviewTab.tsx`)
- **Props**: `analytics: AnalyticsData | undefined`, `taxes: TaxRecordItem[]`, `onOpenTaxes: () => void`, `onDrillDownTaxes?: (filters: TaxDrillDownFilters) => void`, `onCollect: (taxRecordId: string) => void`, `collectPending: boolean`.
- **Sections**:
  - **Loading State**: 2-column `animate-pulse` skeleton cards when `analytics` is undefined.
  - **Header Row**: Title (`Revenue Analytics & Collector Review`), subtitle hidden on mobile (`hidden md:block`), and `Open Tax Assessments` button.
  - **Row 1 — High-Contrast Collection Rate & Category Recovery Grid (`lg:grid-cols-12`)**:
    - Left (`lg:col-span-5`): Overall Collection Rate `%` with high-contrast progress bar (`bg-emerald-700`), 2×2 interactive ledger breakdown (`Total Billed`, `Collected`, `Pending Dues`, `Overdue Arrears` — each clicking straight into `Tax Assessments` filtered by that status), and `Settlement Channel Split` (`WhatsApp Citizen Pay` vs `Officer Counter` txns & `₹` totals).
    - Right (`lg:col-span-7`): `Revenue by Tax Category` interactive recovery cards (`PROPERTY_TAX`, `SHOP_RENT_TAX`, `WATER_TAX`, `TRADE_LICENSE`) with `%` badge and one-click category drill-down into `Tax Assessments`.
  - **Row 2 — Pie Diagrams (`lg:grid-cols-2`)**: Two `AnalyticsPieChart` instances (`Tax Distribution by Category` and `Collection Status & Channel Split`).
  - **Row 3 — Ward Performance & Priority Follow-Ups (`lg:grid-cols-12`)**:
    - Left (`lg:col-span-6`): `Ward-Wise Collection Summary` high-contrast table (`Ward` with overdue count pill, `Units`, `Collected`, `Due`, `Rate`); clicking any ward row drills down into `Tax Assessments` filtered by `wardNo`.
    - Right (`lg:col-span-6`): `Priority Follow-Up Accounts (Overdue & High Value)` cards with status pill (`AlertTriangle` / `Clock`), `₹` amount, `Inspect` drill-down button (`search: assessmentId`), and quick `Collect` counter payment button.

### 5.2 `CloudinaryVaultTab` (`src/app/dashboard/_components/CloudinaryVaultTab.tsx`)
- **Props**: None (self-contained React Query `["cloudinary-vault"]` via `/api/upload`).
- **Sections**:
  - **Header**: `Cloudinary Municipal Media Vault` title and description.
  - **Upload Card (`lg:col-span-5`)**: Optional `Document Title` input, `Asset Category` select (`PROPERTY_DEED`, `SHOP_INSPECTION`, `TAX_NOTICE`, `RECEIPT_ARCHIVE`), error alert, dashed drag/click file dropzone (`POST /api/upload`), and latest upload confirmation banner (with `Simulated Fallback` badge if applicable).
  - **Stored Assets List (`lg:col-span-7`)**: Lists uploaded documents with category tag, file size (`KB`), uploader officer name, `Copy URL` button (with `Copied` feedback), and `Open` external link.

### 5.3 `EditTaxModal` (`src/app/dashboard/_components/EditTaxModal.tsx`)
- **Props**: `tax: TaxRecordItem | null`, `onClose: () => void`.
- **UI Elements**:
  - Modal dialog (`role="dialog"`, `aria-modal="true"`, `aria-labelledby="edit-tax-modal-title"`), `max-w-lg`.
  - Displays `Update Assessment {tax.assessmentId}` + citizen & property context.
  - Form (`PATCH /api/taxes/[id]`): `Assessment Title`, `Billing Status` (`PENDING` | `OVERDUE`), `Base Amount (INR)`, `Late Penalty (INR)`, `Officer Rebate / Waiver (INR)`, live-computed `Updated Payable Total` banner (`base + penalty - rebate`), `Cancel`, and `Save Changes & Sync` submit button.

### 5.4 Inline Dashboard Tabs & Modals (`src/app/dashboard/page.tsx`)
- **Tab `taxes` (`Tax Assessments`)**: Search bar + List/Grid toggle on the first row, unified Category & Status filter dropdown (`<optgroup>` for `By Category` and `By Status`), responsive mobile cards + `min-w-[780px]` desktop table, Counter Payment collection button, `EditTaxModal` trigger, `InvoiceModal` view for paid bills, `Pagination`.
- **Tab `properties` (`Property & Shops`)**: Searchable Property & Shop Registry (`parcelOrShopNo`, `wardNo`, `zone`, `usageType`, `areaSqFt`, owner info, linked tax records), mobile cards + `min-w-[720px]` desktop table, `Pagination`.
- **Tab `invoices` (`Receipts & Invoices`)**: Settled payment & invoice ledger (`INV-...`, `ACK-...`, `RCP-...`, channel badge, amount, date), `min-w-[820px]` desktop table, opens `InvoiceModal` for A4 print, `Pagination`.
- **Add Tax Assessment Modal (`showAddModal`)**: Inline modal (`aria-labelledby="add-tax-modal-title"`) to create a new `TaxRecord` for an existing citizen/property.

---

## 6. TypeScript UI Data Contracts (`src/app/dashboard/types.ts`)

Key interfaces consumed by dashboard views: `OfficerProfile`, `CitizenInfo`, `PropertyInfo`, `TaxRecordItem`, `InvoiceRecord`, `PaginationMeta`, `AnalyticsData`.

---

## 7. Quick Component File Index

| File | Exported Component |
|---|---|
| `src/app/layout.tsx` | `RootLayout` |
| `src/app/page.tsx` | `OfficerLoginPage` |
| `src/app/not-found.tsx` | `NotFound` |
| `src/app/dashboard/page.tsx` | `OfficerDashboardPage` |
| `src/app/dashboard/profile/page.tsx` | `OfficerProfilePage` |
| `src/app/dashboard/_components/AnalyticsOverviewTab.tsx` | `AnalyticsOverviewTab` |
| `src/app/dashboard/_components/CloudinaryVaultTab.tsx` | `CloudinaryVaultTab` |
| `src/app/dashboard/_components/EditTaxModal.tsx` | `EditTaxModal` |
| `src/components/CivicScene3D.tsx` | `CivicScene3D` |
| `src/components/AnalyticsPieChart.tsx` | `AnalyticsPieChart` |
| `src/components/InvoiceModal.tsx` | `InvoiceModal` |
| `src/components/WhatsAppBotWidget.tsx` | `WhatsAppBotWidget` |
| `src/components/Pagination.tsx` | `Pagination` |
| `src/components/QueryProvider.tsx` | `QueryProvider` |

---

## 8. Maintenance Workflow

- Any UI change in `src/app/**`, `src/components/**`, `src/app/globals.css`, or `design-system/**` is governed by [`.agent/rules/ui-documentation.md`](../.agent/rules/ui-documentation.md), which requires updating this document and appending to Section 9.

---

## 9. UI Change Log

| Date | Scope / Files Changed | Summary of UI Update |
|---|---|---|
| 2026-12-08 | Initial baseline (`UI_DOCUMENTATION.md`) | Documented complete CivicTax UI architecture, design tokens, routes (`/`, `/dashboard`, `404`), all shared & dashboard components, props, modals, and styling contracts. |
| 2026-12-08 | `src/app/dashboard/page.tsx` | Refined Sticky Top Bar header layout: removed awkward `truncate` clipping, separated mobile officer role pill, added structured responsive subtitle with live emerald indicator and `md:` horizontal alignment. |
| 2026-12-08 | `src/app/dashboard/page.tsx` | Redesigned mobile (`< md`) Sticky Top Bar: pinned `Refresh` & `Logout` icons to top-right alongside menu/title (eliminating orphaned Logout row), added compact bordered channel info strip, and aligned `WhatsApp Sim` + `Add Tax` into a balanced 2-column grid. |
| 2026-12-08 | `src/app/dashboard/page.tsx` | Removed the inline officer name/role pill (`officer.name · officer.role`) from the mobile Sticky Top Bar for a cleaner header. |
| 2026-12-08 | `src/app/dashboard/page.tsx` | Kept Desktop Sidebar collapsible (`268px` / `76px` via chevron toggle) and enhanced `Command Modules` buttons with emerald-tinted hover states, subtle icon/label micro-interactions, collapsed enquiry badge dot, and floating dark-slate hover tooltips when collapsed. |
| 2026-12-08 | `src/app/dashboard/page.tsx` | Removed the `"Citizens submit payments & enquiries via WhatsApp | Officers manage updates here"` subtitle and mobile info strip from all views. |
| 2026-12-08 | `src/components/WhatsAppBotWidget.tsx`, `src/app/dashboard/page.tsx` | Fixed `WhatsAppBotWidget` header/selector/input flex shrinking (`min-w-0`) so the `X` close button never clips on mobile, and auto-closed the WhatsApp Simulator when opening the `Add Tax` modal. |
| 2026-12-08 | `src/app/dashboard/_components/AnalyticsOverviewTab.tsx` | Hid the `"Real-time breakdown across Citizen WhatsApp settlements, Officer Counter collections, ward performance, and active enquiries."` subtitle on mobile (`hidden md:block`). |
| 2026-12-08 | `src/app/dashboard/_components/AnalyticsOverviewTab.tsx` | Aligned `WhatsApp Inbox` and `Open Tax Assessments` buttons into a full-width `grid-cols-2` bar on mobile (`sm:flex sm:w-auto` on `sm+`). |
| 2026-12-08 | `src/app/dashboard/page.tsx` | Combined collapsible desktop sidebar (`268px` / `76px` via chevron toggle) with hover-to-expand overlay (`shadow-xl`, zero layout shift) when collapsed, retaining Command Modules hover effects. |
| 2026-12-08 | `src/app/dashboard/page.tsx` | Changed hover-expanded desktop sidebar to sticky in-flow (`sticky top-0 shrink-0`) so hovering adjusts/pushes main dashboard content cleanly instead of overlapping headings and cards. |
| 2026-12-08 | `src/app/dashboard/page.tsx` | Bound the desktop sidebar collapse/expand chevron button (`ChevronLeft` / `ChevronRight`, `aria-label`, and click action) to `isSidebarExpanded` so hovering auto-updates the button state. |
| 2026-12-08 | `src/components/WhatsAppBotWidget.tsx` | Enabled viewport-constrained dragging via the simulator header (`useDragControls`) exclusively on tablet & laptop viewports (`>= 640px`), keeping mobile docked. |
| 2026-12-08 | `src/components/WhatsAppBotWidget.tsx` | Added `Minimise`/`Maximise` controls exclusively on tablet/laptop (`hidden sm:flex`) with 3 fixed standard size ranges (`minimized`, `default`, `maximized`), mounted `dragConstraintsRef` unconditionally, and wired `Refresh` (`handleRefreshSimulator`) to refetch citizens + chat history (`cache: "no-store"`) with `animate-spin` feedback. |
| 2026-12-08 | `src/components/WhatsAppBotWidget.tsx` | Removed the `Maximise Simulator` button and `"maximized"` mode, retaining `Minimise` / `Restore` (`Minus`) on tablet & laptop. |
| 2026-12-08 | `src/components/WhatsAppBotWidget.tsx` | Styled the `LIVE` indicator pill in the simulator header in red (`bg-red-600 text-white`). |
| 2026-12-08 | `src/components/WhatsAppBotWidget.tsx` | Made the simulator full-screen (`inset-0 h-[100dvh] w-full`) on mobile (`< 640px`) with drag disabled/reset, and swapped the `Minus` minimise icon to `Maximize2` when minimized. |
| 2026-12-08 | `src/app/dashboard/_components/AnalyticsOverviewTab.tsx`, `src/app/dashboard/page.tsx` | Upgraded Data Analytics to a high-contrast grid with exact 2×2 ledger breakdown (`Total Billed`, `Collected`, `Pending Dues`, `Overdue Arrears`) and one-click drill-downs (`onDrillDownTaxes`) from status cards, category cards, ward rows, and priority follow-ups. |
| 2026-12-08 | `src/app/dashboard/_components/WhatsAppInboxTab.tsx` | Improved `Live Citizen WhatsApp Sessions` with color-coded `Bot State` badges, sanitized `Last Message` previews (`formatLastMessagePreview` + sender tag), and responsive mobile cards (`md:hidden`). |
| 2026-12-08 | `src/app/dashboard/_components/CloudinaryVaultTab.tsx` | Removed the internal `Cloudinary Active (angjrtu9 / civictax-municipal)` status pill from the Cloudinary Vault header. |
| 2026-12-08 | `src/app/api/enquiries/route.ts`, `src/app/dashboard/_components/WhatsAppInboxTab.tsx` | Excluded `CLOSED` enquiries from the default `All Active` view of `Incoming Citizen Enquiries (WhatsApp)` so closed tickets are automatically removed from the active queue (while remaining viewable via `Closed Archive`). |
| 2026-12-08 | `src/app/dashboard/page.tsx` | Replaced `bill(s)` and `invoice(s)` in KPI cards with proper singular/plural labels (`unpaid bill`/`unpaid bills`, `settled invoice`/`settled invoices`). |
| 2026-12-08 | `src/app/page.tsx` | Removed the `PostgreSQL ACID Ledger • Cloudinary Media Vault • JWT RBAC` badge and the `3D Municipal District Revenue Telemetry` (`CivicScene3D`) card from the Officer Sign-In page. |
| 2026-12-08 | `src/app/dashboard/page.tsx`, `AnalyticsOverviewTab.tsx`, `src/app/page.tsx` | Removed the `WhatsApp & Enquiries` tab (`WhatsAppInboxTab.tsx`) and all enquiry UI sections (`WhatsApp Inbox` button, `Citizen Enquiries & Bills` KPI card replaced with `Total Tax Bills`, and sign-in enquiry copy). |
| 2026-12-08 | `src/app/dashboard/page.tsx` | Scoped the 4-card KPI strip (`Pending / Overdue`, `Revenue Collected`, `WhatsApp Paid`, `Total Tax Bills`) exclusively to the `Data Analytics` tab (`activeTab === "analytics"`). |
| 2026-12-08 | `src/app/dashboard/profile/page.tsx`, `src/app/dashboard/page.tsx` | Created the `/dashboard/profile` Officer Profile page and made the desktop sidebar & mobile drawer officer profile cards clickable links redirecting to `/dashboard/profile`. |
| 2026-12-08 | `src/app/dashboard/page.tsx` | Made all 4 KPI cards clickable to redirect to their related views (`Pending / Overdue` -> `Tax Assessments` overdue/pending, `Revenue Collected` -> `Receipts & Invoices`, `WhatsApp Paid` -> `WhatsApp Simulator`, `Total Tax Bills` -> `Tax Assessments`). |
| 2026-12-08 | `src/app/dashboard/page.tsx` | Aligned Search and List/Grid toggle onto the same row on mobile view (`flex-1` search + `shrink-0` toggle) in both `Tax Assessments` (with `grid-cols-2` filters below on mobile) and `Property & Shops` toolbars. |
| 2026-12-08 | `src/app/dashboard/page.tsx` | Merged the `All Categories` and `All Statuses` dropdowns in `Tax Assessments` into a single grouped `<select>` (`All Categories & Statuses`, `By Category`, `By Status`). |
| 2026-12-08 | `src/app/dashboard/page.tsx` | Replaced the native `<select>` in `Tax Assessments` with a viewport-constrained custom React dropdown (`w-full` on mobile, `sm:w-64` on desktop) to prevent mobile overflow. |
| 2026-12-08 | `src/app/globals.css` | Enabled global smooth scrolling and touch momentum (`scroll-behavior: smooth`, `-webkit-overflow-scrolling: touch`) across `html`, `body`, and all scrollable containers. |
| 2026-12-08 | `src/app/api/whatsapp/chat/route.ts`, `src/components/WhatsAppBotWidget.tsx` | Fixed simulator `Refresh` button: updated `GET /api/whatsapp/chat` to return the latest 50 messages (`desc` + reverse) with `Cache-Control: no-store`, added cache-busting + smooth scroll-to-bottom + visible spin feedback on refresh, and updated simulator subtitle. |
