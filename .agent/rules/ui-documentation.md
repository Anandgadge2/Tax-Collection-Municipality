# UI Documentation Sync Rule

Whenever you create, modify, rename, or delete any UI-related file in `Tax-Collection-Website` (including `src/app/**/page.tsx`, `src/app/**/layout.tsx`, `src/app/globals.css`, `src/app/dashboard/_components/**`, `src/components/**`, or `design-system/**`):

1. **Read `Tax-Collection-Website/UI_DOCUMENTATION.md`** to check the affected sections.
2. **Update `Tax-Collection-Website/UI_DOCUMENTATION.md`** in the same task so that:
   - Any changed design tokens, routes, tabs, modals, components, props, or layout behaviors are accurately reflected.
   - A new row is appended to **Section 8 (UI Change Log)** with the date, changed files/scope, and a concise summary of the UI update.
3. Keep all documented file paths, symbol names, colors, and behaviors strictly aligned with the actual source code.
