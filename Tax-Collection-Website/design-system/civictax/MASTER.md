# Design System Master File — CivicTax Municipal Command Center

> **Source Skill:** `C:\Pugarch\.agents\skills\ui-ux-pro-max\SKILL.md`
> Always consult `ui-ux-pro-max` before making any UI or UX changes.

---

**Project:** CivicTax
**Style:** Minimalism & Swiss Style + Accessible & Ethical (Civic Municipal)
**Design Dials:** Variance 5/10 (Balanced / Modern) | Motion 4/10 (Subtle / Standard) | Density 8/10 (Dashboard)

---

## Global Rules

### Color Palette (Light Executive Civic)

| Role | Hex | CSS Variable |
|------|-----|--------------|
| Primary (Civic Emerald) | `#047857` | `--color-primary` |
| Primary Hover | `#065F46` | `--color-primary-hover` |
| On Primary | `#FFFFFF` | `--color-on-primary` |
| Secondary (Trust Blue) | `#1D4ED8` | `--color-secondary` |
| On Secondary | `#FFFFFF` | `--color-on-secondary` |
| Accent / WhatsApp Live | `#059669` | `--color-accent` |
| Background Canvas | `#F8FAFC` | `--color-background` |
| Foreground Ink | `#0F172A` | `--color-foreground` |
| Card Surface | `#FFFFFF` | `--color-card` |
| Card Foreground | `#0F172A` | `--color-card-foreground` |
| Muted Surface | `#F1F5F9` | `--color-muted` |
| Muted Foreground | `#475569` | `--color-muted-foreground` |
| Hairline Border | `#E2E8F0` | `--color-border` |
| Warning / Overdue | `#D97706` | `--color-warning` |
| Destructive | `#DC2626` | `--color-destructive` |
| Focus Ring | `#059669` | `--color-ring` |

### Typography

- **Heading & UI Font:** `IBM Plex Sans` (weights 400, 500, 600, 700)
- **Numeric / ID / Currency Font:** `IBM Plex Mono` (`tabular-nums` for aligned monetary columns and reference codes)

### Accessibility & Interaction Standards

- Minimum **4.5:1** text contrast across all cards, muted labels, and badges.
- **Never rely on color alone** for status or charts: pair status badges with icons and text labels; provide legends and text fallbacks for charts.
- **Visible keyboard focus rings** (`focus-visible:ring-2 focus-visible:ring-emerald-600 focus-visible:ring-offset-2`) on every interactive control including modal buttons and inputs.
- **Respect `prefers-reduced-motion`**: avoid overshoot easing on dense data tables; keep transitions crisp (150–250ms).
- **No emojis as structural UI icons**: use Lucide SVG icons consistently.
- **Touch targets & responsiveness**: clean layout at `375px`, `768px`, `1024px`, and `1440px` with mobile card fallbacks for wide data tables.
