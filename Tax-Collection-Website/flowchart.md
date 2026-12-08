# System Flowcharts (`flowchart.md`)

## 1. Role-Separated System Architecture Flowchart

```mermaid
flowchart TD
    subgraph CITIZEN_CHANNEL["Citizen Channel (WhatsApp Chatbot ONLY — No Web Access)"]
        C1[Citizen Opens WhatsApp] --> C2[Sends 'Hi' / 'Tax']
        C2 --> C3[POST /api/whatsapp/webhook]
        C3 --> C4[Lookup Citizen & Properties by Phone]
        C4 --> C5[Display Property/Shop Dues & Total Payable]
        C5 --> C6[Citizen Selects 'View & Pay']
        C6 --> C7[Show Itemized Breakdown & Confirm]
        C7 --> C8[Citizen Confirms Payment]
    end

    subgraph OFFICER_PORTAL["Municipality Officer Web Portal (JWT Protected — Officers ONLY)"]
        O1[Officer Opens Web Portal /] --> O2{Valid Officer JWT?}
        O2 -- No --> O3[Officer Login: Employee Email + Password]
        O3 --> O4[Issue HTTP-Only Officer JWT Cookie]
        O4 --> O5[Officer Command Center /dashboard]
        O2 -- Yes --> O5
        O5 --> O6[3D Ward View + Property Details + Tax Status]
        O5 --> O7[Receipts, Invoices & Acknowledgements Ledger]
        O5 --> O8[Counter Payment / Assessment Management]
    end

    subgraph DB_ENGINE["PostgreSQL + Prisma ACID Ledger"]
        D1[(prisma.$transaction)]
        D2[Update TaxRecord = PAID]
        D3[Insert Payment: WHATSAPP or OFFICER_COUNTER]
        D4[Generate Invoice + Acknowledgement + Receipt + Snapshot]
        D5[Write AuditLog]
        D1 --> D2 --> D3 --> D4 --> D5
    end

    C8 --> D1
    O8 --> D1
    D4 --> C9[Send Invoice & ACK to Citizen on WhatsApp]
    D4 --> O5
```

## 2. WhatsApp Chatbot State Machine

```mermaid
stateDiagram-v2
    [*] --> IDLE
    IDLE --> MENU: Citizen sends Hi / Start
    MENU --> VIEW_TAXES: View Taxes & Dues
    VIEW_TAXES --> SELECT_TAX: Choose View & Pay
    SELECT_TAX --> CONFIRM_PAY: Pick Property or Shop Bill #
    CONFIRM_PAY --> COMPLETED: Confirm Pay (ACID Tx)
    CONFIRM_PAY --> MENU: Cancel
    COMPLETED --> MENU: Main Menu / View Paid Receipts
```
