export interface OfficerProfile {
  id: string;
  employeeId: string;
  name: string;
  email: string;
  role: string;
  wardAssigned: string | null;
}

export interface CitizenInfo {
  id: string;
  citizenId: string;
  name: string;
  phone: string;
  wardNo: string;
  address: string;
}

export interface PropertyInfo {
  id: string;
  parcelOrShopNo: string;
  wardNo: string;
  zone: string;
  usageType: string;
  areaSqFt: number;
  address: string;
  citizen: CitizenInfo;
  taxRecords: TaxRecordItem[];
}

export interface TaxRecordItem {
  id: string;
  assessmentId: string;
  category: "PROPERTY_TAX" | "SHOP_RENT_TAX" | "WATER_TAX" | "TRADE_LICENSE";
  title: string;
  financialYear: string;
  baseAmount: number;
  penaltyAmount: number;
  rebateAmount: number;
  totalAmount: number;
  dueDate: string;
  createdAt?: string;
  updatedAt?: string;
  status: "PENDING" | "OVERDUE" | "PAID";
  citizen: CitizenInfo;
  property: {
    parcelOrShopNo: string;
    wardNo: string;
    zone: string;
    usageType: string;
    areaSqFt: number;
    address: string;
  };
  payment?: {
    amount: number;
    channel: "WHATSAPP" | "OFFICER_COUNTER";
    transactionRef: string;
    paidAt: string;
    collectedByOfficer?: { name: string; employeeId: string } | null;
    invoice?: {
      invoiceNumber: string;
      acknowledgementNumber: string;
      receiptNumber: string;
      issuedAt: string;
    } | null;
  } | null;
}

export interface InvoiceRecord {
  id: string;
  invoiceNumber: string;
  acknowledgementNumber: string;
  receiptNumber: string;
  issuedAt: string;
  payment: {
    amount: number;
    channel: "WHATSAPP" | "OFFICER_COUNTER";
    transactionRef: string;
    paidAt: string;
    citizen: CitizenInfo;
    taxRecord: TaxRecordItem;
  };
}

export interface PaginationMeta {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface AnalyticsData {
  overview: {
    totalBilled: number;
    totalCollected: number;
    totalPending: number;
    totalOverdue: number;
    collectionRate: number;
    totalAssessments: number;
    totalProperties: number;
    openEnquiriesCount: number;
    activeSessionsCount: number;
  };
  channels: {
    whatsapp: { amount: number; count: number };
    counter: { amount: number; count: number };
  };
  categories: {
    category: string;
    collected: number;
    due: number;
    count: number;
  }[];
  wards: {
    wardNo: string;
    propertiesCount: number;
    collected: number;
    due: number;
    overdueCount: number;
  }[];
  priorityFollowUps: {
    id: string;
    assessmentId: string;
    title: string;
    category: string;
    status: string;
    totalAmount: number;
    citizenName: string;
    citizenPhone: string;
    parcelOrShopNo: string;
    wardNo: string;
    dueDate: string;
  }[];
}
