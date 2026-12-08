# Agents Architecture (`agents.md`)

## System Overview
**CivicTax 3D & WhatsApp Pay** is a municipal revenue and tax collection platform built with **Next.js (App Router)**, **React**, **PostgreSQL**, **Prisma**, **JWT (`jose`)**, **Tailwind CSS**, **Framer Motion**, and **Three.js**.

### Access & Channel Separation
- **Citizens (Taxpayers)**: Have **NO Web Portal access**. Citizens interact **exclusively through the WhatsApp Chatbot** using their registered phone number to check dues, review property/shop tax breakdowns, pay via **View & Pay**, and receive official **Receipts, Invoices, and Acknowledgements** in chat.
- **Municipality Officers**: Have **exclusive JWT-protected Web Portal access** to monitor all properties, shop units, tax assessments, payment statuses, WhatsApp collection logs, receipts, invoices, acknowledgements, and ward-level 3D analytics.

---

## System Agents & Responsibilities

### 1. Municipality Officer Portal Agent (Next.js + React + Three.js + Framer Motion)
- **Role**: Internal municipal command center for authorized Officers (`ADMIN`, `TAX_COLLECTOR`, `AUDITOR`).
- **Responsibilities**:
  - Authenticate Municipality Officers via signed HTTP-only JWT cookies (Citizens cannot log in).
  - Render an interactive **Three.js 3D Ward & Tax District** view colored by real-time collection status (paid vs. pending vs. overdue).
  - Display complete **Property & Asset Registry** details (Ward, Parcel/Shop No., Area sq.ft, Usage Type, Owner details) and all **Tax Assessments** (Property Tax, Shop Rent Tax, Water & Sanitation Tax, Trade License Fee).
  - Provide full **Receipts, Invoices (`INV-...`), and Acknowledgements (`ACK-...`)** inspection, filtering, and printable PDF/audit views.
  - Auto-sync in real time when citizens complete payments on WhatsApp, and allow officers to record counter payments or issue new assessments.

### 2. Auth, RBAC & Audit Agent (JWT + Middleware)
- **Role**: Security, officer identity verification, and immutable municipal audit logging.
- **Responsibilities**:
  - Issue HS256 JWT tokens (`jose`) exclusively for verified `Officer` accounts.
  - Enforce Role-Based Access Control (`ADMIN`, `TAX_COLLECTOR`, `AUDITOR`) on `/api/officer/*`, `/api/properties/*`, `/api/taxes/*`, `/api/invoices/*`, and `/dashboard`.
  - Record every officer action (assessment creation, penalty adjustment, counter collection) in `AuditLog`.
  - Authenticate WhatsApp webhook requests (`X-Hub-Signature-256` / verify token) and map incoming phone numbers to `Citizen` records.

### 3. Database & Billing Engine Agent (PostgreSQL + Prisma)
- **Role**: ACID-compliant municipal ledger and relational source of truth.
- **Responsibilities**:
  - Maintain normalized tables: `Officer`, `Citizen`, `Property`, `TaxRecord`, `Payment`, `Invoice`, `AuditLog`, `WhatsAppSession`, and `ChatMessage`.
  - Guarantee idempotent, race-condition-free tax settlement inside `prisma.$transaction`:
    1. Lock/verify `TaxRecord` is not already `PAID`.
    2. Mark `TaxRecord.status = PAID`.
    3. Insert `Payment` (`WHATSAPP` or `OFFICER_COUNTER`) with unique `transactionRef`.
    4. Generate immutable `Invoice` (`invoiceNumber`, `acknowledgementNumber`, `receiptNumber`, plus JSON snapshot of property & tax breakdown).

### 4. Citizen WhatsApp Chatbot Agent (Cloud Webhook + State Machine)
- **Role**: The sole citizen-facing interface for tax inquiry, payment, and receipt delivery.
- **Responsibilities**:
  - Identify citizens automatically by their WhatsApp phone number (`Citizen.phone`).
  - Pull live `Property` and `TaxRecord` dues from PostgreSQL (Website/DB -> Chatbot).
  - Present itemized tax amounts ("how much tax is due") with an interactive **View & Pay** flow.
  - Process payment confirmation, trigger the Database & Billing Engine to generate **Invoice + Acknowledgement + Receipt**, send them back in WhatsApp, and immediately reflect the `PAID` status on the Municipality Officer Portal (Chatbot -> Website).
