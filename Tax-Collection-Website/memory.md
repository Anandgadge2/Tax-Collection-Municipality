# Project Memory (`memory.md`)

## Architectural Rules (Critical)
1. **Citizens = WhatsApp Chatbot Only**: Citizens do **not** have web portal login or dashboard access. All citizen interactions (checking dues, viewing property/shop breakdown, paying via View & Pay, receiving Invoices & Acknowledgements) happen inside the **WhatsApp Chatbot**.
2. **Web Portal = Municipality Officers Only**: Only authenticated Municipality Officers (`ADMIN`, `TAX_COLLECTOR`, `AUDITOR`) can access the Next.js Web Portal.
3. **Full Transparency on Officer Portal**: The Officer Portal must display every property/asset detail, all tax categories (Property Tax, Shop Rent Tax, Water Tax, Trade License), payment statuses (`PENDING`, `OVERDUE`, `PAID`), payment channel (`WHATSAPP` vs `OFFICER_COUNTER`), and full **Receipts, Invoices, and Acknowledgements**.

## Tech Stack
- **Frontend & Full-Stack Framework**: Next.js (App Router, TypeScript), React
- **Styling & Animation**: Tailwind CSS, Framer Motion (`framer-motion` / `motion`)
- **3D Visualization**: Three.js (`three` + `@types/three`)
- **Database & ORM**: PostgreSQL + Prisma (`@prisma/client`, `prisma`)
- **Authentication**: JWT (`jose`, HS256 in HTTP-only cookies) + `bcryptjs` for Officer passwords
- **Chatbot**: Meta WhatsApp Cloud API Webhook (`/api/whatsapp/webhook`) + DB-backed conversational state machine (`WhatsAppSession`, `ChatMessage`)

## Database Engineering Conventions
- **Normalized Core Entities**:
  - `Officer`: Municipality staff (`employeeId`, `email`, `passwordHash`, `role`, `wardAssigned`).
  - `Citizen`: Taxpayers (`citizenId`, `name`, `phone` [unique indexed for WhatsApp lookup], `email`, `address`, `wardNo`).
  - `Property`: Physical/commercial taxable units (`parcelOrShopNo`, `wardNo`, `zone`, `usageType`, `areaSqFt`, `address`, `citizenId`).
  - `TaxRecord`: Financial assessments per `Property` (`assessmentId`, `category`, `financialYear`, `baseAmount`, `penaltyAmount`, `rebateAmount`, `totalAmount`, `dueDate`, `status`).
  - `Payment`: Settled transactions (`transactionRef`, `channel`, `gatewayRef`, `amount`, `collectedByOfficerId`, `paidAt`).
  - `Invoice`: Immutable receipt/invoice (`invoiceNumber`, `acknowledgementNumber`, `receiptNumber`, `snapshotJson`, `issuedAt`).
  - `AuditLog`: Officer & system audit trail.
- **Indexing & Integrity**: B-tree indexes on `Citizen.phone`, `Property.wardNo`, `TaxRecord.status`, `TaxRecord.financialYear`, `Payment.channel`, `Invoice.invoiceNumber`, and `Invoice.acknowledgementNumber`. Atomic `$transaction` for all payments.
