# UI/UX Design Rule — Always Reference `ui-ux-pro-max`

Whenever performing any UI, layout, typography, color, chart, modal, or component updates in this workspace:

1. **Always consult the `ui-ux-pro-max` skill** located at `C:\Pugarch\.agents\skills\ui-ux-pro-max\SKILL.md`.
2. Run targeted `search.py` queries (using `python` on Windows) before implementing UI changes, e.g.:
   - `python "C:\Pugarch\.agents\skills\ui-ux-pro-max\scripts\search.py" "<query>" --domain <ux|style|color|chart|typography|icons>`
   - `python "C:\Pugarch\.agents\skills\ui-ux-pro-max\scripts\search.py" "<query>" --stack nextjs`
3. Check `Tax-Collection-Website/design-system/civictax/MASTER.md` (and `pages/<page>.md` if present) for persisted tokens, typography, contrast, and anti-patterns.
4. Enforce `ui-ux-pro-max` pre-delivery standards:
   - Never use emojis as structural/UI icons; use SVG icons (`lucide-react`).
   - Maintain >=4.5:1 text contrast, visible keyboard focus rings, and `prefers-reduced-motion` support.
   - Never rely on color alone for status or chart meaning; include text labels/icons and tabular numeric alignment.
   - Ensure responsive behavior across 375px, 768px, 1024px, and 1440px viewports.
