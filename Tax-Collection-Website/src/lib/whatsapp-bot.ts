import {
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

export interface BotInvoiceSummary {
  invoiceNumber: string;
  acknowledgementNumber: string;
  receiptNumber: string;
  transactionRef: string;
  amount: number;
  taxTitle: string;
  assessmentId: string;
  parcelOrShopNo: string;
  paidAt: string;
}

export interface BotResponse {
  replyText: string;
  quickReplies: BotQuickReply[];
  step: string;
  synced: boolean;
  invoice?: BotInvoiceSummary;
  invoices?: BotInvoiceSummary[];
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
  let invoicesData: BotInvoiceSummary[] | undefined;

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
      const historyInvoices = paidTaxes
        .filter((t) => t.payment?.invoice)
        .map((t) => ({
          invoiceNumber: t.payment!.invoice!.invoiceNumber,
          acknowledgementNumber: t.payment!.invoice!.acknowledgementNumber,
          receiptNumber: t.payment!.invoice!.receiptNumber,
          transactionRef: t.payment!.transactionRef,
          amount: Number(t.payment!.amount),
          taxTitle: t.title,
          assessmentId: t.assessmentId,
          parcelOrShopNo: t.property.parcelOrShopNo,
          paidAt: t.payment!.paidAt.toISOString(),
        }));
      if (historyInvoices.length > 0) {
        invoicesData = historyInvoices;
      }
    }
    quickReplies = [
      { label: "View & Pay Dues", value: "view and pay" },
      { label: "View Taxes & Dues", value: "view taxes" },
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
        { label: "Paid Receipts & Invoices", value: "history" },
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
      `- Type *history* to view & print your Invoices, Receipts & Acknowledgements`;
    quickReplies = [
      { label: "View Taxes & Dues", value: "view taxes" },
      { label: "View & Pay", value: "view and pay" },
      { label: "Paid Receipts & Invoices", value: "history" },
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
      metadata: {
        quickReplies,
        ...(invoiceData ? { invoice: invoiceData } : {}),
        ...(invoicesData ? { invoices: invoicesData } : {}),
      } as unknown as Prisma.InputJsonValue,
    },
  });

  return {
    replyText: cleanReply,
    quickReplies,
    step: nextStep,
    synced: true,
    invoice: invoiceData,
    invoices: invoicesData,
  };
}
