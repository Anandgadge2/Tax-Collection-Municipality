import {
  EnquiryCategory,
  PaymentChannel,
  Prisma,
  TaxStatus,
} from "@prisma/client";
import { prisma } from "./prisma";
import { categoryLabel, processTaxPayment } from "./tax-service";

export interface BotQuickReply {
  label: string;
  value: string;
}

export interface BotResponse {
  replyText: string;
  quickReplies: BotQuickReply[];
  step: string;
  synced: boolean;
  invoice?: {
    invoiceNumber: string;
    acknowledgementNumber: string;
    receiptNumber: string;
    transactionRef: string;
    amount: number;
    taxTitle: string;
    assessmentId: string;
    parcelOrShopNo: string;
    paidAt: string;
  };
}

/**
 * Pure ASCII INR formatter so PostgreSQL WIN1252 databases never fail with 22P05.
 */
function formatBotINR(amount: number | Prisma.Decimal): string {
  const num = Number(amount);
  return `Rs. ${new Intl.NumberFormat("en-IN", {
    maximumFractionDigits: 0,
  }).format(num)}`;
}

/**
 * Strips 4-byte emojis / non-WIN1252 characters before persisting to PostgreSQL.
 */
function sanitizeForDb(text: string): string {
  return text.replace(/[^\x09\x0A\x0D\x20-\x7E]/g, "");
}

export function normalizePhone(phone: string): string {
  const digits = phone.replace(/[^\d]/g, "");
  if (!digits) return "";
  if (digits.length === 10) return `+91${digits}`;
  if (digits.startsWith("91") && digits.length === 12) return `+${digits}`;
  return `+${digits}`;
}

function enquiryCategoryLabel(cat: EnquiryCategory): string {
  switch (cat) {
    case "BILLING_DISPUTE":
      return "Billing Dispute";
    case "PENALTY_WAIVER":
      return "Penalty Waiver";
    case "PROPERTY_CORRECTION":
      return "Property Correction";
    case "RECEIPT_ISSUE":
      return "Receipt / Invoice Issue";
    case "GENERAL_ENQUIRY":
      return "General Enquiry";
  }
}

async function findCitizenByPhone(rawPhone: string) {
  const normalized = normalizePhone(rawPhone);
  const digitsOnly = rawPhone.replace(/[^\d]/g, "");
  const last10 = digitsOnly.slice(-10);

  return prisma.citizen.findFirst({
    where: {
      OR: [
        { phone: rawPhone },
        { phone: normalized },
        ...(last10.length === 10 ? [{ phone: { endsWith: last10 } }] : []),
      ],
    },
    include: {
      properties: true,
      taxRecords: {
        orderBy: { dueDate: "asc" },
        include: {
          property: true,
          payment: {
            include: { invoice: true },
          },
        },
      },
    },
  });
}

export async function handleWhatsAppMessage(
  rawPhone: string,
  incomingText: string
): Promise<BotResponse> {
  const phone = normalizePhone(rawPhone);
  const text = sanitizeForDb(incomingText.trim()) || "hi";
  const lower = text.toLowerCase();

  const session = await prisma.whatsAppSession.upsert({
    where: { phone },
    update: {},
    create: { phone, step: "IDLE" },
  });

  await prisma.chatMessage.create({
    data: {
      sessionId: session.id,
      sender: "USER",
      text,
    },
  });

  const citizen = await findCitizenByPhone(phone);

  // Handle Enquiry Input even if citizen is unregistered
  if (
    session.step === "ENQUIRY_INPUT" &&
    lower !== "cancel" &&
    lower !== "menu" &&
    lower !== "hi"
  ) {
    const rawCat = session.selectedTaxId?.startsWith("ENQ_CAT:")
      ? session.selectedTaxId.replace("ENQ_CAT:", "")
      : "GENERAL_ENQUIRY";
    const category = Object.values(EnquiryCategory).includes(
      rawCat as EnquiryCategory
    )
      ? (rawCat as EnquiryCategory)
      : EnquiryCategory.GENERAL_ENQUIRY;

    const year = new Date().getFullYear();
    const code = `ENQ-${year}-${Math.floor(1000 + Math.random() * 9000)}`;
    const subject = `${enquiryCategoryLabel(category)}: ${text.slice(0, 48)}${
      text.length > 48 ? "..." : ""
    }`;

    const createdEnquiry = await prisma.citizenEnquiry.create({
      data: {
        enquiryCode: code,
        citizenId: citizen?.id ?? null,
        phone,
        category,
        subject,
        message: text,
        status: "OPEN",
      },
    });

    await prisma.auditLog.create({
      data: {
        actorType: "WHATSAPP_BOT",
        action: "CITIZEN_ENQUIRY_SUBMITTED",
        entityType: "CitizenEnquiry",
        entityId: createdEnquiry.id,
        details: {
          enquiryCode: code,
          phone,
          category,
        },
      },
    });

    const replyText =
      `[OPEN] *Enquiry Submitted Successfully*\n\n` +
      `- Ticket ID: *${code}*\n` +
      `- Category: ${enquiryCategoryLabel(category)}\n` +
      `- Status: *OPEN* (Synced to Municipality Officer Portal)\n\n` +
      `An authorized Municipal Officer will review your request and update the status shortly. Type *enquiry status* anytime to check updates.`;

    const quickReplies: BotQuickReply[] = citizen
      ? [
          { label: "Check Enquiry Status", value: "enquiry status" },
          { label: "View Taxes & Dues", value: "view taxes" },
          { label: "Main Menu", value: "menu" },
        ]
      : [
          { label: "Check Enquiry Status", value: "enquiry status" },
          { label: "Submit Another Enquiry", value: "enquiry" },
        ];

    const cleanReply = sanitizeForDb(replyText);

    await prisma.whatsAppSession.update({
      where: { id: session.id },
      data: { step: "MENU", selectedTaxId: null },
    });

    await prisma.chatMessage.create({
      data: {
        sessionId: session.id,
        sender: "BOT",
        text: cleanReply,
        metadata: { quickReplies } as unknown as Prisma.InputJsonValue,
      },
    });

    return {
      replyText: cleanReply,
      quickReplies,
      step: "MENU",
      synced: true,
    };
  }

  // Handle Enquiry Category Selection (works for both linked and unlinked citizens)
  if (
    lower === "enquiry" ||
    lower === "support" ||
    lower === "help" ||
    lower === "submit enquiry"
  ) {
    const replyText =
      `*Submit a Citizen Enquiry / Support Request*\n\n` +
      `Your enquiry goes directly to the Municipality Officer Portal for review and status updates.\n\n` +
      `Select a category below:`;
    const quickReplies: BotQuickReply[] = [
      { label: "Penalty Waiver / Billing", value: "enq:PENALTY_WAIVER" },
      { label: "Property / Shop Correction", value: "enq:PROPERTY_CORRECTION" },
      { label: "Receipt / Invoice Issue", value: "enq:RECEIPT_ISSUE" },
      { label: "General Municipal Enquiry", value: "enq:GENERAL_ENQUIRY" },
      { label: "Cancel", value: "menu" },
    ];
    const cleanReply = sanitizeForDb(replyText);

    await prisma.whatsAppSession.update({
      where: { id: session.id },
      data: { step: "SELECT_ENQUIRY_CATEGORY", selectedTaxId: null },
    });
    await prisma.chatMessage.create({
      data: {
        sessionId: session.id,
        sender: "BOT",
        text: cleanReply,
        metadata: { quickReplies } as unknown as Prisma.InputJsonValue,
      },
    });

    return {
      replyText: cleanReply,
      quickReplies,
      step: "SELECT_ENQUIRY_CATEGORY",
      synced: true,
    };
  }

  if (lower.startsWith("enq:")) {
    const catKey = text.split(":")[1]?.trim().toUpperCase() || "GENERAL_ENQUIRY";
    const category = Object.values(EnquiryCategory).includes(
      catKey as EnquiryCategory
    )
      ? (catKey as EnquiryCategory)
      : EnquiryCategory.GENERAL_ENQUIRY;

    const replyText =
      `*Category Selected: ${enquiryCategoryLabel(category)}*\n\n` +
      `Please type your enquiry details (mention Assessment ID or Parcel/Shop No if applicable):`;
    const quickReplies: BotQuickReply[] = [{ label: "Cancel", value: "menu" }];
    const cleanReply = sanitizeForDb(replyText);

    await prisma.whatsAppSession.update({
      where: { id: session.id },
      data: {
        step: "ENQUIRY_INPUT",
        selectedTaxId: `ENQ_CAT:${category}`,
      },
    });
    await prisma.chatMessage.create({
      data: {
        sessionId: session.id,
        sender: "BOT",
        text: cleanReply,
        metadata: { quickReplies } as unknown as Prisma.InputJsonValue,
      },
    });

    return {
      replyText: cleanReply,
      quickReplies,
      step: "ENQUIRY_INPUT",
      synced: true,
    };
  }

  if (lower === "enquiry status" || lower === "my enquiries") {
    const enquiries = await prisma.citizenEnquiry.findMany({
      where: { phone },
      orderBy: { createdAt: "desc" },
      take: 5,
    });

    let replyText = "";
    if (enquiries.length === 0) {
      replyText = `No enquiries found for *${phone}*. Tap *Submit Enquiry* to raise a request.`;
    } else {
      const lines = enquiries.map(
        (e, idx) =>
          `${idx + 1}. *${e.enquiryCode}* [${e.status}]\n` +
          `   ${e.subject}\n` +
          (e.officerNotes
            ? `   Officer Note: _${e.officerNotes}_`
            : `   Status: Awaiting officer action`)
      );
      replyText = `*Your Recent Enquiries (${phone}):*\n\n${lines.join("\n\n")}`;
    }

    const quickReplies: BotQuickReply[] = [
      { label: "Submit Enquiry", value: "enquiry" },
      { label: "View Taxes & Dues", value: "view taxes" },
      { label: "Main Menu", value: "menu" },
    ];
    const cleanReply = sanitizeForDb(replyText);

    await prisma.whatsAppSession.update({
      where: { id: session.id },
      data: { step: "MENU", selectedTaxId: null },
    });
    await prisma.chatMessage.create({
      data: {
        sessionId: session.id,
        sender: "BOT",
        text: cleanReply,
        metadata: { quickReplies } as unknown as Prisma.InputJsonValue,
      },
    });

    return {
      replyText: cleanReply,
      quickReplies,
      step: "MENU",
      synced: true,
    };
  }

  if (!citizen) {
    const reply = sanitizeForDb(
      `Welcome to *CivicTax Municipal WhatsApp Bot*\n\n` +
        `We could not find a registered citizen property/shop profile for *${phone}*.\n` +
        `Please verify your registered 10-digit mobile number or contact the Municipal Office.`
    );
    const quickReplies: BotQuickReply[] = [
      { label: "Retry Lookup", value: "hi" },
    ];
    await prisma.whatsAppSession.update({
      where: { id: session.id },
      data: { step: "UNLINKED", selectedTaxId: null },
    });
    await prisma.chatMessage.create({
      data: {
        sessionId: session.id,
        sender: "BOT",
        text: reply,
        metadata: { quickReplies } as unknown as Prisma.InputJsonValue,
      },
    });
    return {
      replyText: reply,
      quickReplies,
      step: "UNLINKED",
      synced: false,
    };
  }

  const pendingTaxes = citizen.taxRecords.filter(
    (t) => t.status !== TaxStatus.PAID
  );
  const paidTaxes = citizen.taxRecords.filter(
    (t) => t.status === TaxStatus.PAID
  );
  const totalDue = pendingTaxes.reduce(
    (sum, t) => sum + Number(t.totalAmount),
    0
  );

  let nextStep = session.step;
  let selectedTaxId = session.selectedTaxId;
  let replyText = "";
  let quickReplies: BotQuickReply[] = [];
  let invoiceData: BotResponse["invoice"] | undefined;

  if (
    lower === "hi" ||
    lower === "hello" ||
    lower === "menu" ||
    lower === "start" ||
    lower === "cancel" ||
    lower === "reset"
  ) {
    nextStep = "MENU";
    selectedTaxId = null;
    replyText =
      `Hello *${citizen.name}* (${citizen.citizenId} | ${citizen.wardNo})\n` +
      `Your municipal property & shop tax records are synced.\n\n` +
      `*Tax Summary:*\n` +
      `- Registered Properties/Shops: *${citizen.properties.length}*\n` +
      `- Pending/Overdue Bills: *${pendingTaxes.length}*\n` +
      `- Total Tax Due: *${formatBotINR(totalDue)}*\n` +
      `- Paid Receipts: *${paidTaxes.length}*\n\n` +
      `Choose an option below:`;
    quickReplies = [
      { label: "View Taxes & Dues", value: "view taxes" },
      { label: "View & Pay", value: "view and pay" },
      { label: "Paid Receipts & Invoices", value: "history" },
    ];
  } else if (
    lower === "history" ||
    lower === "paid" ||
    lower === "invoices" ||
    lower.includes("receipt") ||
    lower.includes("acknowledgement")
  ) {
    nextStep = "MENU";
    if (paidTaxes.length === 0) {
      replyText = `You have no paid tax invoices yet.`;
    } else {
      const lines = paidTaxes.map((t, idx) => {
        const inv = t.payment?.invoice;
        return (
          `${idx + 1}. *${categoryLabel(t.category)}* (${t.assessmentId})\n` +
          `   Property/Shop: ${t.property.parcelOrShopNo}\n` +
          `   Amount: ${formatBotINR(t.totalAmount)} via ${
            t.payment?.channel ?? "WHATSAPP"
          }\n` +
          `   Invoice: ${inv?.invoiceNumber ?? "N/A"}\n` +
          `   Receipt: ${inv?.receiptNumber ?? "N/A"}\n` +
          `   Ack ID: ${inv?.acknowledgementNumber ?? "N/A"}`
        );
      });
      replyText = `*Your Paid Tax Invoices, Receipts & Acknowledgements:*\n\n${lines.join(
        "\n\n"
      )}`;
    }
    quickReplies = [
      { label: "View & Pay Dues", value: "view and pay" },
      { label: "Submit Enquiry", value: "enquiry" },
      { label: "Main Menu", value: "menu" },
    ];
  } else if (
    lower === "view taxes" ||
    lower === "tax" ||
    lower === "taxes" ||
    lower === "dues" ||
    lower === "how much tax"
  ) {
    if (pendingTaxes.length === 0) {
      nextStep = "MENU";
      replyText = `Great news, *${citizen.name}*! All your municipal taxes are *PAID*.\nTotal Due: *Rs. 0*`;
      quickReplies = [
        { label: "Paid Receipts & Invoices", value: "history" },
        { label: "Submit Enquiry", value: "enquiry" },
        { label: "Main Menu", value: "menu" },
      ];
    } else {
      nextStep = "SELECT_TAX";
      const lines = pendingTaxes.map(
        (t, idx) =>
          `*${idx + 1}. ${categoryLabel(t.category)}* [${t.status}]\n` +
          `   Assessment: ${t.assessmentId} | Unit: ${t.property.parcelOrShopNo}\n` +
          `   Base: ${formatBotINR(t.baseAmount)} + Penalty: ${formatBotINR(
            t.penaltyAmount
          )}\n` +
          `   *Payable: ${formatBotINR(t.totalAmount)}*`
      );
      replyText =
        `*Pending Municipal Taxes for ${citizen.name}:*\n\n` +
        `${lines.join("\n\n")}\n\n` +
        `*Total Payable: ${formatBotINR(totalDue)}*\n\n` +
        `Tap a *View & Pay* option below or reply with the item number (e.g. *1*):`;
      quickReplies = [
        ...pendingTaxes.map((t, idx) => ({
          label: `View & Pay #${idx + 1} (${formatBotINR(t.totalAmount)})`,
          value: `pay ${idx + 1}`,
        })),
        { label: "Submit Enquiry", value: "enquiry" },
        { label: "Main Menu", value: "menu" },
      ];
    }
  } else if (
    lower === "view and pay" ||
    lower === "view & pay" ||
    lower === "pay"
  ) {
    if (pendingTaxes.length === 0) {
      nextStep = "MENU";
      replyText = `You have *Rs. 0* pending dues! Everything is already paid.`;
      quickReplies = [
        { label: "Paid Receipts & Invoices", value: "history" },
        { label: "Main Menu", value: "menu" },
      ];
    } else {
      nextStep = "SELECT_TAX";
      const lines = pendingTaxes.map(
        (t, idx) =>
          `*${idx + 1}. ${categoryLabel(t.category)}* - *${formatBotINR(
            t.totalAmount
          )}* (${t.property.parcelOrShopNo})`
      );
      replyText =
        `*View & Pay - Select a Tax Bill:*\n\n` +
        `${lines.join("\n")}\n\n` +
        `Select which bill you want to view & pay:`;
      quickReplies = [
        ...pendingTaxes.map((t, idx) => ({
          label: `Pay #${idx + 1}: ${categoryLabel(t.category)}`,
          value: `pay ${idx + 1}`,
        })),
        { label: "Cancel", value: "menu" },
      ];
    }
  } else if (
    lower.startsWith("pay ") ||
    lower.startsWith("#") ||
    /^\d+$/.test(lower)
  ) {
    if (pendingTaxes.length === 0) {
      nextStep = "MENU";
      selectedTaxId = null;
      replyText = `You have *Rs. 0* pending dues! Everything is already paid.`;
      quickReplies = [
        { label: "Paid Receipts & Invoices", value: "history" },
        { label: "Main Menu", value: "menu" },
      ];
    } else {
      const numStr = lower.replace(/pay|#/g, "").trim();
      const index = parseInt(numStr, 10) - 1;
      const chosen = Number.isNaN(index) ? undefined : pendingTaxes[index];

      if (!chosen) {
        replyText = `Invalid selection. Please pick a valid pending tax number (1 to ${pendingTaxes.length}).`;
        quickReplies = [
          ...pendingTaxes.map((t, idx) => ({
            label: `View & Pay #${idx + 1}`,
            value: `pay ${idx + 1}`,
          })),
          { label: "Main Menu", value: "menu" },
        ];
      } else {
        nextStep = "CONFIRM_PAY";
        selectedTaxId = chosen.id;
        replyText =
          `*Tax Bill Breakdown (View & Pay)*\n\n` +
          `- Category: *${categoryLabel(chosen.category)}*\n` +
          `- Assessment ID: ${chosen.assessmentId}\n` +
          `- Parcel / Shop No: ${chosen.property.parcelOrShopNo} (${chosen.property.wardNo})\n` +
          `- Address: ${chosen.property.address}\n` +
          `- Financial Year: ${chosen.financialYear}\n` +
          `- Base Tax: ${formatBotINR(chosen.baseAmount)}\n` +
          `- Late Penalty: ${formatBotINR(chosen.penaltyAmount)}\n` +
          `- *Total Payable: ${formatBotINR(chosen.totalAmount)}*\n\n` +
          `Confirm to pay now and generate your *Invoice, Receipt & Acknowledgement*:`;
        quickReplies = [
          {
            label: `Confirm Pay ${formatBotINR(chosen.totalAmount)}`,
            value: "confirm pay",
          },
          { label: "Back to Taxes", value: "view taxes" },
          { label: "Cancel", value: "menu" },
        ];
      }
    }
  } else if (
    (lower === "confirm pay" || lower === "confirm" || lower === "yes") &&
    session.step === "CONFIRM_PAY" &&
    session.selectedTaxId
  ) {
    try {
      const result = await processTaxPayment(
        session.selectedTaxId,
        PaymentChannel.WHATSAPP
      );

      nextStep = "COMPLETED";
      selectedTaxId = null;

      const inv = result.invoice;
      invoiceData = inv
        ? {
            invoiceNumber: inv.invoiceNumber,
            acknowledgementNumber: inv.acknowledgementNumber,
            receiptNumber: inv.receiptNumber,
            transactionRef: result.payment.transactionRef,
            amount: Number(result.payment.amount),
            taxTitle: result.taxRecord.title,
            assessmentId: result.taxRecord.assessmentId,
            parcelOrShopNo: result.taxRecord.property.parcelOrShopNo,
            paidAt: result.payment.paidAt.toISOString(),
          }
        : undefined;

      replyText =
        `[PAID] *Payment Successful!*\n\n` +
        `Your payment has been recorded and *synced to the Municipality Officer Portal*.\n\n` +
        `*Official Tax Invoice, Receipt & Acknowledgement*\n` +
        `- Tax: *${result.taxRecord.title}*\n` +
        `- Assessment ID: ${result.taxRecord.assessmentId}\n` +
        `- Unit: ${result.taxRecord.property.parcelOrShopNo}\n` +
        `- Amount Paid: *${formatBotINR(result.payment.amount)}*\n` +
        `- Channel: *WHATSAPP*\n` +
        `- Invoice No: ${inv?.invoiceNumber}\n` +
        `- Receipt No: ${inv?.receiptNumber}\n` +
        `- Acknowledgement No: ${inv?.acknowledgementNumber}\n` +
        `- Transaction Ref: ${result.payment.transactionRef}`;

      quickReplies = [
        { label: "View Remaining Taxes", value: "view taxes" },
        { label: "Paid Receipts & Invoices", value: "history" },
        { label: "Main Menu", value: "menu" },
      ];
    } catch (err) {
      nextStep = "MENU";
      selectedTaxId = null;
      const errMsg =
        err instanceof Error
          ? err.message
          : "Unable to process this payment right now.";
      replyText =
        `*Payment Could Not Be Completed*\n\n` +
        `${errMsg}\n\n` +
        `Please review your current pending dues or paid receipts below:`;
      quickReplies = [
        { label: "View Taxes & Dues", value: "view taxes" },
        { label: "Paid Receipts & Invoices", value: "history" },
        { label: "Main Menu", value: "menu" },
      ];
    }
  } else {
    nextStep = "MENU";
    replyText =
      `Here is what I can help you with on *CivicTax WhatsApp*:\n` +
      `- Type *view taxes* to check your Property & Shop Rent dues\n` +
      `- Type *view and pay* to settle any pending tax\n` +
      `- Type *history* to view your Invoices, Receipts & Acknowledgements\n` +
      `- Type *enquiry* to send a request or dispute to a Municipal Officer`;
    quickReplies = [
      { label: "View Taxes & Dues", value: "view taxes" },
      { label: "View & Pay", value: "view and pay" },
      { label: "Paid Receipts & Invoices", value: "history" },
      { label: "Submit Enquiry", value: "enquiry" },
    ];
  }

  const cleanReply = sanitizeForDb(replyText);

  await prisma.whatsAppSession.update({
    where: { id: session.id },
    data: { step: nextStep, selectedTaxId },
  });

  await prisma.chatMessage.create({
    data: {
      sessionId: session.id,
      sender: "BOT",
      text: cleanReply,
      metadata: (invoiceData
        ? { invoice: invoiceData, quickReplies }
        : { quickReplies }) as unknown as Prisma.InputJsonValue,
    },
  });

  return {
    replyText: cleanReply,
    quickReplies,
    step: nextStep,
    synced: true,
    invoice: invoiceData,
  };
}
