# Database Engineering & System Design (`design.md`)

## 1. Access & UI Architecture
- **Citizens**: Zero web portal access. All citizen tax lookups, **View & Pay** flows, and **Invoice / Acknowledgement** deliveries happen exclusively inside the **WhatsApp Chatbot**.
- **Municipality Officers**: Exclusive JWT-protected Web Portal (`/`) & Command Center (`/dashboard`) featuring:
  - **Three.js 3D Ward Visualization** (`CivicScene3D.tsx`): 3D civic district buildings colored by real-time collection health (`#10b981` Paid, `#f59e0b` Overdue, `#06b6d4` Pending).
  - **Framer Motion UI**: Animated KPI cards, Property & Asset Registry table, Tax Status ledger, live WhatsApp payment feed, and printable **Receipts, Invoices & Acknowledgements** modal.
  - **Officer WhatsApp Simulator Drawer**: Built-in testing console allowing officers/evaluators to simulate a citizen's WhatsApp phone number (`+919876543210`) and watch the portal update live.

---

## 2. Database Engineering — Entity-Relationship Diagram

```mermaid
erDiagram
    OFFICER ||--o{ PAYMENT : "collects_at_counter"
    OFFICER ||--o{ AUDIT_LOG : "performs"
    CITIZEN ||--o{ PROPERTY : "owns"
    CITIZEN ||--o{ TAX_RECORD : "liable_for"
    CITIZEN ||--o{ PAYMENT : "pays"
    PROPERTY ||--o{ TAX_RECORD : "assessed_as"
    TAX_RECORD ||--o| PAYMENT : "settled_by"
    PAYMENT ||--|| INVOICE : "generates"
    WHATSAPP_SESSION ||--o{ CHAT_MESSAGE : "contains"
```

---

## 3. Normalized PostgreSQL Schema (Prisma)

### 3.1 `Officer` (Municipality Staff — Exclusive Web Portal Users)
- `id` (`String @id @default(cuid())`)
- `employeeId` (`String @unique`, e.g., `EMP-MUN-101`)
- `name` (`String`)
- `email` (`String @unique`)
- `passwordHash` (`String` — `bcryptjs`)
- `role` (`OfficerRole`: `ADMIN` | `TAX_COLLECTOR` | `AUDITOR`)
- `wardAssigned` (`String?`, e.g., `Ward-07` or `ALL`)
- `isActive` (`Boolean @default(true)`)
- `createdAt`, `updatedAt`

### 3.2 `Citizen` (Taxpayers — WhatsApp Chatbot Only, No Portal Login)
- `id` (`String @id @default(cuid())`)
- `citizenId` (`String @unique`, e.g., `CIT-2026-8841`)
- `name` (`String`)
- `phone` (`String @unique` — primary WhatsApp lookup key, E.164 normalized e.g. `+919876543210`)
- `email` (`String?`)
- `address` (`String`)
- `wardNo` (`String`)
- `createdAt`, `updatedAt`
- **Indexes**: `@@index([phone])`, `@@index([wardNo])`

### 3.3 `Property` (Physical & Commercial Taxable Assets)
- `id` (`String @id @default(cuid())`)
- `parcelOrShopNo` (`String @unique`, e.g., `WARD07-PLOT-42` or `MKT-SHOP-14`)
- `citizenId` (`String` -> `Citizen.id` `onDelete: Restrict`)
- `wardNo` (`String`)
- `zone` (`String`)
- `usageType` (`PropertyUsage`: `RESIDENTIAL` | `COMMERCIAL_SHOP` | `INDUSTRIAL` | `MIXED_USE`)
- `areaSqFt` (`Float`)
- `address` (`String`)
- `createdAt`, `updatedAt`
- **Indexes**: `@@index([citizenId])`, `@@index([wardNo, usageType])`

### 3.4 `TaxRecord` (Assessments & Dues Ledger)
- `id` (`String @id @default(cuid())`)
- `citizenId` (`String` -> `Citizen.id` `onDelete: Restrict`)
- `propertyId` (`String` -> `Property.id` `onDelete: Restrict`)
- `assessmentId` (`String @unique`, e.g., `PROP-2026-1042`, `SHOP-2026-3091`)
- `category` (`TaxCategory`: `PROPERTY_TAX` | `SHOP_RENT_TAX` | `WATER_TAX` | `TRADE_LICENSE`)
- `title` (`String`)
- `financialYear` (`String`, e.g., `2026-27`)
- `baseAmount` (`Decimal(12, 2)`)
- `penaltyAmount` (`Decimal(12, 2) @default(0)`)
- `rebateAmount` (`Decimal(12, 2) @default(0)`)
- `totalAmount` (`Decimal(12, 2)`)
- `dueDate` (`DateTime`)
- `status` (`TaxStatus`: `PENDING` | `OVERDUE` | `PAID`)
- `createdAt`, `updatedAt`
- **Indexes**: `@@index([citizenId, status])`, `@@index([propertyId])`, `@@index([financialYear, category])`

### 3.5 `Payment` (Settlement Records)
- `id` (`String @id @default(cuid())`)
- `citizenId` (`String` -> `Citizen.id` `onDelete: Restrict`)
- `taxRecordId` (`String @unique` -> `TaxRecord.id` `onDelete: Restrict`)
- `collectedByOfficerId` (`String?` -> `Officer.id`, null when paid via WhatsApp)
- `amount` (`Decimal(12, 2)`)
- `channel` (`PaymentChannel`: `WHATSAPP` | `OFFICER_COUNTER`)
- `transactionRef` (`String @unique`)
- `gatewayRef` (`String?`)
- `status` (`String @default("SUCCESS")`)
- `paidAt` (`DateTime @default(now())`)
- **Indexes**: `@@index([citizenId])`, `@@index([channel, paidAt])`

### 3.6 `Invoice` (Immutable Receipts, Invoices & Acknowledgements)
- `id` (`String @id @default(cuid())`)
- `paymentId` (`String @unique` -> `Payment.id` `onDelete: Restrict`)
- `invoiceNumber` (`String @unique`, e.g., `INV-2026-XXXXX`)
- `acknowledgementNumber` (`String @unique`, e.g., `ACK-2026-XXXXXX`)
- `receiptNumber` (`String @unique`, e.g., `RCP-2026-XXXXXX`)
- `snapshotJson` (`Json` — frozen snapshot of citizen, property, and tax breakdown at settlement time)
- `issuedAt` (`DateTime @default(now())`)
- **Indexes**: `@@index([invoiceNumber])`, `@@index([acknowledgementNumber])`

### 3.7 `AuditLog` (Municipal Compliance Trail)
- `id` (`String @id @default(cuid())`)
- `officerId` (`String?` -> `Officer.id`)
- `actorType` (`String`: `OFFICER` | `WHATSAPP_BOT` | `SYSTEM`)
- `action` (`String`, e.g., `WHATSAPP_PAYMENT_SETTLED`, `COUNTER_PAYMENT_COLLECTED`, `ASSESSMENT_CREATED`)
- `entityType` (`String`)
- `entityId` (`String`)
- `details` (`Json?`)
- `createdAt` (`DateTime @default(now())`)
- **Indexes**: `@@index([entityType, entityId])`, `@@index([createdAt])`

### 3.8 `WhatsAppSession` & `ChatMessage`
- `WhatsAppSession`: `id`, `phone` (`@unique`), `step` (`IDLE`, `MENU`, `VIEW_TAXES`, `SELECT_TAX`, `CONFIRM_PAY`, `COMPLETED`), `selectedTaxId`, `updatedAt`.
- `ChatMessage`: `id`, `sessionId`, `sender` (`USER` | `BOT`), `text`, `metadata` (`Json?`), `createdAt`.

---

## 4. Database Engineering Best Practices Applied
1. **Financial Precision**: Use PostgreSQL `DECIMAL(12,2)` instead of floating-point `Float` for all currency amounts (`baseAmount`, `penaltyAmount`, `rebateAmount`, `totalAmount`, `amount`).
2. **Referential Integrity (`ON DELETE RESTRICT`)**: Prevent accidental deletion of `Citizen`, `Property`, `TaxRecord`, or `Payment` rows that have financial history.
3. **Double-Payment Prevention**: `Payment.taxRecordId` has a `UNIQUE` constraint + atomic `prisma.$transaction` check (`status !== PAID`).
4. **Immutable Audit Snapshots**: `Invoice.snapshotJson` freezes the exact citizen, property, and tax breakdown at the moment of payment so future property/rate edits never alter historical receipts.

---

## 5. API Contracts
- **Officer Auth (Web Portal Only)**:
  - `POST /api/auth/login` — Authenticates `Officer` only, sets HTTP-only JWT cookie.
  - `POST /api/auth/logout` — Clears officer JWT cookie.
  - `GET /api/auth/me` — Returns authenticated `Officer` profile & role.
- **Officer Portal Data & Operations (JWT + RBAC Protected)**:
  - `GET /api/properties` — List all properties with owner, ward, usage, area, and linked tax records.
  - `GET /api/taxes` — List all tax assessments across citizens/wards with status, arrears, and payment info.
  - `GET /api/invoices` — List all Receipts, Invoices (`INV-...`), and Acknowledgements (`ACK-...`).
  - `POST /api/payments` — Record an `OFFICER_COUNTER` payment & generate Invoice/Acknowledgement.
- **Citizen WhatsApp Chatbot**:
  - `GET / POST /api/whatsapp/webhook` — Meta WhatsApp Cloud API webhook.
  - `GET / POST /api/whatsapp/chat` — Stateful WhatsApp bot endpoint for citizen phone lookup, **View & Pay**, and receipt delivery.
