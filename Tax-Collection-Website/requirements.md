# Requirements Specification (`requirements.md`)

## 1. Functional Requirements

### 1.1 Access Control & Role Separation
- **Municipality Officers Only (Web Portal)**:
  - Only registered Municipality Officers (`ADMIN`, `TAX_COLLECTOR`, `AUDITOR`) can log in to the Web Portal using their Employee Email/ID and Password.
  - Authentication uses signed HS256 JWT tokens stored in HTTP-only cookies (`civictax_officer_token`).
  - Public citizen registration/login on the Web Portal is **disabled**; citizens have **zero portal access**.
- **Citizens (WhatsApp Chatbot Only)**:
  - Citizens interact exclusively via the **WhatsApp Chatbot** using their registered mobile number (`Citizen.phone`).

### 1.2 Property, Asset & Multi-Category Tax Registry (Officer Portal)
- Officers can view, search, and filter all municipal properties and tax records across wards:
  - **Property Details**: Parcel / Shop No., Ward No., Zone, Property Type (`RESIDENTIAL`, `COMMERCIAL_SHOP`, `INDUSTRIAL`, `MIXED_USE`), Area (sq.ft), Owner Name, Citizen ID, Phone, and Address.
  - **Tax Categories**:
    - **Property Tax**
    - **Shop Rent Tax** (municipal market stalls & commercial shops)
    - **Water & Sanitation Tax**
    - **Trade License Fee**
  - **Tax Financials & Status**: Assessment ID, Financial Year, Base Amount, Penalty Amount, Rebate Amount, Total Payable, Due Date, and Status (`PENDING`, `OVERDUE`, `PAID`).
- Officers can create new property/tax assessments, record over-the-counter payments (`OFFICER_COUNTER`), and view ward-level revenue summaries.

### 1.3 Receipts, Invoices & Acknowledgements (Officer Portal & WhatsApp)
- Every settled payment (whether via **WhatsApp** or **Officer Counter**) generates an immutable record containing:
  - **Invoice Number** (`INV-YYYY-XXXXX`)
  - **Acknowledgement Number** (`ACK-YYYY-XXXXXX`)
  - **Receipt Number** (`RCP-YYYY-XXXXXX`)
  - **Payment Channel** (`WHATSAPP` or `OFFICER_COUNTER`)
  - **Transaction Reference** & Timestamp
  - **Immutable Snapshot (`snapshotJson`)** of citizen, property, and tax breakdown at the time of payment.
- Officers can inspect, filter, print, and export all Receipts, Invoices, and Acknowledgements from the Officer Portal.

### 1.4 3D Visualization & Motion UI (Officer Portal)
- Interactive **Three.js** 3D Municipal Ward & Tax District visualization showing property/shop/utility collection health in real time.
- **Framer Motion (`motion`)** animations for officer KPI cards, property/tax tables, live WhatsApp payment alerts, and invoice/receipt drawers.

### 1.5 Citizen WhatsApp Chatbot Integration
- **DB -> Chatbot Sync**: Chatbot identifies the citizen by their WhatsApp phone number (`Citizen.phone`) and fetches all linked `Property` and `TaxRecord` dues from PostgreSQL.
- **Tax Inquiry**: Citizen asks for dues (e.g., `"Hi"`, `"Tax"`, `"View Taxes"`); bot replies with exact due amounts per property/shop and total payable.
- **View & Pay Option**: Bot provides an interactive **View & Pay** flow displaying itemized breakdown (Base Tax, Penalty, Total) before confirmation.
- **Payment & Receipt Delivery**: Confirming payment settles the tax in PostgreSQL, generates **Invoice + Acknowledgement + Receipt**, and sends the formatted receipt details directly in WhatsApp.
- **Chatbot -> Officer Portal Sync**: The Officer Portal immediately reflects the `PAID` status, `WHATSAPP` channel badge, updated ward revenue totals, and the new Receipt/Invoice/Acknowledgement.

---

## 2. Non-Functional & Database Engineering Requirements
- **ACID Transactions**: All payments execute inside `prisma.$transaction` with status guards to prevent double-payment.
- **Auditability**: Every officer mutation and payment event is recorded in `AuditLog`.
- **Query Performance**: Proper PostgreSQL B-tree indexes on `Citizen.phone`, `Property.wardNo`, `TaxRecord.status`, `TaxRecord.financialYear`, `Invoice.invoiceNumber`, and `Invoice.acknowledgementNumber`.
- **Security**: `bcryptjs` password hashing for Officers, HS256 JWT in HTTP-only cookies, and RBAC checks on every officer API route.
