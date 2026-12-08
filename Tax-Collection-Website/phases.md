# Implementation Phases (`phases.md`)

## Phase 1: Architecture, DB Engineering & Documentation
- Finalize strict role separation (Citizens = WhatsApp Chatbot only; Web Portal = Municipality Officers only).
- Document system agents, normalized PostgreSQL schema, indexing strategy, workflows, and flowcharts across `agents.md`, `memory.md`, `requirements.md`, `phases.md`, `workflow.md`, `flowchart.md`, and `design.md`.

## Phase 2: Normalized PostgreSQL Schema & Seeding
- Implement `Officer`, `Citizen`, `Property`, `TaxRecord`, `Payment`, `Invoice`, `AuditLog`, `WhatsAppSession`, and `ChatMessage` in `prisma/schema.prisma`.
- Add composite/B-tree indexes and foreign-key constraints (`ON DELETE RESTRICT` for financial records, `CASCADE` only where safe).
- Seed Municipality Officers (`ADMIN`, `TAX_COLLECTOR`), Citizens, Properties/Shops, Tax Assessments, and sample Receipts/Invoices.

## Phase 3: Officer JWT Auth, RBAC & Audit Logging
- Implement Officer-only authentication (`/api/auth/login`, `/api/auth/logout`, `/api/auth/me`) using `jose` HS256 JWT cookies.
- Enforce Officer RBAC middleware on all portal APIs (`/api/officer/*`, `/api/properties/*`, `/api/taxes/*`, `/api/invoices/*`).
- Write `AuditLog` entries for officer actions and counter payments.

## Phase 4: Officer Portal APIs & Billing Engine
- Build `processTaxPayment` inside `prisma.$transaction` supporting both `WHATSAPP` and `OFFICER_COUNTER` channels, generating `Invoice`, `Acknowledgement`, `Receipt`, and immutable `snapshotJson`.
- Expose APIs for Officers to list/filter properties, tax statuses, receipts, invoices, and ward analytics.

## Phase 5: Officer 3D Command Center UI (Three.js + Framer Motion)
- Replace citizen-facing login with **Municipality Officer Login** (`/`).
- Build **Officer Command Center** (`/dashboard`) featuring:
  - 3D Ward & Tax District visualization (`CivicScene3D.tsx`)
  - Ward/Status/Category filters (Property Tax, Shop Rent Tax, Water, Trade License)
  - Full Property & Asset Details table/cards
  - Official **Receipts, Invoices & Acknowledgements** viewer & print modal
  - Real-time live sync banner/polling for incoming WhatsApp payments.

## Phase 6: Citizen WhatsApp Chatbot & Live Sync
- Implement `src/lib/whatsapp-bot.ts` state machine (`IDLE` -> `MENU` -> `VIEW_TAXES` -> `SELECT_TAX` -> `CONFIRM_PAY` -> `COMPLETED`).
- Expose `/api/whatsapp/webhook` (Meta Cloud API) and `/api/whatsapp/chat` (for testing/simulating citizen WhatsApp conversations as a specific phone number).
- Verify end-to-end: Citizen pays via WhatsApp -> receives Invoice & ACK in chat -> Officer Portal updates in real time.

## Phase 7: Verification & Production Build
- Run `npx prisma validate`, `npx prisma db push`, `npm run db:seed`, `npx tsc --noEmit`, and `npm run build`.
- Test Officer RBAC (unauthenticated/non-officer blocked), WhatsApp payment flow, and Receipt/Invoice integrity.
