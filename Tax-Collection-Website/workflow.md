# System Workflow (`workflow.md`)

## 1. Municipality Officer Portal Workflow (Exclusive Web Access)
1. A Municipality Officer navigates to the **CivicTax 3D Officer Portal** (`/`). *(Citizens have no web login or portal access.)*
2. The Officer logs in with their Municipal Employee Email/ID and Password.
3. Backend verifies credentials against the `Officer` table (`bcryptjs`), checks active status, and issues an HTTP-only HS256 JWT cookie containing `{ officerId, employeeId, role, wardAssigned }`.
4. The Officer Command Center (`/dashboard`) loads:
   - **3D Municipal District (Three.js)**: Interactive visualization of Ward tax collection status.
   - **Property & Asset Registry**: Full details of every citizen's property/shop (Parcel/Shop No., Ward, Zone, Area sq.ft, Usage Type, Owner Name, Phone, Address).
   - **Tax Status & Arrears Ledger**: All `Property Tax`, `Shop Rent Tax`, `Water Tax`, and `Trade License` assessments with `PENDING`, `OVERDUE`, and `PAID` statuses.
   - **Receipts, Invoices & Acknowledgements**: Searchable ledger of all issued `INV-...`, `ACK-...`, and `RCP-...` documents with printable modal & immutable `snapshotJson`.
5. Officers can also collect counter payments (`OFFICER_COUNTER`) or create new property/tax assessments, with every mutation logged in `AuditLog`.

---

## 2. Citizen WhatsApp Chatbot Workflow (Exclusive Citizen Channel)
1. A Citizen opens **WhatsApp** on their phone and sends `"Hi"` or `"Tax"` to the Municipal WhatsApp Bot.
2. **DB -> Chatbot Sync**:
   - The webhook (`/api/whatsapp/webhook`) normalizes the incoming phone number and queries `Citizen` by indexed `phone`.
   - It fetches all `Property` records and pending/overdue `TaxRecord` assessments for that citizen from PostgreSQL.
3. Bot replies with the citizen's **Property / Shop Details & Total Tax Due** (e.g., `PROP-2026-1042: ₹12,500`, `SHOP-2026-3091: ₹8,400`, Total Due: `₹20,900`) and presents interactive quick actions: **View Taxes**, **View & Pay**, **Paid Receipts**.
4. Citizen selects **View & Pay** and picks a specific property/shop tax bill.
5. Bot displays the itemized breakdown (Assessment ID, Parcel/Shop No., Financial Year, Base Tax, Late Penalty, Total Payable) and asks for confirmation (`CONFIRM PAY`).
6. Citizen confirms payment (`CONFIRM PAY`).
7. **ACID Settlement & Receipt Generation**:
   - Inside `prisma.$transaction`:
     - Verifies `TaxRecord.status !== PAID` (prevents double payment).
     - Updates `TaxRecord.status = PAID`.
     - Inserts `Payment` (`channel: "WHATSAPP"`, unique `transactionRef`).
     - Inserts immutable `Invoice` (`invoiceNumber`, `acknowledgementNumber`, `receiptNumber`, `snapshotJson`).
     - Appends an `AuditLog` entry (`WHATSAPP_PAYMENT_SETTLED`).
8. Bot immediately sends the **Official Tax Invoice, Receipt & Acknowledgement** back to the citizen on WhatsApp.

---

## 3. Chatbot -> Officer Portal Real-Time Sync Workflow
1. Because the WhatsApp Chatbot and Officer Portal share the same PostgreSQL ledger, the `PAID` status, `Payment`, and `Invoice` are persisted atomically.
2. The Officer Portal polls `/api/taxes` & `/api/invoices` (or receives live refresh) and immediately updates:
   - The property/shop tax badge turns **PAID** with a `WHATSAPP` channel tag.
   - Ward collection KPIs and the 3D Three.js building color update to **Emerald (Paid)**.
   - The new **Invoice (`INV-...`), Receipt (`RCP-...`), and Acknowledgement (`ACK-...`)** appear in the Officer's Receipts & Invoices tab for audit and printing.
