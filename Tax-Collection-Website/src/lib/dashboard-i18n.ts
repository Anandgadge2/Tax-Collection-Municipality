import type { BotLang } from "./whatsapp-i18n";

export type DashboardLang = BotLang;

export const DASHBOARD_LANGUAGES: {
  code: DashboardLang;
  label: string;
  shortLabel: string;
}[] = [
  { code: "en", label: "English", shortLabel: "EN" },
  { code: "hi", label: "हिंदी (Hindi)", shortLabel: "हिं" },
  { code: "or", label: "ଓଡ଼ିଆ (Odia)", shortLabel: "ଓଡ଼ି" },
];

export interface DashboardStrings {
  portalName: string;
  portalSubtitle: string;
  commandModules: string;
  headerTitle: string;
  whatsappSim: string;
  whatsappSimShort: string;
  closeSimulator: string;
  addTax: string;
  refresh: string;
  refreshing: string;
  logout: string;
  signOut: string;
  ward: string;
  nav: {
    analytics: string;
    taxes: string;
    properties: string;
    invoices: string;
    storage: string;
  };
  kpi: {
    pendingOverdue: string;
    unpaidBillSingular: string;
    unpaidBillPlural: string;
    revenueCollected: string;
    settledInvoiceSingular: string;
    settledInvoicePlural: string;
    whatsappPaid: string;
    whatsappSync: string;
    totalTaxBills: string;
    settledWord: string;
    dueWord: string;
  };
  analytics: {
    title: string;
    subtitle: string;
    openTaxAssessments: string;
    overallCollectionRate: string;
    collectedWord: string;
    totalBilled: string;
    collected: string;
    pendingDues: string;
    overdueArrears: string;
    channelSplit: string;
    whatsappCitizenPay: string;
    officerCounter: string;
    txnsWord: string;
    revenueByCategory: string;
    revenueByCategorySub: string;
    billsWord: string;
    taxDistByCategory: string;
    taxDistByCategorySub: string;
    statusChannelSplit: string;
    statusChannelSplitSub: string;
    paidViaWhatsapp: string;
    paidAtCounter: string;
    wardSummary: string;
    wardSummarySub: string;
    wardCol: string;
    unitsCol: string;
    collectedCol: string;
    dueCol: string;
    rateCol: string;
    overdueTag: string;
    priorityTitle: string;
    prioritySub: string;
    broadcastOverdue: string;
    broadcasting: string;
    priorityWord: string;
    allSettled: string;
    sendReminder: string;
    sending: string;
    inspect: string;
    collect: string;
  };
  taxes: {
    searchPlaceholder: string;
    allCategoriesAndStatuses: string;
    allCategories: string;
    allStatuses: string;
    byCategory: string;
    byStatus: string;
    propertyTax: string;
    shopRentTax: string;
    waterTax: string;
    tradeLicense: string;
    pending: string;
    overdue: string;
    paid: string;
    srNo: string;
    assessmentUnit: string;
    citizenPhone: string;
    amount: string;
    status: string;
    officerActions: string;
    invoiceAck: string;
    remind: string;
    sendReminder: string;
    sending: string;
    edit: string;
    editStatus: string;
    collect: string;
    collectCounter: string;
    recording: string;
    baseWord: string;
    penWord: string;
  };
  properties: {
    searchPlaceholder: string;
    registryTitle: string;
    parcelShop: string;
    owner: string;
    wardZone: string;
    typeArea: string;
    linkedTaxes: string;
    recordsWord: string;
  };
  invoices: {
    searchPlaceholder: string;
    headerTitle: string;
    invoiceReceipt: string;
    citizenProperty: string;
    channel: string;
    amount: string;
    paidDate: string;
    action: string;
    printInvoice: string;
  };
  viewInWhatsapp: string;
}

export const DASHBOARD_TEXT: Record<DashboardLang, DashboardStrings> = {
  en: {
    portalName: "CivicTax Portal",
    portalSubtitle: "Municipal Officer Desk",
    commandModules: "Command Modules",
    headerTitle: "Municipality Officer Command Center",
    whatsappSim: "WhatsApp Simulator",
    whatsappSimShort: "WhatsApp Sim",
    closeSimulator: "Close Simulator",
    addTax: "Add Tax",
    refresh: "Refresh",
    refreshing: "Refreshing...",
    logout: "Logout",
    signOut: "Sign Out",
    ward: "Ward",
    nav: {
      analytics: "Data Analytics",
      taxes: "Tax Assessments",
      properties: "Property & Shops",
      invoices: "Receipts & Invoices",
      storage: "Cloudinary Vault",
    },
    kpi: {
      pendingOverdue: "Pending / Overdue",
      unpaidBillSingular: "unpaid bill",
      unpaidBillPlural: "unpaid bills",
      revenueCollected: "Revenue Collected",
      settledInvoiceSingular: "settled invoice",
      settledInvoicePlural: "settled invoices",
      whatsappPaid: "WhatsApp Paid",
      whatsappSync: "Citizen self-service sync",
      totalTaxBills: "Total Tax Bills",
      settledWord: "settled",
      dueWord: "due",
    },
    analytics: {
      title: "Revenue Analytics & Collector Review",
      subtitle:
        "Real-time breakdown across Citizen WhatsApp settlements, Officer Counter collections, ward performance, and active follow-ups.",
      openTaxAssessments: "Open Tax Assessments",
      overallCollectionRate: "Overall Collection Rate",
      collectedWord: "COLLECTED",
      totalBilled: "Total Billed",
      collected: "Collected",
      pendingDues: "Pending Dues",
      overdueArrears: "Overdue Arrears",
      channelSplit: "Settlement Channel Split",
      whatsappCitizenPay: "WhatsApp Citizen Pay",
      officerCounter: "Officer Counter",
      txnsWord: "txns",
      revenueByCategory: "Revenue by Tax Category (Collected vs. Due)",
      revenueByCategorySub:
        "Click any category to drill down into its tax assessments.",
      billsWord: "bills",
      taxDistByCategory: "Tax Distribution by Category",
      taxDistByCategorySub:
        "Total billed share across Property, Shop Rent, Water & Trade License",
      statusChannelSplit: "Collection Status & Channel Split",
      statusChannelSplitSub:
        "WhatsApp Citizen Pay vs. Officer Counter against Pending & Overdue dues",
      paidViaWhatsapp: "Paid via WhatsApp",
      paidAtCounter: "Paid at Counter",
      wardSummary: "Ward-Wise Collection Summary",
      wardSummarySub:
        "Click any ward row to inspect its tax assessments.",
      wardCol: "Ward",
      unitsCol: "Units",
      collectedCol: "Collected",
      dueCol: "Due",
      rateCol: "Rate",
      overdueTag: "overdue",
      priorityTitle: "Priority Follow-Up Accounts (Overdue & High Value)",
      prioritySub:
        "Send WhatsApp overdue notice, inspect ledger, or collect at counter.",
      broadcastOverdue: "Broadcast Overdue",
      broadcasting: "Broadcasting...",
      priorityWord: "priority",
      allSettled: "All municipal tax assessments are settled!",
      sendReminder: "Send Reminder",
      sending: "Sending...",
      inspect: "Inspect",
      collect: "Collect",
    },
    taxes: {
      searchPlaceholder: "Search citizen, ward, parcel, amount...",
      allCategoriesAndStatuses: "All Categories & Statuses",
      allCategories: "All Categories",
      allStatuses: "All Statuses",
      byCategory: "By Category",
      byStatus: "By Status",
      propertyTax: "Property Tax",
      shopRentTax: "Shop Rent Tax",
      waterTax: "Water Tax",
      tradeLicense: "Trade License",
      pending: "Pending",
      overdue: "Overdue",
      paid: "Paid",
      srNo: "Sr. No.",
      assessmentUnit: "Assessment & Unit",
      citizenPhone: "Citizen & Phone",
      amount: "Amount",
      status: "Status",
      officerActions: "Officer Actions",
      invoiceAck: "Invoice / ACK",
      remind: "Remind",
      sendReminder: "Send Reminder",
      sending: "Sending...",
      edit: "Edit",
      editStatus: "Edit / Status",
      collect: "Collect",
      collectCounter: "Collect at Counter",
      recording: "Recording...",
      baseWord: "Base",
      penWord: "Pen",
    },
    properties: {
      searchPlaceholder: "Search parcel, ward, owner...",
      registryTitle: "Property & Shop Registry",
      parcelShop: "Parcel / Shop",
      owner: "Owner",
      wardZone: "Ward & Zone",
      typeArea: "Type & Area",
      linkedTaxes: "Linked Taxes",
      recordsWord: "records",
    },
    invoices: {
      searchPlaceholder: "Search INV, RCP, ACK, citizen, amount...",
      headerTitle: "Official Receipts, Invoices & Acknowledgements",
      invoiceReceipt: "Invoice & Receipt",
      citizenProperty: "Citizen & Property",
      channel: "Channel",
      amount: "Amount",
      paidDate: "Paid Date",
      action: "Action",
      printInvoice: "Print / View",
    },
    viewInWhatsapp: "View in WhatsApp",
  },
  hi: {
    portalName: "CivicTax पोर्टल",
    portalSubtitle: "नगरपालिका अधिकारी डेस्क",
    commandModules: "कमांड मॉड्यूल",
    headerTitle: "नगरपालिका अधिकारी कमांड सेंटर",
    whatsappSim: "WhatsApp सिम्युलेटर",
    whatsappSimShort: "WhatsApp सिम",
    closeSimulator: "सिम्युलेटर बंद करें",
    addTax: "कर जोड़ें",
    refresh: "रीफ्रेश",
    refreshing: "रीफ्रेश हो रहा है...",
    logout: "लॉगआउट",
    signOut: "साइन आउट",
    ward: "वार्ड",
    nav: {
      analytics: "डेटा विश्लेषण",
      taxes: "कर आकलन",
      properties: "संपत्ति और दुकानें",
      invoices: "रसीदें और चालान",
      storage: "क्लाउडिनरी वॉल्ट",
    },
    kpi: {
      pendingOverdue: "लंबित / अतिदेय",
      unpaidBillSingular: "अवैतनिक बिल",
      unpaidBillPlural: "अवैतनिक बिल",
      revenueCollected: "संग्रहित राजस्व",
      settledInvoiceSingular: "निपटान चालान",
      settledInvoicePlural: "निपटान चालान",
      whatsappPaid: "WhatsApp भुगतान",
      whatsappSync: "नागरिक स्व-सेवा सिंक",
      totalTaxBills: "कुल कर बिल",
      settledWord: "भुगतान",
      dueWord: "बकाया",
    },
    analytics: {
      title: "राजस्व विश्लेषण और संग्राहक समीक्षा",
      subtitle:
        "नागरिक WhatsApp भुगतान, अधिकारी काउंटर संग्रह, वार्ड प्रदर्शन और सक्रिय अनुवर्ती कार्रवाई का वास्तविक समय विवरण।",
      openTaxAssessments: "कर आकलन खोलें",
      overallCollectionRate: "कुल संग्रह दर",
      collectedWord: "संग्रहित",
      totalBilled: "कुल बिल राशि",
      collected: "संग्रहित",
      pendingDues: "लंबित बकाया",
      overdueArrears: "अतिदेय बकाया",
      channelSplit: "भुगतान माध्यम विभाजन",
      whatsappCitizenPay: "WhatsApp नागरिक भुगतान",
      officerCounter: "अधिकारी काउंटर",
      txnsWord: "लेनदेन",
      revenueByCategory: "कर श्रेणी के अनुसार राजस्व (संग्रहित बनाम देय)",
      revenueByCategorySub:
        "कर आकलन देखने के लिए किसी भी श्रेणी पर क्लिक करें।",
      billsWord: "बिल",
      taxDistByCategory: "श्रेणी के अनुसार कर वितरण",
      taxDistByCategorySub:
        "संपत्ति, दुकान किराया, जल और व्यापार लाइसेंस में कुल बिल हिस्सा",
      statusChannelSplit: "संग्रह स्थिति और माध्यम विभाजन",
      statusChannelSplitSub:
        "लंबित और अतिदेय बकाया के मुकाबले WhatsApp बनाम काउंटर भुगतान",
      paidViaWhatsapp: "WhatsApp से भुगतान",
      paidAtCounter: "काउंटर पर भुगतान",
      wardSummary: "वार्ड-वार संग्रह सारांश",
      wardSummarySub: "वार्ड के कर आकलन देखने के लिए किसी भी पंक्ति पर क्लिक करें।",
      wardCol: "वार्ड",
      unitsCol: "इकाइयां",
      collectedCol: "संग्रहित",
      dueCol: "बकाया",
      rateCol: "दर",
      overdueTag: "अतिदेय",
      priorityTitle: "प्राथमिकता अनुवर्ती खाते (अतिदेय और उच्च मूल्य)",
      prioritySub:
        "WhatsApp अनुस्मारक भेजें, लेजर जांचें, या काउंटर पर संग्रह करें।",
      broadcastOverdue: "अतिदेय प्रसारण",
      broadcasting: "प्रसारण हो रहा है...",
      priorityWord: "प्राथमिकता",
      allSettled: "सभी नगरपालिका कर आकलन निपट गए हैं!",
      sendReminder: "अनुस्मारक भेजें",
      sending: "भेजा जा रहा है...",
      inspect: "जांचें",
      collect: "संग्रह करें",
    },
    taxes: {
      searchPlaceholder: "नागरिक, वार्ड, पार्सल, राशि खोजें...",
      allCategoriesAndStatuses: "सभी श्रेणियाँ और स्थितियाँ",
      allCategories: "सभी श्रेणियाँ",
      allStatuses: "सभी स्थितियाँ",
      byCategory: "श्रेणी के अनुसार",
      byStatus: "स्थिति के अनुसार",
      propertyTax: "संपत्ति कर",
      shopRentTax: "दुकान किराया कर",
      waterTax: "जल कर",
      tradeLicense: "व्यापार लाइसेंस",
      pending: "लंबित",
      overdue: "अतिदेय",
      paid: "भुगतान पूर्ण",
      srNo: "क्र. सं.",
      assessmentUnit: "आकलन और इकाई",
      citizenPhone: "नागरिक और फ़ोन",
      amount: "राशि",
      status: "स्थिति",
      officerActions: "अधिकारी कार्रवाई",
      invoiceAck: "चालान / ACK",
      remind: "अनुस्मारक",
      sendReminder: "अनुस्मारक भेजें",
      sending: "भेजा जा रहा है...",
      edit: "संपादित करें",
      editStatus: "संपादन / स्थिति",
      collect: "संग्रह करें",
      collectCounter: "काउंटर पर संग्रह करें",
      recording: "दर्ज हो रहा है...",
      baseWord: "मूल",
      penWord: "जुर्माना",
    },
    properties: {
      searchPlaceholder: "पार्सल, वार्ड, मालिक खोजें...",
      registryTitle: "संपत्ति और दुकान रजिस्ट्री",
      parcelShop: "पार्सल / दुकान",
      owner: "मालिक",
      wardZone: "वार्ड और क्षेत्र",
      typeArea: "प्रकार और क्षेत्रफल",
      linkedTaxes: "लिंक्ड कर",
      recordsWord: "रिकॉर्ड",
    },
    invoices: {
      searchPlaceholder: "INV, RCP, ACK, नागरिक, राशि खोजें...",
      headerTitle: "आधिकारिक रसीदें, चालान और पावती",
      invoiceReceipt: "चालान और रसीद",
      citizenProperty: "नागरिक और संपत्ति",
      channel: "माध्यम",
      amount: "राशि",
      paidDate: "भुगतान तिथि",
      action: "कार्रवाई",
      printInvoice: "देखें / प्रिंट",
    },
    viewInWhatsapp: "WhatsApp में देखें",
  },
  or: {
    portalName: "CivicTax ପୋର୍ଟାଲ",
    portalSubtitle: "ପୌରପାଳିକା ଅଫିସର ଡେସ୍କ",
    commandModules: "କମାଣ୍ଡ ମଡ୍ୟୁଲ୍",
    headerTitle: "ପୌରପାଳିକା ଅଫିସର କମାଣ୍ଡ ସେଣ୍ଟର",
    whatsappSim: "WhatsApp ସିମୁଲେଟର",
    whatsappSimShort: "WhatsApp ସିମ୍",
    closeSimulator: "ସିମୁଲେଟର ବନ୍ଦ କରନ୍ତୁ",
    addTax: "ଟିକସ ଯୋଡ଼ନ୍ତୁ",
    refresh: "ରିଫ୍ରେସ୍",
    refreshing: "ରିଫ୍ରେସ୍ ହେଉଛି...",
    logout: "ଲଗଆଉଟ୍",
    signOut: "ସାଇନ୍ ଆଉଟ୍",
    ward: "ୱାର୍ଡ",
    nav: {
      analytics: "ଡାଟା ବିଶ୍ଳେଷଣ",
      taxes: "ଟିକସ ଆସେସମେଣ୍ଟ",
      properties: "ସମ୍ପତ୍ତି ଓ ଦୋକାନ",
      invoices: "ରସିଦ ଓ ଇନଭଏସ୍",
      storage: "କ୍ଲାଉଡିନାରୀ ଭଲ୍ଟ",
    },
    kpi: {
      pendingOverdue: "ବାକି / ଅତିଦେୟ",
      unpaidBillSingular: "ଅପୈଠ ବିଲ୍",
      unpaidBillPlural: "ଅପୈଠ ବିଲ୍",
      revenueCollected: "ସଂଗୃହୀତ ରାଜସ୍ୱ",
      settledInvoiceSingular: "ସମାଧାନ ଇନଭଏସ୍",
      settledInvoicePlural: "ସମାଧାନ ଇନଭଏସ୍",
      whatsappPaid: "WhatsApp ପୈଠ",
      whatsappSync: "ନାଗରିକ ସ୍ୱ-ସେବା ସିଙ୍କ୍",
      totalTaxBills: "ମୋଟ ଟିକସ ବିଲ୍",
      settledWord: "ପୈଠ",
      dueWord: "ବାକି",
    },
    analytics: {
      title: "ରାଜସ୍ୱ ବିଶ୍ଳେଷଣ ଓ ସଂଗ୍ରାହକ ସମୀକ୍ଷା",
      subtitle:
        "ନାଗରିକ WhatsApp ପୈଠ, ଅଫିସର କାଉଣ୍ଟର ସଂଗ୍ରହ, ୱାର୍ଡ ପ୍ରଦର୍ଶନ ଏବଂ ସକ୍ରିୟ ଅନୁସରଣର ଲାଇଭ୍ ବିବରଣୀ।",
      openTaxAssessments: "ଟିକସ ଆସେସମେଣ୍ଟ ଖୋଲନ୍ତୁ",
      overallCollectionRate: "ସାମଗ୍ରିକ ସଂଗ୍ରହ ହାର",
      collectedWord: "ସଂଗୃହୀତ",
      totalBilled: "ମୋଟ ବିଲ୍ ରାଶି",
      collected: "ସଂଗୃହୀତ",
      pendingDues: "ବାକି ଦେୟ",
      overdueArrears: "ଅତିଦେୟ ବକେୟା",
      channelSplit: "ପୈଠ ମାଧ୍ୟମ ବିଭାଜନ",
      whatsappCitizenPay: "WhatsApp ନାଗରିକ ପୈଠ",
      officerCounter: "ଅଫିସର କାଉଣ୍ଟର",
      txnsWord: "କାରବାର",
      revenueByCategory: "ଟିକସ ବର୍ଗ ଅନୁଯାୟୀ ରାଜସ୍ୱ (ସଂଗୃହୀତ ବନାମ ଦେୟ)",
      revenueByCategorySub:
        "ଟିକସ ଆସେସମେଣ୍ଟ ଦେଖିବାକୁ ଯେକୌଣସି ବର୍ଗରେ କ୍ଲିକ୍ କରନ୍ତୁ।",
      billsWord: "ବିଲ୍",
      taxDistByCategory: "ବର୍ଗ ଅନୁଯାୟୀ ଟିକସ ବଣ୍ଟନ",
      taxDistByCategorySub:
        "ସମ୍ପତ୍ତି, ଦୋକାନ ଭଡ଼ା, ଜଳ ଓ ବାଣିଜ୍ୟ ଲାଇସେନ୍ସରେ ମୋଟ ବିଲ୍ ଅଂଶ",
      statusChannelSplit: "ସଂଗ୍ରହ ସ୍ଥିତି ଓ ମାଧ୍ୟମ ବିଭାଜନ",
      statusChannelSplitSub:
        "ବାକି ଓ ଅତିଦେୟ ବକେୟା ବିପକ୍ଷରେ WhatsApp ବନାମ କାଉଣ୍ଟର ପୈଠ",
      paidViaWhatsapp: "WhatsApp ଦ୍ୱାରା ପୈଠ",
      paidAtCounter: "କାଉଣ୍ଟରରେ ପୈଠ",
      wardSummary: "ୱାର୍ଡ-ୱାରୀ ସଂଗ୍ରହ ସାରାଂଶ",
      wardSummarySub:
        "ୱାର୍ଡର ଟିକସ ଆସେସମେଣ୍ଟ ଦେଖିବାକୁ ଯେକୌଣସି ଧାଡ଼ିରେ କ୍ଲିକ୍ କରନ୍ତୁ।",
      wardCol: "ୱାର୍ଡ",
      unitsCol: "ୟୁନିଟ୍",
      collectedCol: "ସଂଗୃହୀତ",
      dueCol: "ବାକି",
      rateCol: "ହାର",
      overdueTag: "ଅତିଦେୟ",
      priorityTitle: "ପ୍ରାଥମିକ ଅନୁସରଣ ଆକାଉଣ୍ଟ (ଅତିଦେୟ ଓ ଉଚ୍ଚ ମୂଲ୍ୟ)",
      prioritySub:
        "WhatsApp ସ୍ମାରକ ପଠାନ୍ତୁ, ଲେଜର୍ ଯାଞ୍ଚ କରନ୍ତୁ, କିମ୍ବା କାଉଣ୍ଟରରେ ସଂଗ୍ରହ କରନ୍ତୁ।",
      broadcastOverdue: "ଅତିଦେୟ ପ୍ରସାରଣ",
      broadcasting: "ପ୍ରସାରଣ ହେଉଛି...",
      priorityWord: "ପ୍ରାଥମିକ",
      allSettled: "ସମସ୍ତ ପୌରପାଳିକା ଟିକସ ଆସେସମେଣ୍ଟ ପୈଠ ହୋଇସାରିଛି!",
      sendReminder: "ସ୍ମାରକ ପଠାନ୍ତୁ",
      sending: "ପଠାଯାଉଛି...",
      inspect: "ଯାଞ୍ଚ କରନ୍ତୁ",
      collect: "ସଂଗ୍ରହ କରନ୍ତୁ",
    },
    taxes: {
      searchPlaceholder: "ନାଗରିକ, ୱାର୍ଡ, ପ୍ଲଟ୍, ରାଶି ଖୋଜନ୍ତୁ...",
      allCategoriesAndStatuses: "ସମସ୍ତ ବର୍ଗ ଓ ସ୍ଥିତି",
      allCategories: "ସମସ୍ତ ବର୍ଗ",
      allStatuses: "ସମସ୍ତ ସ୍ଥିତି",
      byCategory: "ବର୍ଗ ଅନୁଯାୟୀ",
      byStatus: "ସ୍ଥିତି ଅନୁଯାୟୀ",
      propertyTax: "ସମ୍ପତ୍ତି ଟିକସ",
      shopRentTax: "ଦୋକାନ ଭଡ଼ା ଟିକସ",
      waterTax: "ଜଳ ଟିକସ",
      tradeLicense: "ବାଣିଜ୍ୟ ଲାଇସେନ୍ସ",
      pending: "ବାକି",
      overdue: "ଅତିଦେୟ",
      paid: "ପୈଠ ହୋଇଛି",
      srNo: "କ୍ର. ସଂ.",
      assessmentUnit: "ଆସେସମେଣ୍ଟ ଓ ୟୁନିଟ୍",
      citizenPhone: "ନାଗରିକ ଓ ଫୋନ୍",
      amount: "ରାଶି",
      status: "ସ୍ଥିତି",
      officerActions: "ଅଫିସର କାର୍ଯ୍ୟ",
      invoiceAck: "ଇନଭଏସ୍ / ACK",
      remind: "ସ୍ମାରକ",
      sendReminder: "ସ୍ମାରକ ପଠାନ୍ତୁ",
      sending: "ପଠାଯାଉଛି...",
      edit: "ସମ୍ପାଦନା",
      editStatus: "ସମ୍ପାଦନା / ସ୍ଥିତି",
      collect: "ସଂଗ୍ରହ କରନ୍ତୁ",
      collectCounter: "କାଉଣ୍ଟରରେ ସଂଗ୍ରହ",
      recording: "ରେକର୍ଡ ହେଉଛି...",
      baseWord: "ମୂଳ",
      penWord: "ଜରିମାନା",
    },
    properties: {
      searchPlaceholder: "ପ୍ଲଟ୍, ୱାର୍ଡ, ମାଲିକ ଖୋଜନ୍ତୁ...",
      registryTitle: "ସମ୍ପତ୍ତି ଓ ଦୋକାନ ରେଜିଷ୍ଟ୍ରି",
      parcelShop: "ପ୍ଲଟ୍ / ଦୋକାନ",
      owner: "ମାଲିକ",
      wardZone: "ୱାର୍ଡ ଓ ଜୋନ୍",
      typeArea: "ପ୍ରକାର ଓ କ୍ଷେତ୍ରଫଳ",
      linkedTaxes: "ଲିଙ୍କ୍ ହୋଇଥିବା ଟିକସ",
      recordsWord: "ରେକର୍ଡ",
    },
    invoices: {
      searchPlaceholder: "INV, RCP, ACK, ନାଗରିକ, ରାଶି ଖୋଜନ୍ତୁ...",
      headerTitle: "ଅଫିସିଆଲ୍ ରସିଦ, ଇନଭଏସ୍ ଏବଂ ସ୍ୱୀକୃତି",
      invoiceReceipt: "ଇନଭଏସ୍ ଓ ରସିଦ",
      citizenProperty: "ନାଗରିକ ଓ ସମ୍ପତ୍ତି",
      channel: "ମାଧ୍ୟମ",
      amount: "ରାଶି",
      paidDate: "ପୈଠ ତାରିଖ",
      action: "କାର୍ଯ୍ୟ",
      printInvoice: "ଦେଖନ୍ତୁ / ପ୍ରିଣ୍ଟ",
    },
    viewInWhatsapp: "WhatsApp ରେ ଦେଖନ୍ତୁ",
  },
};
