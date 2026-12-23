# Generalized Web UI Architecture & Design System (AI Blueprint)

A single-file, project-agnostic UI specification written for AI coding assistants and designers. Attach this file to any future web project and instruct the AI:

> *"Build the entire UI of this project strictly following `UI_DOCUMENTATION.md`. Replicate the color roles, typography, spacing, padding, margins, KPI cards, responsive layouts, page shells, loading states, and component behaviors described here—adapting only the brand name, primary brand color, domain copy, and data fields."*

---

## 1. Visual Philosophy & Tech Stack Defaults

- **Design Aesthetic**: Light, high-contrast executive dashboard aesthetic. Crisp white surfaces floating on a soft neutral slate canvas, defined by `1px` hairline borders and restrained shadows rather than heavy drop shadows or dark gradients.
- **Density & Scannability**: Balanced density—generous breathing room around sections and cards, compact internal spacing inside tables, badges, and metadata rows.
- **Numeric Precision**: Always render numbers, currencies, percentages, dates, and IDs with monospace font and `tabular-nums` so vertical columns align cleanly.
- **Mobile-First**: Every view must function cleanly at `375px` (mobile), `640px` (`sm`), `768px` (`md`), `1024px` (`lg`), `1280px` (`xl`), and `1440px+` with zero horizontal overflow.
- **Recommended Stack**: React / Next.js (App Router), Tailwind CSS, `IBM Plex Sans` + `IBM Plex Mono` fonts, crisp outline vector icons (e.g., `lucide-react`—never use emojis as structural UI icons), and subtle spring/fade animations respecting `prefers-reduced-motion`.

---

## 2. Color System & Semantic Roles

To re-theme for a new brand, change **only** the Brand tokens. Keep neutral surfaces and semantic status colors consistent to preserve `>= 4.5:1` contrast.

| Role | Default Color | Purpose |
|---|---|---|
| **Primary Brand** | `#047857` (emerald-700) | Primary buttons, brand logo mark, active progress fills, active icons |
| **Primary Hover** | `#065f46` (emerald-800) | Hover and active press states for primary buttons |
| **Accent / Focus** | `#059669` (emerald-600) | Focus rings (`2px`), live indicator accents |
| **Secondary / Info** | `#1d4ed8` (blue-700) | Informational links, secondary charts, neutral highlights |
| **Page Canvas** | `#f8fafc` (slate-50) | Main viewport background behind all cards |
| **Card Surface** | `#ffffff` (white) | Cards, sidebar, sticky header, modals, inputs, dropdown popovers |
| **Muted Surface** | `#f1f5f9` (slate-100) | Table header row, progress tracks, secondary chips, scrollbar track |
| **Hairline Border** | `#e2e8f0` (slate-200) | `1px` borders on cards, dividers, inputs, and table rows |
| **Primary Text** | `#0f172a` (slate-900) | Headings, primary labels, table values, KPI numbers |
| **Secondary Text** | `#475569` (slate-600) | Subtitles, metadata, table headers, helper descriptions |
| **Subtle Text** | `#64748b` (slate-500) | Section kickers, placeholders, timestamps |
| **Success State** | Text `#065f46` / Bg `#ecfdf5` / Border `#a7f3d0` | Paid, completed, active, approved states |
| **Pending / Info State** | Text `#0c4a6e` / Bg `#f0f9ff` / Border `#bae6fd` | Pending, scheduled, in-progress states |
| **Warning / Overdue State** | Text `#78350f` / Bg `#fffbeb` / Border `#fcd34d` | Overdue, attention needed, warning alerts |
| **Destructive / Error State** | Text `#9f1239` / Bg `#fff1f2` / Border `#fecdd3` | Delete actions, sign-out button, validation errors |
| **Live Badge** | Text `#ffffff` / Bg `#dc2626` | Real-time status badge with pulsing white dot |

---

## 3. Typography System

- **Font Pairing**:
  - **UI / Headings / Body**: `IBM Plex Sans` (weights `400`, `500`, `600`, `700`).
  - **Data / IDs / Currency / Dates / Counters**: `IBM Plex Mono` (weights `400–700`) with `tabular-nums`.

| Text Element | Font | Size (Mobile → Desktop) | Weight | Styling Notes |
|---|---|---|---|---|
| **Hero Headline** | Sans | `24px → 36px` | `700` | Tight tracking, tight line-height |
| **Page Title (`h1`)** | Sans | `15px → 18px` | `700` | Tight tracking, single-line truncate |
| **Section Heading (`h2`)** | Sans | `16px` | `700` | Tight tracking |
| **Card Title (`h3`)** | Sans | `14px` | `700` | Snug line-height, high contrast |
| **KPI Primary Metric** | Mono | `20px → 24px` (`30px` in hero analytics card) | `700` | `tabular-nums`, tight line-height |
| **Sub-Stat / Ledger Value** | Mono | `14px → 16px` | `700` | `tabular-nums` |
| **Body Copy** | Sans | `14px` | `400–500` | Relaxed line-height |
| **Sidebar Nav Item** | Sans | `13px` | `600` | Single-line, `whitespace-nowrap` |
| **Buttons / Table Cells / Meta** | Sans | `12px` | `500–600` | Compact, scannable |
| **Section Kicker / Label** | Sans | `10px → 11px` | `700` | Uppercase, wide letter-spacing |
| **Status Badges / Pills** | Sans / Mono | `10px → 11px` | `600–700` | Single-line pill, `leading-none` |

### Overflow & Wrapping Instructions
- Always place `min-w-0` on flex children that contain text so truncation works reliably.
- Truncate single-line titles, emails, and IDs with ellipsis.
- Allow multi-value metadata (such as comma-separated roles, wards, or tags) to wrap naturally with snug line-height so text never overflows card borders on any screen width.

---

## 4. Spacing, Padding & Margin Rules

Use a strict **`4px` base spacing grid**. Prefer flex/grid `gap` and vertical stack spacing (`space-y`) over ad-hoc margins between sibling elements.

### 4.1 Region Padding & Width Matrix

| UI Region | Mobile (`< 640px`) | Tablet (`640–1023px`) | Desktop (`1024px+`) | Width Behavior |
|---|---|---|---|---|
| **Main Workspace (Sidebar Expanded)** | `16px` horizontal, `16px` vertical | `24px` horizontal, `24px` vertical | `32px` horizontal, `24px` vertical | Centered, `max-width: 1280px` |
| **Main Workspace (Sidebar Collapsed)** | `16px` horizontal, `16px` vertical | `14px` horizontal, `24px` vertical | `16px` horizontal, `24px` vertical | Full fluid width (no max-width cap) |
| **Sticky Top Header** | `16px` horizontal, `14px` vertical | `24px` horizontal, `14px` vertical | `32px` horizontal, `14px` vertical | Tightens to `14–16px` when sidebar collapses |
| **Desktop Sidebar (Expanded)** | Hidden (uses drawer) | Hidden (uses drawer) | `268px` wide, `16px` horizontal, `20px` vertical | Sticky full viewport height |
| **Desktop Sidebar (Collapsed)** | Hidden (uses drawer) | Hidden (uses drawer) | `76px` wide, `10px` horizontal, `20px` vertical | Sticky full viewport height |
| **Mobile Slide-Over Drawer** | `288px` wide, `16px` horizontal, `20px` vertical | Same as mobile | Hidden | Full viewport height |
| **Standard Content Card** | `16px` all sides | `20px` all sides | `20px` all sides | Fills grid cell |
| **KPI Card** | `14px` all sides | `20px` all sides | `20px` all sides | Equal height per row |
| **Nested Sub-Stat Box (2×2)** | `12px` all sides | `12px` all sides | `12px` all sides | Compact inner tile |
| **Search / Filter Toolbar** | `14px` all sides | `14px` all sides | `14px` all sides | Single card bar above lists |
| **Table Header Cell** | — (uses cards) | `16px` horizontal, `12px` vertical | `16px` horizontal, `12px` vertical | Full row height |
| **Table Body Cell** | — (uses cards) | `16px` horizontal, `14px` vertical | `16px` horizontal, `14px` vertical | Vertical center aligned |
| **Auth / Login Card** | `20px` all sides | `24px` all sides | `24px` all sides | Right column card |
| **Modal Backdrop Outer Pad** | `16px` | `24px` | `24px` | Keeps modal off screen edges |
| **Modal Dialog Inner Pad** | `20px` | `24px` | `24px` | Max width `512px` (`max-w-lg`) |
| **Pagination Bar** | `16px` horizontal, `12px` vertical | Same | Same | Below list/table |
| **Toast Notification** | `16px` horizontal, `12px` vertical | Same | Same | `20px` above bottom edge |

### 4.2 Gap & Margin Guidelines
- **Vertical section-to-section spacing**: `16px` on mobile, `20px` on tablet/desktop.
- **KPI grid gap**: `12px` on mobile, `16px` on tablet/desktop.
- **Card grid gap (2-col / 12-col layouts)**: `16px`.
- **Nested 2×2 stat grid gap**: `10px`.
- **Toolbar controls & form field rows**: `10px–12px` gap.
- **Header action button group**: `8px` gap.
- **Pagination button group**: `6px` gap.
- **Internal top margins** (only for hierarchy inside one card): `2px` label → helper hint, `4px` label → value, `6px` KPI label → hero figure, `14px` title → progress bar, `16px` header → body grid.
- **Separated footers** (sidebar footer, modal action row, analytics sub-sections): `16px` top padding with a `1px` top border.

---

## 5. Border Radius, Elevation & Glass Rules

- **Cards, Tables, Modals, Auth Card, Toolbars**: `16px` corner radius, `1px` slate-200 border, very subtle shadow (`xs`). Modals and slide-over drawers use strong elevation (`xl`/`2xl`).
- **Buttons, Inputs, Nav Items, Inner Stat Tiles**: `12px` corner radius, `1px` border where outlined.
- **Compact Icon Buttons & Pagination Controls**: `8px` corner radius, `1px` border.
- **Status Pills, Badges, Avatars, Collapse Toggle**: Full pill / circle (`9999px` radius).
- **Translucent Chrome**: Sticky header and sidebar use `95%` opaque white with subtle backdrop blur; modal and drawer overlays use `45–50%` dark slate with light backdrop blur.

---

## 6. Responsive Breakpoints & Adaptation Rules

- **Mobile (`375px–639px`)**:
  - Single-column stacked layouts; KPI strip is **2 columns**.
  - Sidebar is hidden behind a hamburger button opening a slide-over drawer.
  - Data tables automatically switch to stacked summary cards.
  - Multiple filter dropdowns merge into a single full-width grouped filter.
  - Floating chat/assistant widgets expand to full-screen (`100dvh`) with drag disabled.
- **Small / Landscape Mobile (`>= 640px`)**:
  - Filter dropdowns split into independent inline dropdowns.
  - Floating widgets detach from full-screen into draggable/minimisable floating windows.
- **Tablet (`>= 768px`)**:
  - Desktop tables become visible; mobile card lists hide.
  - Grid view activates **2 columns**.
  - Top bar collapses into a single horizontal row.
- **Laptop (`>= 1024px`)**:
  - Sticky collapsible sidebar appears in-flow.
  - 12-column analytics splits activate (e.g., `5 + 7`, `6 + 6`).
- **Desktop (`>= 1280px`)**:
  - KPI strip expands from 2 columns to **4 columns**.
  - Main container caps at `1280px` centered when sidebar is expanded, and expands full-width when collapsed.

---

## 7. Standard Page Shells

### 7.1 Split-Screen Authentication / Landing Page
- Desktop uses a 12-column split:
  - **Left (7 columns)**: Clear headline, concise 1–2 line platform description, optional light visual backdrop.
  - **Right (5 columns)**: Centered login card (`24px` padding) containing email input, password input with show/hide toggle, inline error alert box, full-width primary submit button, and optional demo quick-fill controls.

### 7.2 Main Dashboard Shell
- **Collapsible + Hover-to-Expand Sidebar (Desktop)**:
  - Sticky full-height left rail (`268px` expanded / `76px` collapsed).
  - Circular chevron toggle pinned half-overlapping the right border (`28px` diameter, `28px` from top).
  - Hovering over a collapsed sidebar temporarily expands it **in-flow** so the main workspace shifts beside it cleanly without overlapping content.
  - **Top Brand Block**: Square rounded brand monogram (`40px`) + app name + short descriptor, separated by a subtle bottom border.
  - **Nav Links**: `40px` tall rounded items with icon + label. Active state uses soft emerald background, dark emerald text, and a `1px` emerald ring. Collapsed mode centers the icon and shows a tooltip label.
  - **Bottom Profile & Sign-Out Footer**: Clickable profile summary card (circular avatar, name, role/ID, wrapping scope text, right chevron) + full-width soft-red Sign Out button.
- **Sticky Top Header**:
  - **Mobile**: Row 1 has drawer menu icon button + truncated page title + icon-only utility buttons; Row 2 (if needed) holds a full-width control like a language selector; Row 3 has a 2-column grid of primary actions.
  - **Tablet & Desktop**: Single row with title (+ optional scope badge) on the left, optional secondary selector in the middle-right, and primary/utility actions aligned right.
- **Shared Subpage Shell**: Secondary pages (Profile, Settings, User Management) reuse the exact same sidebar and header shell so navigation feels seamless with no redundant "Back to Dashboard" buttons.

### 7.3 Utility Subpages
- **Profile / Account Page**: Hero identity card at top + 2-column detail grid below (account/jurisdiction metadata on left, permissions/session details on right).
- **Admin CRUD Page** (e.g., Team / Users / Records): 3-card summary strip → search bar → responsive cards/table → Create Modal, Edit Modal (with optional password reset & active toggle), and Confirm Delete Modal.
- **404 Page**: Vertically centered card (`max-width: 448px`) with icon, monospace `HTTP 404` badge, brief message, and primary button returning to home.

---

## 8. Component Behavior & Design Specifications

### 8.1 KPI Cards (4-Card Clickable Strip)
- **Placement**: Display strictly on the **Overview / Analytics** view so dense data tables remain uncluttered.
- **Layout**: 2 columns on mobile, 4 columns on `>= 1280px`. Gap is `12px` mobile / `16px` desktop.
- **Internal Structure**:
  1. Top uppercase label (`11px`, bold, muted) with optional small icon (`16px`).
  2. Primary metric (`20px–24px`, bold monospace, `tabular-nums`, `6px` top margin).
  3. Concise subtitle (`11px–12px`, muted, `4px` top margin). Always handle singular/plural grammar properly (e.g., `1 unpaid item` vs `2 unpaid items`, never `item(s)`).
- **Variants**:
  - Default cards use white background with hairline slate border.
  - Optionally highlight **1 key metric card** with a soft emerald background tint and emerald border to draw the eye.
- **Interactivity**: Every KPI card is a clickable button that drills down to its corresponding filtered tab/view. Apply semantic hover tints (emerald for positive/revenue, amber for pending/overdue, blue for totals/info) and a crisp focus ring.

### 8.2 Buttons & Async Safety
- Standard height `36px` (`40px` for sidebar nav items), rounded `12px`, horizontal padding `14px`, font `12px` semibold.
- **Variants**: Primary (solid brand fill, white text), Secondary/Outline (white fill, slate border, dark text), Destructive Soft (rose tint fill, rose border, dark rose text), Icon-Only (`36×36px` square, `8px` radius).
- **Double-Click & Loading Guard**: Every async action button must disable while pending, guard against duplicate clicks in logic, and display an inline spinning loader icon alongside clear active text (e.g., `"Saving..."`, `"Signing out..."`).

### 8.3 Search Bar, Filters & View Toggle
- Place inside a single white rounded bar (`14px` padding) above data views.
- **Search Input**: Must grow flexibly (`flex-1 min-w-0`) to occupy all remaining horizontal space—never cap with a small max-width. Left-aligned search icon, `36px` height, muted background.
- **Filter Dropdowns**: Never rely on native browser selects for complex mobile filters (they can overflow narrow screens). Use custom popover buttons with proper listbox semantics, click-outside dismissal, and `Escape` key closing. Merge into one full-width grouped dropdown on mobile; split into separate inline dropdowns on `>= 640px`.
- **View Toggle**: Compact List vs Grid segmented switch aligned right in the toolbar.

### 8.4 Data Views, Date Lifecycle & Pagination
- **List Mode**: Stacked cards on mobile (`< 768px`), scrollable bordered table on `>= 768px` with sortable column headers.
- **Grid Mode**: 1 column on mobile, 2 columns on `>= 768px`.
- **Structured Date Display**: When records have multiple dates, group them cleanly in one column/strip: primary Due Date paired with a live urgency badge (`Overdue by X days`, `Due today`, `Due in X days`, or `Settled`), followed by subtle `Settled On`, `Issued`, and `Updated` lines.
- **Pagination Bar**: Hide completely when total records equal `0`. Otherwise show a bordered white bar displaying `Showing X–Y of Z records` on the left, and `Prev` • `Page X / Y` (monospace, with optional spinner while fetching) • `Next` on the right. Disable `Prev`/`Next` at bounds and during active loads.

### 8.5 Analytics & Drill-Down Overview
Structure the overview tab into 3 clean horizontal bands (`20px` vertical spacing):
1. **Row 1 (12-column split: 5 + 7 on desktop)**:
   - **Left Card (5 cols)**: Overall completion/collection percentage (`30px` bold mono), rounded progress bar (`10px` tall), a **2×2 grid of clickable ledger sub-cards** (`Total`, `Completed`, `Pending`, `Overdue`), and a separated channel/source breakdown list at the bottom.
   - **Right Card (7 cols)**: Category breakdown rows featuring horizontal progress bars, percentage badges, and click-to-drill-down filtering.
2. **Row 2 (2 equal columns on desktop)**: Two interactive donut/pie chart cards (`180×180` SVG visualization, center headline metric, hover/focus slice highlight, and keyboard-focusable legend).
3. **Row 3 (12-column split: 6 + 6 on desktop)**: Compact clickable summary table (e.g., by region/team/group) paired with a Priority Follow-Up action list offering one-click inspect, remind, or resolve actions.

### 8.6 Status Badges & Pills
- Compact pill shape, `10px` horizontal padding, `2px` vertical padding, `10px` bold text, hairline border tinted to match the semantic role (Success, Pending, Warning, Error).
- For real-time indicators, use a solid red pill with uppercase white text and a small pulsing white dot.

### 8.7 Modals, Floating Assistant Drawer & Toasts
- **Modals**: Centered over a blurred dark backdrop with accessible dialog roles. Standard width up to `512px`. Printable or high-priority preview modals sit at a higher z-index layer than standard modals so they never open behind another dialog.
- **Floating Assistant / Chat / Simulator Drawer**:
  - Mobile (`< 640px`): Full-screen viewport sheet (`100dvh`), drag disabled.
  - Tablet/Desktop (`>= 640px`): Floating window (`400px × 580px`), draggable from the header bar, with a Minimise / Restore toggle (collapses down to a compact `340px` bar).
  - Auto-close or yield cleanly when primary full-screen modals open.
- **Toast Notification**: Fixed bottom-center (`20px` from bottom, max-width `512px`, responsive side margins) with translucent blurred surface so action confirmations stay visible regardless of scroll depth.

### 8.8 Skeleton Loaders
- Never show a blank screen or a lone centered spinner on initial data loads.
- Build skeleton placeholders matching the exact layout geometry of KPI strips, analytics grids, card rows, tables, and profile sections.
- Animate with a soft horizontal shimmer gradient moving left-to-right every `1.6s` across neutral slate tones.

---

## 9. Motion, Scrolling & Print Standards

- **Smooth Scrolling**: Enable smooth scroll globally and touch momentum scrolling on scrollable containers. Use subtle `6px` light-mode scrollbars.
- **Micro-Interactions**: Use brief transitions (`150ms–200ms`) for sidebar expand/collapse, hover highlights, dropdown opens, and subtle icon nudges.
- **Reduced Motion**: Always honor `prefers-reduced-motion: reduce` by collapsing animation/transition durations to near zero and disabling smooth scroll.
- **A4 Print Support**: For receipts, invoices, or reports, configure `@page` as A4 portrait (`12mm` margin). During print, hide all non-print UI chrome and isolate only the designated printable card so it fits cleanly on a single white page without shadows.

---

## 10. Pre-Ship Quality & Accessibility Checklist

- [ ] Contrast is at least `4.5:1` for all body text, muted labels, and badges.
- [ ] Every interactive element displays a clear visible focus ring on keyboard navigation.
- [ ] All numbers, percentages, currencies, IDs, and dates use `tabular-nums`.
- [ ] Zero horizontal overflow at `375px`, `768px`, `1024px`, and `1440px`.
- [ ] Async buttons disable while pending, show a loading indicator, and block duplicate submits.
- [ ] Live dashboards bypass stale caches and guard against out-of-order response races.
- [ ] Dynamic counts render proper singular/plural wording.
- [ ] Animations and transitions respect `prefers-reduced-motion`.
