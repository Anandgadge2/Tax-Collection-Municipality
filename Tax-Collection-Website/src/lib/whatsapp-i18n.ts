export type BotLang = "en" | "hi" | "or";

export const BOT_LANGUAGES: {
  code: BotLang;
  label: string;
  shortLabel: string;
}[] = [
  { code: "en", label: "English", shortLabel: "EN" },
  { code: "hi", label: "हिंदी (Hindi)", shortLabel: "हिं" },
  { code: "or", label: "ଓଡ଼ିଆ (Odia)", shortLabel: "ଓଡ଼ି" },
];

/**
 * Escapes non-ASCII characters as \uXXXX so PostgreSQL WIN1252 databases
 * can safely store Hindi & Odia strings inside JSON metadata.
 */
export function encodeAsciiUnicode(input: string): string {
  return input.replace(/[^\x00-\x7F]/g, (ch) => {
    const hex = ch.charCodeAt(0).toString(16).padStart(4, "0");
    return `\\u${hex}`;
  });
}

/**
 * Decodes \uXXXX sequences back into readable Unicode characters.
 */
export function decodeAsciiUnicode(input: string): string {
  return input.replace(/\\u([0-9a-fA-F]{4})/g, (_, hex) =>
    String.fromCharCode(parseInt(hex, 16))
  );
}

export interface WhatsAppUiStrings {
  title: string;
  subtitle: string;
  citizenLabel: string;
  listBtn: string;
  customBtn: string;
  customPlaceholder: string;
  syncBtn: string;
  emptyState: string;
  inputPlaceholder: string;
  citizenSender: string;
  botSender: string;
  botError: string;
  typing: string;
  invoiceIssued: string;
  viewPrintReceipt: string;
  viewPrintReceiptAlt: string;
  openingReceipt: string;
  languageLabel: string;
  statusBadges: Record<string, string>;
  quickReplyLabels: Record<string, string>;
}

export const WHATSAPP_UI_TEXT: Record<BotLang, WhatsAppUiStrings> = {
  en: {
    title: "Citizen WhatsApp Simulator",
    subtitle: "Pay taxes, view dues & print receipts",
    citizenLabel: "CITIZEN:",
    listBtn: "List",
    customBtn: "Custom",
    customPlaceholder: "+9198...",
    syncBtn: "Sync",
    emptyState:
      "Tap Hi / Sync Citizen Dues to check dues, pay via View & Pay, or view & print Paid Receipts & Invoices.",
    inputPlaceholder: "Type 'view taxes', 'pay 1', 'history'...",
    citizenSender: "Citizen",
    botSender: "Bot",
    botError: "Bot Error",
    typing: "CivicTax Bot is syncing ledger...",
    invoiceIssued: "Invoice, Receipt & ACK Issued",
    viewPrintReceipt: "View & Print Official Receipt",
    viewPrintReceiptAlt: "View & Print Receipt / Invoice",
    openingReceipt: "Opening Receipt...",
    languageLabel: "Language",
    statusBadges: {
      "[OVERDUE]": "OVERDUE",
      "[PENDING]": "PENDING",
      "[PAID]": "PAID",
    },
    quickReplyLabels: {
      hi: "Hi / Sync Citizen Dues",
      "view taxes": "View Taxes & Dues",
      "view and pay": "View & Pay",
      history: "Paid Receipts & Invoices",
      menu: "Main Menu",
    },
  },
  hi: {
    title: "नागरिक WhatsApp सिम्युलेटर",
    subtitle: "कर भुगतान, बकाया देखें और रसीद प्रिंट करें",
    citizenLabel: "नागरिक:",
    listBtn: "सूची",
    customBtn: "कस्टम",
    customPlaceholder: "+9198...",
    syncBtn: "सिंक",
    emptyState:
      "बकाया देखने के लिए नमस्ते / बकाया सिंक करें, भुगतान के लिए देखें और भुगतान करें, या भुगतान की गई रसीदें देखें और प्रिंट करें।",
    inputPlaceholder: "'view taxes', 'pay 1', 'history' लिखें...",
    citizenSender: "नागरिक",
    botSender: "बॉट",
    botError: "बॉट त्रुटि",
    typing: "CivicTax बॉट लेजर सिंक कर रहा है...",
    invoiceIssued: "चालान, रसीद और ACK जारी",
    viewPrintReceipt: "आधिकारिक रसीद देखें और प्रिंट करें",
    viewPrintReceiptAlt: "रसीद / चालान देखें और प्रिंट करें",
    openingReceipt: "रसीद खुल रही है...",
    languageLabel: "भाषा",
    statusBadges: {
      "[OVERDUE]": "अतिदेय",
      "[PENDING]": "लंबित",
      "[PAID]": "भुगतान पूर्ण",
    },
    quickReplyLabels: {
      hi: "नमस्ते / बकाया सिंक करें",
      "view taxes": "कर और बकाया देखें",
      "view and pay": "देखें और भुगतान करें",
      history: "भुगतान की गई रसीदें",
      menu: "मुख्य मेनू",
    },
  },
  or: {
    title: "ନାଗରିକ WhatsApp ସିମୁଲେଟର",
    subtitle: "ଟିକସ ପୈଠ, ବକେୟା ଦେଖନ୍ତୁ ଓ ରସିଦ ପ୍ରିଣ୍ଟ କରନ୍ତୁ",
    citizenLabel: "ନାଗରିକ:",
    listBtn: "ତାଲିକା",
    customBtn: "କଷ୍ଟମ୍",
    customPlaceholder: "+9198...",
    syncBtn: "ସିଙ୍କ୍",
    emptyState:
      "ବକେୟା ଯାଞ୍ଚ କରିବାକୁ ନମସ୍କାର / ବକେୟା ସିଙ୍କ୍ କରନ୍ତୁ, ପୈଠ ପାଇଁ ଦେଖନ୍ତୁ ଓ ପୈଠ କରନ୍ତୁ, କିମ୍ବା ପୈଠ ହୋଇଥିବା ରସିଦ ଦେଖନ୍ତୁ ଓ ପ୍ରିଣ୍ଟ କରନ୍ତୁ।",
    inputPlaceholder: "'view taxes', 'pay 1', 'history' ଟାଇପ୍ କରନ୍ତୁ...",
    citizenSender: "ନାଗରିକ",
    botSender: "ବଟ୍",
    botError: "ବଟ୍ ତ୍ରୁଟି",
    typing: "CivicTax ବଟ୍ ଲେଜର୍ ସିଙ୍କ୍ କରୁଛି...",
    invoiceIssued: "ଇନଭଏସ୍, ରସିଦ ଏବଂ ACK ଜାରି ହୋଇଛି",
    viewPrintReceipt: "ଅଫିସିଆଲ୍ ରସିଦ ଦେଖନ୍ତୁ ଓ ପ୍ରିଣ୍ଟ କରନ୍ତୁ",
    viewPrintReceiptAlt: "ରସିଦ / ଇନଭଏସ୍ ଦେଖନ୍ତୁ ଓ ପ୍ରିଣ୍ଟ କରନ୍ତୁ",
    openingReceipt: "ରସିଦ ଖୋଲୁଛି...",
    languageLabel: "ଭାଷା",
    statusBadges: {
      "[OVERDUE]": "ଅତିଦେୟ",
      "[PENDING]": "ବାକି ଅଛି",
      "[PAID]": "ପୈଠ ହୋଇଛି",
    },
    quickReplyLabels: {
      hi: "ନମସ୍କାର / ବକେୟା ସିଙ୍କ୍",
      "view taxes": "ଟିକସ ଓ ବକେୟା ଦେଖନ୍ତୁ",
      "view and pay": "ଦେଖନ୍ତୁ ଓ ପୈଠ କରନ୍ତୁ",
      history: "ପୈଠ ହୋଇଥିବା ରସିଦ",
      menu: "ମୁଖ୍ୟ ମେନୁ",
    },
  },
};

export function localizeQuickReplyLabel(
  value: string,
  fallbackLabel: string,
  lang: BotLang
): string {
  if (lang === "en") return fallbackLabel;
  const map = WHATSAPP_UI_TEXT[lang].quickReplyLabels;
  const key = value.trim().toLowerCase();
  if (map[key]) return map[key];
  if (key.startsWith("pay ")) {
    const num = key.slice(4).trim();
    const amountMatch = fallbackLabel.match(/\(([^)]+)\)/);
    const amt = amountMatch ? ` (${amountMatch[1]})` : "";
    return lang === "hi"
      ? `देखें और भुगतान करें #${num}${amt}`
      : `ଦେଖନ୍ତୁ ଓ ପୈଠ #${num}${amt}`;
  }
  return fallbackLabel;
}

/**
 * Fallback phrase localization for older persisted English bot messages
 * that do not carry an explicit i18n payload in metadata.
 */
export function localizeLegacyBotText(text: string, lang: BotLang): string {
  if (lang === "en") return text;

  const replacements: [string, string, string][] = [
    [
      "Your municipal property & shop tax records are synced.",
      "आपके नगरपालिका संपत्ति और दुकान कर रिकॉर्ड सिंक हो गए हैं।",
      "ଆପଣଙ୍କର ପୌରପାଳିକା ସମ୍ପତ୍ତି ଓ ଦୋକାନ ଟିକସ ରେକର୍ଡ ସିଙ୍କ୍ ହୋଇଛି।",
    ],
    ["Tax Summary:", "कर सारांश:", "ଟିକସ ସାରାଂଶ:"],
    [
      "Registered Properties/Shops:",
      "पंजीकृत संपत्तियां/दुकानें:",
      "ପଞ୍ଜୀକୃତ ସମ୍ପତ୍ତି/ଦୋକାନ:",
    ],
    ["Pending/Overdue Bills:", "लंबित/अतिदेय बिल:", "ବାକି/ଅତିଦେୟ ବିଲ୍:"],
    ["Total Tax Due:", "कुल बकाया कर:", "ମୋଟ ବକେୟା ଟିକସ:"],
    ["Paid Receipts:", "भुगतान की गई रसीदें:", "ପୈଠ ହୋଇଥିବା ରସିଦ:"],
    [
      "Choose an option below:",
      "नीचे एक विकल्प चुनें:",
      "ତଳେ ଏକ ବିକଳ୍ପ ବାଛନ୍ତୁ:",
    ],
    [
      "All your municipal taxes are *PAID*.",
      "आपके सभी नगरपालिका कर *भुगतान* हो चुके हैं।",
      "ଆପଣଙ୍କର ସମସ୍ତ ପୌରପାଳିକା ଟିକସ *ପୈଠ* ହୋଇସାରିଛି।",
    ],
    ["Total Due:", "कुल बकाया:", "ମୋଟ ବକେୟା:"],
    ["Great news,", "अच्छी खबर,", "ଶୁଭ ଖବର,"],
    [
      "You have *Rs. 0* pending dues! Everything is already paid.",
      "आपका कोई बकाया नहीं (*Rs. 0*) है! सभी कर पहले ही भुगतान किए जा चुके हैं।",
      "ଆପଣଙ୍କର *Rs. 0* ବକେୟା ଅଛି! ସବୁ ଟିକସ ପୂର୍ବରୁ ପୈଠ ହୋଇସାରିଛି।",
    ],
    [
      "Payment Successful!",
      "भुगतान सफल रहा!",
      "ଟିକସ ପୈଠ ସଫଳ ହେଲା!",
    ],
    [
      "Your payment has been recorded and *synced to the Municipality Officer Portal*.",
      "आपका भुगतान दर्ज कर लिया गया है और *नगरपालिका अधिकारी पोर्टल से सिंक* हो गया है।",
      "ଆପଣଙ୍କର ପୈଠ ରେକର୍ଡ ହୋଇଛି ଏବଂ *ପୌରପାଳିକା ଅଫିସର ପୋର୍ଟାଲ ସହ ସିଙ୍କ୍* ହୋଇଛି।",
    ],
    [
      "Official Tax Invoice, Receipt & Acknowledgement",
      "आधिकारिक कर चालान, रसीद और पावती",
      "ଅଫିସିଆଲ୍ ଟିକସ ଇନଭଏସ୍, ରସିଦ ଏବଂ ସ୍ୱୀକୃତି",
    ],
    [
      "You have no paid tax invoices yet.",
      "अभी तक आपकी कोई भुगतान की गई कर रसीद नहीं है।",
      "ଏପର୍ଯ୍ୟନ୍ତ ଆପଣଙ୍କର କୌଣସି ପୈଠ ହୋଇଥିବା ଟିକସ ରସିଦ ନାହିଁ।",
    ],
  ];

  let out = text;
  const idx = lang === "hi" ? 1 : 2;
  for (const [en, hi, or] of replacements) {
    out = out.split(en).join(idx === 1 ? hi : or);
  }
  return out;
}

export function localizedCategoryLabel(cat: string, lang: BotLang): string {
  const labels: Record<string, { en: string; hi: string; or: string }> = {
    PROPERTY_TAX: {
      en: "Property Tax",
      hi: "संपत्ति कर",
      or: "ସମ୍ପତ୍ତି ଟିକସ",
    },
    SHOP_RENT_TAX: {
      en: "Shop Rent Tax",
      hi: "दुकान किराया कर",
      or: "ଦୋକାନ ଭଡ଼ା ଟିକସ",
    },
    WATER_TAX: {
      en: "Water & Sanitation Tax",
      hi: "जल एवं स्वच्छता कर",
      or: "ଜଳ ଓ ପରିମଳ ଟିକସ",
    },
    TRADE_LICENSE: {
      en: "Trade License Fee",
      hi: "व्यापार लाइसेंस शुल्क",
      or: "ବାଣିଜ୍ୟ ଲାଇସେନ୍ସ ଶୁଳ୍କ",
    },
  };
  const entry = labels[cat];
  if (!entry) return cat.replace(/_/g, " ");
  return entry[lang];
}
