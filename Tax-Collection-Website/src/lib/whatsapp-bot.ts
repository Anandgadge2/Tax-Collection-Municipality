import {
  PaymentChannel,
  Prisma,
  TaxStatus,
} from "@prisma/client";
import { prisma } from "./prisma";
import { categoryLabel, processTaxPayment } from "./tax-service";

import {
  BotLang,
  encodeAsciiUnicode,
  localizedCategoryLabel,
} from "./whatsapp-i18n";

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

export interface BotI18nText {
  en: string;
  hi: string;
  or: string;
}

export interface BotResponse {
  replyText: string;
  i18n?: BotI18nText;
  lang?: BotLang;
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
  incomingText: string,
  lang: BotLang = "en"
): Promise<BotResponse> {
  const phone = normalizePhone(rawPhone);
  const text = sanitizeForDb(incomingText.trim()) || "hi";
  const lower = text.toLowerCase();

  let activeLang: BotLang = lang;
  if (lower === "lang:hi" || lower === "hindi") activeLang = "hi";
  else if (lower === "lang:or" || lower === "odia" || lower === "oriya")
    activeLang = "or";
  else if (lower === "lang:en" || lower === "english") activeLang = "en";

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
    const i18n: BotI18nText = {
      en:
        `Welcome to *CivicTax Municipal WhatsApp Bot*\n\n` +
        `We could not find a registered citizen property/shop profile for *${phone}*.\n` +
        `Please verify your registered 10-digit mobile number or contact the Municipal Office.`,
      hi:
        `*CivicTax नगरपालिका WhatsApp बॉट* में आपका स्वागत है\n\n` +
        `*${phone}* के लिए कोई पंजीकृत नागरिक संपत्ति/दुकान प्रोफ़ाइल नहीं मिली।\n` +
        `कृपया अपना पंजीकृत 10-अंकीय मोबाइल नंबर जांचें या नगरपालिका कार्यालय से संपर्क करें।`,
      or:
        `*CivicTax ପୌରପାଳିକା WhatsApp ବଟ୍* କୁ ସ୍ୱାଗତ\n\n` +
        `*${phone}* ପାଇଁ କୌଣସି ପଞ୍ଜୀକୃତ ନାଗରିକ ସମ୍ପତ୍ତି/ଦୋକାନ ପ୍ରୋଫାଇଲ୍ ମିଳିଲା ନାହିଁ।\n` +
        `ଦୟାକରି ଆପଣଙ୍କର ପଞ୍ଜୀକୃତ 10-ଅଙ୍କ ବିଶିଷ୍ଟ ମୋବାଇଲ୍ ନମ୍ବର ଯାଞ୍ଚ କରନ୍ତୁ କିମ୍ବା ପୌରପାଳିକା କାର୍ଯ୍ୟାଳୟ ସହ ଯୋଗାଯୋଗ କରନ୍ତୁ।`,
    };
    const reply = sanitizeForDb(i18n.en);
    const encodedI18n: BotI18nText = {
      en: reply,
      hi: encodeAsciiUnicode(i18n.hi),
      or: encodeAsciiUnicode(i18n.or),
    };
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
        metadata: {
          quickReplies,
          i18n: encodedI18n,
        } as unknown as Prisma.InputJsonValue,
      },
    });
    return {
      replyText: reply,
      i18n,
      lang: activeLang,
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
  let i18n: BotI18nText = { en: "", hi: "", or: "" };
  let quickReplies: BotQuickReply[] = [];
  let invoiceData: BotResponse["invoice"] | undefined;
  let invoicesData: BotInvoiceSummary[] | undefined;

  if (
    lower === "hi" ||
    lower === "hello" ||
    lower === "menu" ||
    lower === "start" ||
    lower === "cancel" ||
    lower === "reset" ||
    lower === "lang:hi" ||
    lower === "lang:or" ||
    lower === "lang:en" ||
    lower === "hindi" ||
    lower === "odia" ||
    lower === "oriya" ||
    lower === "english"
  ) {
    nextStep = "MENU";
    selectedTaxId = null;
    i18n = {
      en:
        `Hello *${citizen.name}* (${citizen.citizenId} | ${citizen.wardNo})\n` +
        `Your municipal property & shop tax records are synced.\n\n` +
        `*Tax Summary:*\n` +
        `- Registered Properties/Shops: *${citizen.properties.length}*\n` +
        `- Pending/Overdue Bills: *${pendingTaxes.length}*\n` +
        `- Total Tax Due: *${formatBotINR(totalDue)}*\n` +
        `- Paid Receipts: *${paidTaxes.length}*\n\n` +
        `Choose an option below:`,
      hi:
        `नमस्ते *${citizen.name}* (${citizen.citizenId} | ${citizen.wardNo})\n` +
        `आपके नगरपालिका संपत्ति और दुकान कर रिकॉर्ड सिंक हो गए हैं।\n\n` +
        `*कर सारांश:*\n` +
        `- पंजीकृत संपत्तियां/दुकानें: *${citizen.properties.length}*\n` +
        `- लंबित/अतिदेय बिल: *${pendingTaxes.length}*\n` +
        `- कुल बकाया कर: *${formatBotINR(totalDue)}*\n` +
        `- भुगतान की गई रसीदें: *${paidTaxes.length}*\n\n` +
        `नीचे एक विकल्प चुनें:`,
      or:
        `ନମସ୍କାର *${citizen.name}* (${citizen.citizenId} | ${citizen.wardNo})\n` +
        `ଆପଣଙ୍କର ପୌରପାଳିକା ସମ୍ପତ୍ତି ଓ ଦୋକାନ ଟିକସ ରେକର୍ଡ ସିଙ୍କ୍ ହୋଇଛି।\n\n` +
        `*ଟିକସ ସାରାଂଶ:*\n` +
        `- ପଞ୍ଜୀକୃତ ସମ୍ପତ୍ତି/ଦୋକାନ: *${citizen.properties.length}*\n` +
        `- ବାକି/ଅତିଦେୟ ବିଲ୍: *${pendingTaxes.length}*\n` +
        `- ମୋଟ ବକେୟା ଟିକସ: *${formatBotINR(totalDue)}*\n` +
        `- ପୈଠ ହୋଇଥିବା ରସିଦ: *${paidTaxes.length}*\n\n` +
        `ତଳେ ଏକ ବିକଳ୍ପ ବାଛନ୍ତୁ:`,
    };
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
      i18n = {
        en: `You have no paid tax invoices yet.`,
        hi: `अभी तक आपकी कोई भुगतान की गई कर रसीद नहीं है।`,
        or: `ଏପର୍ଯ୍ୟନ୍ତ ଆପଣଙ୍କର କୌଣସି ପୈଠ ହୋଇଥିବା ଟିକସ ରସିଦ ନାହିଁ।`,
      };
    } else {
      const buildHistory = (l: BotLang) =>
        paidTaxes
          .map((t, idx) => {
            const inv = t.payment?.invoice;
            const cat = localizedCategoryLabel(t.category, l);
            const propLabel =
              l === "hi"
                ? "संपत्ति/दुकान"
                : l === "or"
                  ? "ସମ୍ପତ୍ତି/ଦୋକାନ"
                  : "Property/Shop";
            const amtLabel =
              l === "hi" ? "राशि" : l === "or" ? "ରାଶି" : "Amount";
            const invLabel =
              l === "hi" ? "चालान" : l === "or" ? "ଇନଭଏସ୍" : "Invoice";
            const rcpLabel =
              l === "hi" ? "रसीद" : l === "or" ? "ରସିଦ" : "Receipt";
            const ackLabel =
              l === "hi" ? "पावती ID" : l === "or" ? "ସ୍ୱୀକୃତି ID" : "Ack ID";
            return (
              `${idx + 1}. *${cat}* (${t.assessmentId})\n` +
              `   ${propLabel}: ${t.property.parcelOrShopNo}\n` +
              `   ${amtLabel}: ${formatBotINR(t.totalAmount)} (${
                t.payment?.channel ?? "WHATSAPP"
              })\n` +
              `   ${invLabel}: ${inv?.invoiceNumber ?? "N/A"}\n` +
              `   ${rcpLabel}: ${inv?.receiptNumber ?? "N/A"}\n` +
              `   ${ackLabel}: ${inv?.acknowledgementNumber ?? "N/A"}`
            );
          })
          .join("\n\n");

      i18n = {
        en: `*Your Paid Tax Invoices, Receipts & Acknowledgements:*\n\n${buildHistory("en")}`,
        hi: `*आपके भुगतान किए गए कर चालान, रसीदें और पावती:*\n\n${buildHistory("hi")}`,
        or: `*ଆପଣଙ୍କର ପୈଠ ହୋଇଥିବା ଟିକସ ଇନଭଏସ୍, ରସିଦ ଏବଂ ସ୍ୱୀକୃତି:*\n\n${buildHistory("or")}`,
      };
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
      i18n = {
        en: `Great news, *${citizen.name}*! All your municipal taxes are *PAID*.\nTotal Due: *Rs. 0*`,
        hi: `अच्छी खबर, *${citizen.name}*! आपके सभी नगरपालिका कर *भुगतान* हो चुके हैं।\nकुल बकाया: *Rs. 0*`,
        or: `ଶୁଭ ଖବର, *${citizen.name}*! ଆପଣଙ୍କର ସମସ୍ତ ପୌରପାଳିକା ଟିକସ *ପୈଠ* ହୋଇସାରିଛି।\nମୋଟ ବକେୟା: *Rs. 0*`,
      };
      quickReplies = [
        { label: "Paid Receipts & Invoices", value: "history" },
        { label: "Main Menu", value: "menu" },
      ];
    } else {
      nextStep = "SELECT_TAX";
      const buildPending = (l: BotLang) =>
        pendingTaxes
          .map((t, idx) => {
            const cat = localizedCategoryLabel(t.category, l);
            const assessLbl =
              l === "hi"
                ? "आकलन ID"
                : l === "or"
                  ? "ଆସେସମେଣ୍ଟ ID"
                  : "Assessment";
            const unitLbl =
              l === "hi" ? "इकाई" : l === "or" ? "ୟୁନିଟ୍" : "Unit";
            const baseLbl =
              l === "hi" ? "मूल कर" : l === "or" ? "ମୂଳ ଟିକସ" : "Base";
            const penLbl =
              l === "hi" ? "जुर्माना" : l === "or" ? "ଜରିମାନା" : "Penalty";
            const payLbl =
              l === "hi" ? "देय राशि" : l === "or" ? "ଦେୟ ରାଶି" : "Payable";
            return (
              `*${idx + 1}. ${cat}* [${t.status}]\n` +
              `   ${assessLbl}: ${t.assessmentId} | ${unitLbl}: ${t.property.parcelOrShopNo}\n` +
              `   ${baseLbl}: ${formatBotINR(t.baseAmount)} + ${penLbl}: ${formatBotINR(
                t.penaltyAmount
              )}\n` +
              `   *${payLbl}: ${formatBotINR(t.totalAmount)}*`
            );
          })
          .join("\n\n");

      i18n = {
        en:
          `*Pending Municipal Taxes for ${citizen.name}:*\n\n${buildPending("en")}\n\n` +
          `*Total Payable: ${formatBotINR(totalDue)}*\n\n` +
          `Tap a *View & Pay* option below or reply with the item number (e.g. *1*):`,
        hi:
          `*${citizen.name} के लिए लंबित नगरपालिका कर:*\n\n${buildPending("hi")}\n\n` +
          `*कुल देय राशि: ${formatBotINR(totalDue)}*\n\n` +
          `नीचे *देखें और भुगतान करें* चुनें या आइटम नंबर लिखें (जैसे *1*):`,
        or:
          `*${citizen.name} ଙ୍କ ପାଇଁ ବାକି ପୌରପାଳିକା ଟିକସ:*\n\n${buildPending("or")}\n\n` +
          `*ମୋଟ ଦେୟ ରାଶି: ${formatBotINR(totalDue)}*\n\n` +
          `ତଳେ *ଦେଖନ୍ତୁ ଓ ପୈଠ କରନ୍ତୁ* ବାଛନ୍ତୁ କିମ୍ବା ନମ୍ବର ଲେଖନ୍ତୁ (ଯେପରି *1*):`,
      };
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
      i18n = {
        en: `You have *Rs. 0* pending dues! Everything is already paid.`,
        hi: `आपका कोई बकाया नहीं (*Rs. 0*) है! सभी कर पहले ही भुगतान किए जा चुके हैं।`,
        or: `ଆପଣଙ୍କର *Rs. 0* ବକେୟା ଅଛି! ସବୁ ଟିକସ ପୂର୍ବରୁ ପୈଠ ହୋଇସାରିଛି।`,
      };
      quickReplies = [
        { label: "Paid Receipts & Invoices", value: "history" },
        { label: "Main Menu", value: "menu" },
      ];
    } else {
      nextStep = "SELECT_TAX";
      const buildList = (l: BotLang) =>
        pendingTaxes
          .map(
            (t, idx) =>
              `*${idx + 1}. ${localizedCategoryLabel(t.category, l)}* - *${formatBotINR(
                t.totalAmount
              )}* (${t.property.parcelOrShopNo})`
          )
          .join("\n");
      i18n = {
        en: `*View & Pay - Select a Tax Bill:*\n\n${buildList("en")}\n\nSelect which bill you want to view & pay:`,
        hi: `*देखें और भुगतान करें - कर बिल चुनें:*\n\n${buildList("hi")}\n\nचुनें कि आप कौन सा बिल देखना और भुगतान करना चाहते हैं:`,
        or: `*ଦେଖନ୍ତୁ ଓ ପୈଠ କରନ୍ତୁ - ଟିକସ ବିଲ୍ ବାଛନ୍ତୁ:*\n\n${buildList("or")}\n\nଆପଣ କେଉଁ ବିଲ୍ ଦେଖିବାକୁ ଓ ପୈଠ କରିବାକୁ ଚାହୁଁଛନ୍ତି ବାଛନ୍ତୁ:`,
      };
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
      i18n = {
        en: `You have *Rs. 0* pending dues! Everything is already paid.`,
        hi: `आपका कोई बकाया नहीं (*Rs. 0*) है! सभी कर पहले ही भुगतान किए जा चुके हैं।`,
        or: `ଆପଣଙ୍କର *Rs. 0* ବକେୟା ଅଛି! ସବୁ ଟିକସ ପୂର୍ବରୁ ପୈଠ ହୋଇସାରିଛି।`,
      };
      quickReplies = [
        { label: "Paid Receipts & Invoices", value: "history" },
        { label: "Main Menu", value: "menu" },
      ];
    } else {
      const numStr = lower.replace(/pay|#/g, "").trim();
      const index = parseInt(numStr, 10) - 1;
      const chosen = Number.isNaN(index) ? undefined : pendingTaxes[index];

      if (!chosen) {
        i18n = {
          en: `Invalid selection. Please pick a valid pending tax number (1 to ${pendingTaxes.length}).`,
          hi: `अमान्य चयन। कृपया एक मान्य लंबित कर संख्या चुनें (1 से ${pendingTaxes.length})।`,
          or: `ଅବୈଧ ଚୟନ। ଦୟାକରି ଏକ ବୈଧ ବାକି ଟିକସ ନମ୍ବର ବାଛନ୍ତୁ (1 ରୁ ${pendingTaxes.length})।`,
        };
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
        i18n = {
          en:
            `*Tax Bill Breakdown (View & Pay)*\n\n` +
            `- Category: *${localizedCategoryLabel(chosen.category, "en")}*\n` +
            `- Assessment ID: ${chosen.assessmentId}\n` +
            `- Parcel / Shop No: ${chosen.property.parcelOrShopNo} (${chosen.property.wardNo})\n` +
            `- Address: ${chosen.property.address}\n` +
            `- Financial Year: ${chosen.financialYear}\n` +
            `- Base Tax: ${formatBotINR(chosen.baseAmount)}\n` +
            `- Late Penalty: ${formatBotINR(chosen.penaltyAmount)}\n` +
            `- *Total Payable: ${formatBotINR(chosen.totalAmount)}*\n\n` +
            `Confirm to pay now and generate your *Invoice, Receipt & Acknowledgement*:`,
          hi:
            `*कर बिल विवरण (देखें और भुगतान करें)*\n\n` +
            `- श्रेणी: *${localizedCategoryLabel(chosen.category, "hi")}*\n` +
            `- आकलन ID: ${chosen.assessmentId}\n` +
            `- पार्सल / दुकान नं.: ${chosen.property.parcelOrShopNo} (${chosen.property.wardNo})\n` +
            `- पता: ${chosen.property.address}\n` +
            `- वित्तीय वर्ष: ${chosen.financialYear}\n` +
            `- मूल कर: ${formatBotINR(chosen.baseAmount)}\n` +
            `- विलंब जुर्माना: ${formatBotINR(chosen.penaltyAmount)}\n` +
            `- *कुल देय राशि: ${formatBotINR(chosen.totalAmount)}*\n\n` +
            `अभी भुगतान करने और अपना *चालान, रसीद और पावती* प्राप्त करने की पुष्टि करें:`,
          or:
            `*ଟିକସ ବିଲ୍ ବିବରଣୀ (ଦେଖନ୍ତୁ ଓ ପୈଠ କରନ୍ତୁ)*\n\n` +
            `- ବର୍ଗ: *${localizedCategoryLabel(chosen.category, "or")}*\n` +
            `- ଆସେସମେଣ୍ଟ ID: ${chosen.assessmentId}\n` +
            `- ପ୍ଲଟ୍ / ଦୋକାନ ନଂ: ${chosen.property.parcelOrShopNo} (${chosen.property.wardNo})\n` +
            `- ଠିକଣା: ${chosen.property.address}\n` +
            `- ଆର୍ଥିକ ବର୍ଷ: ${chosen.financialYear}\n` +
            `- ମୂଳ ଟିକସ: ${formatBotINR(chosen.baseAmount)}\n` +
            `- ବିଳମ୍ବ ଜରିମାନା: ${formatBotINR(chosen.penaltyAmount)}\n` +
            `- *ମୋଟ ଦେୟ ରାଶି: ${formatBotINR(chosen.totalAmount)}*\n\n` +
            `ଏବେ ପୈଠ କରିବାକୁ ଓ ଆପଣଙ୍କର *ଇନଭଏସ୍, ରସିଦ ଏବଂ ସ୍ୱୀକୃତି* ପାଇବାକୁ ନିଶ୍ଚିତ କରନ୍ତୁ:`,
        };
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

      i18n = {
        en:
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
          `- Transaction Ref: ${result.payment.transactionRef}`,
        hi:
          `[PAID] *भुगतान सफल रहा!*\n\n` +
          `आपका भुगतान दर्ज कर लिया गया है और *नगरपालिका अधिकारी पोर्टल से सिंक* हो गया है।\n\n` +
          `*आधिकारिक कर चालान, रसीद और पावती*\n` +
          `- कर: *${result.taxRecord.title}*\n` +
          `- आकलन ID: ${result.taxRecord.assessmentId}\n` +
          `- इकाई: ${result.taxRecord.property.parcelOrShopNo}\n` +
          `- भुगतान राशि: *${formatBotINR(result.payment.amount)}*\n` +
          `- माध्यम: *WHATSAPP*\n` +
          `- चालान नं.: ${inv?.invoiceNumber}\n` +
          `- रसीद नं.: ${inv?.receiptNumber}\n` +
          `- पावती नं.: ${inv?.acknowledgementNumber}\n` +
          `- लेनदेन संदर्भ: ${result.payment.transactionRef}`,
        or:
          `[PAID] *ଟିକସ ପୈଠ ସଫଳ ହେଲା!*\n\n` +
          `ଆପଣଙ୍କର ପୈଠ ରେକର୍ଡ ହୋଇଛି ଏବଂ *ପୌରପାଳିକା ଅଫିସର ପୋର୍ଟାଲ ସହ ସିଙ୍କ୍* ହୋଇଛି।\n\n` +
          `*ଅଫିସିଆଲ୍ ଟିକସ ଇନଭଏସ୍, ରସିଦ ଏବଂ ସ୍ୱୀକୃତି*\n` +
          `- ଟିକସ: *${result.taxRecord.title}*\n` +
          `- ଆସେସମେଣ୍ଟ ID: ${result.taxRecord.assessmentId}\n` +
          `- ୟୁନିଟ୍: ${result.taxRecord.property.parcelOrShopNo}\n` +
          `- ପୈଠ ରାଶି: *${formatBotINR(result.payment.amount)}*\n` +
          `- ମାଧ୍ୟମ: *WHATSAPP*\n` +
          `- ଇନଭଏସ୍ ନଂ: ${inv?.invoiceNumber}\n` +
          `- ରସିଦ ନଂ: ${inv?.receiptNumber}\n` +
          `- ସ୍ୱୀକୃତି ନଂ: ${inv?.acknowledgementNumber}\n` +
          `- ଟ୍ରାଞ୍ଜାକ୍ସନ୍ Ref: ${result.payment.transactionRef}`,
      };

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
      i18n = {
        en:
          `*Payment Could Not Be Completed*\n\n${errMsg}\n\n` +
          `Please review your current pending dues or paid receipts below:`,
        hi:
          `*भुगतान पूरा नहीं हो सका*\n\n${errMsg}\n\n` +
          `कृपया नीचे अपने वर्तमान लंबित बकाया या भुगतान रसीदें देखें:`,
        or:
          `*ପୈଠ ସମ୍ପୂର୍ଣ୍ଣ ହୋଇପାରିଲା ନାହିଁ*\n\n${errMsg}\n\n` +
          `ଦୟାକରି ତଳେ ଆପଣଙ୍କର ବର୍ତ୍ତମାନର ବାକି ଟିକସ କିମ୍ବା ପୈଠ ରସିଦ ଦେଖନ୍ତୁ:`,
      };
      quickReplies = [
        { label: "View Taxes & Dues", value: "view taxes" },
        { label: "Paid Receipts & Invoices", value: "history" },
        { label: "Main Menu", value: "menu" },
      ];
    }
  } else {
    nextStep = "MENU";
    i18n = {
      en:
        `Here is what I can help you with on *CivicTax WhatsApp*:\n` +
        `- Type *view taxes* to check your Property & Shop Rent dues\n` +
        `- Type *view and pay* to settle any pending tax\n` +
        `- Type *history* to view & print your Invoices, Receipts & Acknowledgements`,
      hi:
        `*CivicTax WhatsApp* पर मैं आपकी इन कामों में मदद कर सकता हूँ:\n` +
        `- अपनी संपत्ति और दुकान किराया बकाया देखने के लिए *view taxes* लिखें\n` +
        `- किसी भी लंबित कर का भुगतान करने के लिए *view and pay* लिखें\n` +
        `- अपने चालान, रसीदें और पावती देखने व प्रिंट करने के लिए *history* लिखें`,
      or:
        `*CivicTax WhatsApp* ରେ ମୁଁ ଆପଣଙ୍କୁ ନିମ୍ନଲିଖିତ ସାହାଯ୍ୟ କରିପାରିବି:\n` +
        `- ଆପଣଙ୍କର ସମ୍ପତ୍ତି ଓ ଦୋକାନ ଭଡ଼ା ବକେୟା ଦେଖିବାକୁ *view taxes* ଲେଖନ୍ତୁ\n` +
        `- କୌଣସି ବାକି ଟିକସ ପୈଠ କରିବାକୁ *view and pay* ଲେଖନ୍ତୁ\n` +
        `- ଆପଣଙ୍କର ଇନଭଏସ୍, ରସିଦ ଓ ସ୍ୱୀକୃତି ଦେଖିବା ଓ ପ୍ରିଣ୍ଟ କରିବାକୁ *history* ଲେଖନ୍ତୁ`,
    };
    quickReplies = [
      { label: "View Taxes & Dues", value: "view taxes" },
      { label: "View & Pay", value: "view and pay" },
      { label: "Paid Receipts & Invoices", value: "history" },
    ];
  }

  const cleanReply = sanitizeForDb(i18n.en);
  const encodedI18n: BotI18nText = {
    en: cleanReply,
    hi: encodeAsciiUnicode(i18n.hi),
    or: encodeAsciiUnicode(i18n.or),
  };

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
        i18n: encodedI18n,
        ...(invoiceData ? { invoice: invoiceData } : {}),
        ...(invoicesData ? { invoices: invoicesData } : {}),
      } as unknown as Prisma.InputJsonValue,
    },
  });

  return {
    replyText: cleanReply,
    i18n,
    lang: activeLang,
    quickReplies,
    step: nextStep,
    synced: true,
    invoice: invoiceData,
    invoices: invoicesData,
  };
}
