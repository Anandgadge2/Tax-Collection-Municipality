"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { motion, AnimatePresence } from "framer-motion";
import {
  Building2,
  Store,
  Droplets,
  FileBadge2,
  LogOut,
  RefreshCw,
  CreditCard,
  ReceiptText,
  CheckCircle2,
  Clock,
  AlertTriangle,
  MessageCircle,
  Landmark,
  Search,
  MapPin,
  UploadCloud,
  Cloud,
  LayoutDashboard,
  LayoutGrid,
  List,
  ArrowUpDown,
  FileCheck2,
  ChevronLeft,
  ChevronRight,
  Plus,
  X,
  BarChart3,
  TrendingUp,
  ArrowRight,
  Filter,
  Menu,
} from "lucide-react";
import InvoiceModal, { InvoiceModalData } from "@/components/InvoiceModal";
import WhatsAppBotWidget from "@/components/WhatsAppBotWidget";
import Pagination from "@/components/Pagination";
import AnalyticsPieChart from "@/components/AnalyticsPieChart";

interface OfficerProfile {
  id: string;
  employeeId: string;
  name: string;
  email: string;
  role: string;
  wardAssigned: string | null;
}

interface CitizenInfo {
  id: string;
  citizenId: string;
  name: string;
  phone: string;
  wardNo: string;
  address: string;
}

interface PropertyInfo {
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

interface TaxRecordItem {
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

interface InvoiceRecord {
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

interface PaginationMeta {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

interface AnalyticsData {
  overview: {
    totalBilled: number;
    totalCollected: number;
    totalPending: number;
    totalOverdue: number;
    collectionRate: number;
    totalAssessments: number;
    totalProperties: number;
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

export default function OfficerDashboardPage() {
  const router = useRouter();
  const queryClient = useQueryClient();

  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [viewMode, setViewMode] = useState<"grid" | "list">("list");
  const [sortConfig, setSortConfig] = useState<{
    field: string;
    dir: "asc" | "desc";
  }>({ field: "srNo", dir: "asc" });

  const [activeTab, setActiveTab] = useState<
    "analytics" | "taxes" | "properties" | "invoices" | "storage"
  >("analytics");
  const [categoryFilter, setCategoryFilter] = useState<string>("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [taxPage, setTaxPage] = useState(1);
  const [propPage, setPropPage] = useState(1);
  const [invPage, setInvPage] = useState(1);

  const [selectedInvoice, setSelectedInvoice] =
    useState<InvoiceModalData | null>(null);
  const [botOpen, setBotOpen] = useState(false);
  const [showAddModal, setShowAddModal] = useState(false);
  const [formError, setFormError] = useState("");
  const [taxForm, setTaxForm] = useState({
    citizenName: "",
    citizenPhone: "",
    wardNo: "",
    parcelOrShopNo: "",
    zone: "Central Civic Zone",
    usageType: "RESIDENTIAL",
    areaSqFt: "1200",
    address: "",
    category: "PROPERTY_TAX",
    title: "",
    financialYear: "2026-27",
    baseAmount: "",
    penaltyAmount: "",
    status: "PENDING",
  });
  const [storageProvider, setStorageProvider] = useState<"cloudinary" | "gcp">(
    "cloudinary"
  );
  const [uploadResult, setUploadResult] = useState<{
    provider: string;
    assetKey: string;
    url: string;
    simulated?: boolean;
  } | null>(null);

  const officerQuery = useQuery({
    queryKey: ["officer-me"],
    queryFn: async () => {
      const res = await fetch("/api/auth/me");
      if (res.status === 401) {
        router.push("/");
        throw new Error("Unauthorized");
      }
      const data = await res.json();
      return data.officer as OfficerProfile;
    },
  });

  // 0. Analytics Query
  const analyticsQuery = useQuery({
    queryKey: ["analytics"],
    queryFn: async () => {
      const res = await fetch("/api/analytics");
      if (res.status === 401) {
        router.push("/");
        throw new Error("Unauthorized");
      }
      return (await res.json()) as AnalyticsData;
    },
    refetchInterval: 4000,
  });

  // 2. Paginated Taxes Query (polls every 3s for real-time WhatsApp sync)
  const taxesQuery = useQuery({
    queryKey: ["taxes", taxPage, categoryFilter, searchQuery],
    queryFn: async () => {
      const params = new URLSearchParams({
        page: String(taxPage),
        limit: "6",
        category: categoryFilter,
        search: searchQuery,
      });
      const res = await fetch(`/api/taxes?${params.toString()}`);
      if (res.status === 401) {
        router.push("/");
        throw new Error("Unauthorized");
      }
      return (await res.json()) as {
        taxes: TaxRecordItem[];
        pagination: PaginationMeta;
        summary: {
          totalDue: number;
          totalPaid: number;
          whatsappCollected: number;
          pendingCount: number;
          paidCount: number;
        };
      };
    },
    refetchInterval: 3000,
    placeholderData: keepPreviousData,
  });

  const propertiesQuery = useQuery({
    queryKey: ["properties", propPage, searchQuery],
    queryFn: async () => {
      const params = new URLSearchParams({
        page: String(propPage),
        limit: "6",
        search: searchQuery,
      });
      const res = await fetch(`/api/properties?${params.toString()}`);
      return (await res.json()) as {
        properties: PropertyInfo[];
        pagination: PaginationMeta;
      };
    },
    enabled: activeTab === "properties",
    placeholderData: keepPreviousData,
  });

  const invoicesQuery = useQuery({
    queryKey: ["invoices", invPage, searchQuery],
    queryFn: async () => {
      const params = new URLSearchParams({
        page: String(invPage),
        limit: "8",
        search: searchQuery,
      });
      const res = await fetch(`/api/invoices?${params.toString()}`);
      return (await res.json()) as {
        invoices: InvoiceRecord[];
        pagination: PaginationMeta;
      };
    },
    enabled: activeTab === "invoices",
    refetchInterval: activeTab === "invoices" ? 4000 : false,
    placeholderData: keepPreviousData,
  });

  const collectMutation = useMutation({
    mutationFn: async (taxRecordId: string) => {
      const res = await fetch("/api/payments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ taxRecordId }),
      });
      if (!res.ok) throw new Error("Counter collection failed");
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["analytics"] });
      queryClient.invalidateQueries({ queryKey: ["taxes"] });
      queryClient.invalidateQueries({ queryKey: ["invoices"] });
      queryClient.invalidateQueries({ queryKey: ["properties"] });
    },
  });

  const uploadMutation = useMutation({
    mutationFn: async (file: File) => {
      const form = new FormData();
      form.append("file", file);
      form.append("provider", storageProvider);
      const res = await fetch("/api/upload", {
        method: "POST",
        body: form,
      });
      if (!res.ok) throw new Error("Upload failed");
      return res.json();
    },
    onSuccess: (data) => {
      setUploadResult(data);
    },
  });

  const createTaxMutation = useMutation({
    mutationFn: async () => {
      const res = await fetch("/api/taxes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(taxForm),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to add tax record");
      return data;
    },
    onSuccess: () => {
      setFormError("");
      setShowAddModal(false);
      setTaxForm((prev) => ({
        ...prev,
        parcelOrShopNo: "",
        title: "",
        baseAmount: "",
        penaltyAmount: "0",
      }));
      queryClient.invalidateQueries({ queryKey: ["analytics"] });
      queryClient.invalidateQueries({ queryKey: ["taxes"] });
      queryClient.invalidateQueries({ queryKey: ["properties"] });
      queryClient.invalidateQueries({ queryKey: ["citizens"] });
    },
    onError: (err) => {
      setFormError(err instanceof Error ? err.message : "Error adding tax");
    },
  });

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    queryClient.clear();
    router.push("/");
  };

  const handleRefresh = () => {
    queryClient.invalidateQueries();
  };

  const handleSort = (field: string) => {
    setSortConfig((prev) =>
      prev.field === field
        ? { field, dir: prev.dir === "asc" ? "desc" : "asc" }
        : { field, dir: "asc" }
    );
  };

  const sortRows = <T,>(
    rows: { srNo: number; item: T }[],
    getValue: (row: { srNo: number; item: T }, field: string) => string | number
  ) => {
    return [...rows].sort((a, b) => {
      const va = getValue(a, sortConfig.field);
      const vb = getValue(b, sortConfig.field);
      let cmp = 0;
      if (typeof va === "number" && typeof vb === "number") {
        cmp = va - vb;
      } else {
        cmp = String(va).localeCompare(String(vb), undefined, {
          numeric: true,
          sensitivity: "base",
        });
      }
      return sortConfig.dir === "asc" ? cmp : -cmp;
    });
  };

  const openInvoiceFromTax = (tax: TaxRecordItem) => {
    if (!tax.payment || !tax.payment.invoice) return;
    setSelectedInvoice({
      citizenName: tax.citizen.name,
      citizenId: tax.citizen.citizenId,
      citizenPhone: tax.citizen.phone,
      parcelOrShopNo: tax.property.parcelOrShopNo,
      wardNo: tax.property.wardNo,
      assessmentId: tax.assessmentId,
      taxTitle: tax.title,
      category: tax.category,
      location: tax.property.address,
      financialYear: tax.financialYear,
      baseAmount: tax.baseAmount,
      penaltyAmount: tax.penaltyAmount,
      totalAmount: tax.totalAmount,
      channel: tax.payment.channel,
      transactionRef: tax.payment.transactionRef,
      invoiceNumber: tax.payment.invoice.invoiceNumber,
      acknowledgementNumber: tax.payment.invoice.acknowledgementNumber,
      receiptNumber: tax.payment.invoice.receiptNumber,
      paidAt: tax.payment.paidAt,
    });
  };

  const openInvoiceRecord = (inv: InvoiceRecord) => {
    const t = inv.payment.taxRecord;
    setSelectedInvoice({
      citizenName: inv.payment.citizen.name,
      citizenId: inv.payment.citizen.citizenId,
      citizenPhone: inv.payment.citizen.phone,
      parcelOrShopNo: t.property.parcelOrShopNo,
      wardNo: t.property.wardNo,
      assessmentId: t.assessmentId,
      taxTitle: t.title,
      category: t.category,
      location: t.property.address,
      financialYear: t.financialYear,
      baseAmount: t.baseAmount,
      penaltyAmount: t.penaltyAmount,
      totalAmount: t.totalAmount,
      channel: inv.payment.channel,
      transactionRef: inv.payment.transactionRef,
      invoiceNumber: inv.invoiceNumber,
      acknowledgementNumber: inv.acknowledgementNumber,
      receiptNumber: inv.receiptNumber,
      paidAt: inv.payment.paidAt,
    });
  };

  const categoryIcon = (cat: TaxRecordItem["category"]) => {
    switch (cat) {
      case "PROPERTY_TAX":
        return <Building2 className="h-4 w-4 text-sky-600" />;
      case "SHOP_RENT_TAX":
        return <Store className="h-4 w-4 text-amber-600" />;
      case "WATER_TAX":
        return <Droplets className="h-4 w-4 text-cyan-600" />;
      case "TRADE_LICENSE":
        return <FileBadge2 className="h-4 w-4 text-emerald-600" />;
    }
  };

  const officer = officerQuery.data;
  const rawTaxes = taxesQuery.data?.taxes ?? [];
  const taxOffset = (taxPage - 1) * 6;
  const indexedTaxes = rawTaxes.map((t, i) => ({
    srNo: taxOffset + i + 1,
    item: t,
  }));
  const sortedTaxes = sortRows(indexedTaxes, (row, field) => {
    switch (field) {
      case "title":
        return row.item.title;
      case "citizenName":
        return row.item.citizen.name;
      case "totalAmount":
        return row.item.totalAmount;
      case "status":
        return row.item.status;
      default:
        return row.srNo;
    }
  });

  const rawProps = propertiesQuery.data?.properties ?? [];
  const propOffset = (propPage - 1) * 6;
  const indexedProps = rawProps.map((p, i) => ({
    srNo: propOffset + i + 1,
    item: p,
  }));
  const sortedProps = sortRows(indexedProps, (row, field) => {
    switch (field) {
      case "parcelOrShopNo":
        return row.item.parcelOrShopNo;
      case "usageType":
        return row.item.areaSqFt;
      case "citizenName":
        return row.item.citizen.name;
      case "assessments":
        return row.item.taxRecords.length;
      default:
        return row.srNo;
    }
  });

  const rawInvoices = invoicesQuery.data?.invoices ?? [];
  const invOffset = (invPage - 1) * 8;
  const indexedInvoices = rawInvoices.map((inv, i) => ({
    srNo: invOffset + i + 1,
    item: inv,
  }));
  const sortedInvoices = sortRows(indexedInvoices, (row, field) => {
    switch (field) {
      case "invoiceNumber":
        return row.item.invoiceNumber;
      case "citizenName":
        return row.item.payment.citizen.name;
      case "taxTitle":
        return row.item.payment.taxRecord.title;
      case "channel":
        return row.item.payment.channel;
      case "amount":
        return row.item.payment.amount;
      default:
        return row.srNo;
    }
  });

  const summary = taxesQuery.data?.summary ?? {
    totalDue: 0,
    totalPaid: 0,
    whatsappCollected: 0,
    pendingCount: 0,
    paidCount: 0,
  };

  if (officerQuery.isLoading || taxesQuery.isLoading) {
    return (
      <div className="mx-auto max-w-7xl space-y-6 p-8">
        <div className="h-16 animate-pulse rounded-2xl bg-slate-200" />
        <div className="grid gap-4 md:grid-cols-4">
          <div className="h-32 animate-pulse rounded-2xl bg-slate-200" />
          <div className="h-32 animate-pulse rounded-2xl bg-slate-200" />
          <div className="h-32 animate-pulse rounded-2xl bg-slate-200" />
          <div className="h-32 animate-pulse rounded-2xl bg-slate-200" />
        </div>
      </div>
    );
  }

  const navItems = [
    { id: "analytics", label: "Data Analytics", icon: BarChart3 },
    { id: "taxes", label: "Tax Assessments", icon: LayoutDashboard },
    { id: "properties", label: "Property & Shops", icon: Building2 },
    { id: "invoices", label: "Receipts & Invoices", icon: ReceiptText },
    { id: "storage", label: "Media & GCP Loader", icon: Cloud },
  ] as const;

  const isRefreshing =
    analyticsQuery.isFetching ||
    taxesQuery.isFetching ||
    propertiesQuery.isFetching ||
    invoicesQuery.isFetching;

  return (
    <div className="flex min-h-screen scroll-smooth bg-slate-50 text-slate-900">
      {/* Collapsible Executive Light Sidebar (Desktop) */}
      <aside
        className={`sticky top-0 hidden h-screen shrink-0 flex-col justify-between border-r border-slate-200 bg-white transition-all duration-300 lg:flex ${
          sidebarCollapsed ? "w-[76px] px-2.5 py-5" : "w-[264px] px-4 py-5"
        }`}
      >
        {/* Floating Edge Collapse Toggle */}
        <button
          onClick={() => setSidebarCollapsed((c) => !c)}
          title={sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"}
          aria-label={sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"}
          className="absolute -right-3.5 top-7 z-40 flex h-7 w-7 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-600 shadow-sm transition hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-700"
        >
          {sidebarCollapsed ? (
            <ChevronRight className="h-4 w-4" />
          ) : (
            <ChevronLeft className="h-4 w-4" />
          )}
        </button>

        <div className="space-y-5">
          {/* Brand Header */}
          <div
            className={`flex items-center border-b border-slate-100 pb-4 ${
              sidebarCollapsed ? "justify-center" : "gap-3"
            }`}
          >
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-600 text-sm font-black tracking-tight text-white shadow-xs">
              CT
            </div>
            {!sidebarCollapsed && (
              <div className="min-w-0">
                <div className="truncate text-sm font-bold leading-tight text-slate-900">
                  CivicTax Portal
                </div>
                <div className="truncate text-[11px] font-medium text-slate-500">
                  Municipal Officer Desk
                </div>
              </div>
            )}
          </div>

          {/* Navigation */}
          <div className="space-y-1.5">
            {!sidebarCollapsed && (
              <p className="px-3 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Navigation
              </p>
            )}
            <nav className="space-y-1">
              {navItems.map((item) => {
                const Icon = item.icon;
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => setActiveTab(item.id)}
                    title={item.label}
                    className={`flex h-10 w-full items-center gap-3 rounded-xl px-3 text-left text-[13px] font-semibold transition ${
                      sidebarCollapsed ? "justify-center px-0" : ""
                    } ${
                      active
                        ? "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200/80 shadow-2xs"
                        : "text-slate-600 hover:bg-slate-100/80 hover:text-slate-900"
                    }`}
                  >
                    <Icon
                      className={`h-4 w-4 shrink-0 ${
                        active ? "text-emerald-600" : "text-slate-400"
                      }`}
                    />
                    {!sidebarCollapsed && (
                      <span className="truncate">{item.label}</span>
                    )}
                  </button>
                );
              })}
            </nav>
          </div>
        </div>

        {/* Footer Officer Profile & Sign Out */}
        <div className="space-y-3 border-t border-slate-200 pt-4">
          {!sidebarCollapsed ? (
            <div className="flex items-center gap-2.5 rounded-xl border border-slate-200/80 bg-slate-50 p-3 text-xs">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-emerald-600 text-xs font-bold text-white">
                {officer?.name?.charAt(0) || "O"}
              </div>
              <div className="min-w-0">
                <div className="truncate font-semibold text-slate-900">
                  {officer?.name}
                </div>
                <div className="truncate font-mono text-[10px] text-slate-500">
                  {officer?.employeeId} • {officer?.role}
                </div>
                <div className="text-[10px] font-medium text-emerald-700">
                  Ward: {officer?.wardAssigned || "ALL"}
                </div>
              </div>
            </div>
          ) : (
            <div
              title={`${officer?.name} (${officer?.role})`}
              className="mx-auto flex h-9 w-9 items-center justify-center rounded-full bg-emerald-600 text-xs font-bold text-white"
            >
              {officer?.name?.charAt(0) || "O"}
            </div>
          )}

          <button
            onClick={handleLogout}
            title="Sign Out"
            className={`flex h-9 w-full items-center justify-center gap-2 rounded-xl border border-rose-200 bg-rose-50 text-xs font-semibold text-rose-700 transition hover:bg-rose-100 ${
              sidebarCollapsed ? "px-0" : "px-3"
            }`}
          >
            <LogOut className="h-3.5 w-3.5 shrink-0" />
            {!sidebarCollapsed && <span>Sign Out</span>}
          </button>
        </div>
      </aside>

      {/* Mobile & Tablet Slide-Over Sidebar Drawer */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex bg-slate-900/45 backdrop-blur-xs lg:hidden"
            onClick={() => setMobileMenuOpen(false)}
          >
            <motion.aside
              initial={{ x: -288 }}
              animate={{ x: 0 }}
              exit={{ x: -288 }}
              transition={{ type: "spring", damping: 28, stiffness: 320 }}
              onClick={(e) => e.stopPropagation()}
              className="flex h-full w-72 flex-col justify-between border-r border-slate-200 bg-white px-4 py-5 shadow-2xl"
            >
              <div className="space-y-5">
                <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-600 text-sm font-black text-white shadow-xs">
                      CT
                    </div>
                    <div>
                      <div className="text-sm font-bold leading-tight text-slate-900">
                        CivicTax Portal
                      </div>
                      <div className="text-[11px] font-medium text-slate-500">
                        Municipal Officer Desk
                      </div>
                    </div>
                  </div>
                  <button
                    onClick={() => setMobileMenuOpen(false)}
                    aria-label="Close navigation menu"
                    className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                  >
                    <X className="h-5 w-5" />
                  </button>
                </div>

                <div className="space-y-1.5">
                  <p className="px-3 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    Navigation
                  </p>
                  <nav className="space-y-1">
                    {navItems.map((item) => {
                      const Icon = item.icon;
                      const active = activeTab === item.id;
                      return (
                        <button
                          key={item.id}
                          onClick={() => {
                            setActiveTab(item.id);
                            setMobileMenuOpen(false);
                          }}
                          className={`flex h-10 w-full items-center gap-3 rounded-xl px-3 text-left text-[13px] font-semibold transition ${
                            active
                              ? "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200/80 shadow-2xs"
                              : "text-slate-600 hover:bg-slate-100/80 hover:text-slate-900"
                          }`}
                        >
                          <Icon
                            className={`h-4 w-4 shrink-0 ${
                              active ? "text-emerald-600" : "text-slate-400"
                            }`}
                          />
                          <span>{item.label}</span>
                        </button>
                      );
                    })}
                  </nav>
                </div>
              </div>

              <div className="space-y-3 border-t border-slate-200 pt-4">
                <div className="flex items-center gap-2.5 rounded-xl border border-slate-200/80 bg-slate-50 p-3 text-xs">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-emerald-600 text-xs font-bold text-white">
                    {officer?.name?.charAt(0) || "O"}
                  </div>
                  <div className="min-w-0">
                    <div className="truncate font-semibold text-slate-900">
                      {officer?.name}
                    </div>
                    <div className="truncate font-mono text-[10px] text-slate-500">
                      {officer?.employeeId} • {officer?.role}
                    </div>
                    <div className="text-[10px] font-medium text-emerald-700">
                      Ward: {officer?.wardAssigned || "ALL"}
                    </div>
                  </div>
                </div>

                <button
                  onClick={handleLogout}
                  className="flex h-9 w-full items-center justify-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 text-xs font-semibold text-rose-700 transition hover:bg-rose-100"
                >
                  <LogOut className="h-3.5 w-3.5 shrink-0" />
                  <span>Sign Out</span>
                </button>
              </div>
            </motion.aside>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col scroll-smooth">
        {/* Sticky Top Bar */}
        <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 px-4 py-3 backdrop-blur-md sm:px-6 lg:px-8">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex min-w-0 items-center gap-3">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                aria-label="Open navigation sidebar"
                className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-slate-700 transition hover:bg-slate-100 lg:hidden"
              >
                <Menu className="h-4 w-4" />
              </button>
              <div className="min-w-0">
                <h1 className="truncate text-base font-bold text-slate-900 sm:text-lg">
                  Municipality Officer Command Center
                </h1>
                <p className="truncate text-xs text-slate-500">
                  <span className="font-medium text-emerald-700 lg:hidden">
                    {officer?.name} ({officer?.role}) •{" "}
                  </span>
                  Citizens pay via WhatsApp • Real-time ledger sync
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {/* Citizen WhatsApp Simulator Toggle */}
              <button
                onClick={() => setBotOpen((v) => !v)}
                className={`inline-flex h-9 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-bold shadow-xs transition sm:px-3.5 ${
                  botOpen
                    ? "border-emerald-600 bg-emerald-50 text-emerald-700"
                    : "border-emerald-200 bg-emerald-50/70 text-emerald-700 hover:bg-emerald-100"
                }`}
              >
                <MessageCircle className="h-3.5 w-3.5 shrink-0" />
                <span>{botOpen ? "Close Bot" : "WhatsApp Bot"}</span>
              </button>

              {/* Add Tax Button */}
              <button
                onClick={() => {
                  setFormError("");
                  setShowAddModal(true);
                }}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-emerald-600 px-2.5 text-xs font-bold text-white shadow-xs transition hover:bg-emerald-700 sm:px-3.5"
              >
                <Plus className="h-3.5 w-3.5 shrink-0" />
                <span>Add Tax</span>
              </button>

              {/* Refresh Button */}
              <button
                onClick={handleRefresh}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-semibold text-slate-700 shadow-xs transition hover:bg-slate-50 sm:px-3.5"
              >
                <RefreshCw
                  className={`h-3.5 w-3.5 shrink-0 text-emerald-600 ${
                    isRefreshing ? "animate-spin" : ""
                  }`}
                />
                <span className="hidden sm:inline">Refresh</span>
              </button>

              <button
                onClick={handleLogout}
                title="Logout"
                className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-2.5 text-xs font-semibold text-rose-700 hover:bg-rose-100 lg:hidden"
              >
                <LogOut className="h-3.5 w-3.5 shrink-0" />
                <span className="hidden sm:inline">Logout</span>
              </button>
            </div>
          </div>

        </header>

        <main className="mx-auto w-full max-w-7xl space-y-6 p-4 pb-24 sm:p-6 lg:p-8">
          {/* 4 KPI Cards (2 per row on mobile/tablet, 4 per row on xl) */}
          <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="rounded-2xl border border-slate-200 bg-white p-3.5 shadow-xs sm:p-5"
            >
              <div className="flex items-center justify-between gap-2">
                <p className="text-[11px] font-medium text-slate-500 sm:text-xs">
                  Pending / Overdue
                </p>
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-amber-50 text-amber-600 sm:h-8 sm:w-8">
                  <AlertTriangle className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                </span>
              </div>
              <p className="mt-2 text-lg font-extrabold text-amber-600 sm:text-2xl">
                ₹{summary.totalDue.toLocaleString("en-IN")}
              </p>
              <p className="mt-1 text-[11px] text-slate-500 sm:text-xs">
                {summary.pendingCount} unpaid bill(s)
              </p>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.04 }}
              className="rounded-2xl border border-slate-200 bg-white p-3.5 shadow-xs sm:p-5"
            >
              <div className="flex items-center justify-between gap-2">
                <p className="text-[11px] font-medium text-slate-500 sm:text-xs">
                  Revenue Collected
                </p>
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600 sm:h-8 sm:w-8">
                  <CheckCircle2 className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                </span>
              </div>
              <p className="mt-2 text-lg font-extrabold text-emerald-600 sm:text-2xl">
                ₹{summary.totalPaid.toLocaleString("en-IN")}
              </p>
              <p className="mt-1 text-[11px] text-slate-500 sm:text-xs">
                {summary.paidCount} settled invoice(s)
              </p>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.08 }}
              className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-3.5 shadow-xs sm:p-5"
            >
              <div className="flex items-center justify-between gap-2">
                <p className="text-[11px] font-semibold text-emerald-800 sm:text-xs">
                  WhatsApp Paid
                </p>
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-emerald-100 text-emerald-700 sm:h-8 sm:w-8">
                  <MessageCircle className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                </span>
              </div>
              <p className="mt-2 text-lg font-extrabold text-slate-900 sm:text-2xl">
                ₹{summary.whatsappCollected.toLocaleString("en-IN")}
              </p>
              <p className="mt-1 text-[11px] text-emerald-700 sm:text-xs">
                Real-time bot sync
              </p>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.12 }}
              className="rounded-2xl border border-slate-200 bg-white p-3.5 shadow-xs sm:p-5"
            >
              <div className="flex items-center justify-between gap-2">
                <p className="text-[11px] font-medium text-slate-500 sm:text-xs">
                  Total Assessments
                </p>
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-sky-50 text-sky-600 sm:h-8 sm:w-8">
                  <FileCheck2 className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                </span>
              </div>
              <p className="mt-2 text-lg font-extrabold text-slate-900 sm:text-2xl">
                {summary.pendingCount + summary.paidCount}
              </p>
              <p className="mt-1 text-[11px] text-slate-500 sm:text-xs">
                {summary.paidCount} paid • {summary.pendingCount} due
              </p>
            </motion.div>
          </div>

          {/* TAB 0: DATA ANALYTICS & COLLECTION REVIEW */}
          {activeTab === "analytics" && (
            <div className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-base font-bold text-slate-900">
                    Revenue Analytics & Collector Review
                  </h2>
                  <p className="text-xs text-slate-500">
                    Real-time breakdown by tax category, payment channel, ward
                    performance, and overdue follow-ups.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveTab("taxes")}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 shadow-2xs transition hover:bg-slate-50"
                >
                  Open Tax Assessments
                  <ArrowRight className="h-3.5 w-3.5 text-emerald-600" />
                </button>
              </div>

              {analyticsQuery.data && (
                <>
                  {/* Collection Rate & Channel Comparison */}
                  <div className="grid gap-5 lg:grid-cols-12">
                    <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs lg:col-span-5">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                            Overall Collection Rate
                          </p>
                          <h3 className="mt-1 text-3xl font-extrabold text-slate-900">
                            {analyticsQuery.data.overview.collectionRate}%
                          </h3>
                        </div>
                        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600">
                          <TrendingUp className="h-6 w-6" />
                        </div>
                      </div>

                      <div className="mt-4 h-3 w-full overflow-hidden rounded-full bg-slate-100">
                        <div
                          className="h-full rounded-full bg-emerald-600 transition-all duration-500"
                          style={{
                            width: `${analyticsQuery.data.overview.collectionRate}%`,
                          }}
                        />
                      </div>

                      <div className="mt-5 grid grid-cols-2 gap-3 text-xs">
                        <div className="rounded-xl border border-slate-100 bg-slate-50 p-3">
                          <div className="text-slate-500">Total Billed</div>
                          <div className="mt-0.5 text-sm font-bold text-slate-900">
                            ₹
                            {analyticsQuery.data.overview.totalBilled.toLocaleString(
                              "en-IN"
                            )}
                          </div>
                        </div>
                        <div className="rounded-xl border border-amber-200/70 bg-amber-50/70 p-3">
                          <div className="text-amber-700">Overdue Arrears</div>
                          <div className="mt-0.5 text-sm font-bold text-amber-800">
                            ₹
                            {analyticsQuery.data.overview.totalOverdue.toLocaleString(
                              "en-IN"
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Channel Split */}
                      <div className="mt-5 space-y-2.5 border-t border-slate-100 pt-4 text-xs">
                        <p className="font-semibold text-slate-700">
                          Channel Split (WhatsApp vs Officer Counter)
                        </p>
                        <div className="flex items-center justify-between">
                          <span className="inline-flex items-center gap-1.5 text-emerald-700 font-medium">
                            <MessageCircle className="h-3.5 w-3.5" />
                            WhatsApp Bot ({analyticsQuery.data.channels.whatsapp.count} txns)
                          </span>
                          <span className="font-bold text-slate-900">
                            ₹
                            {analyticsQuery.data.channels.whatsapp.amount.toLocaleString(
                              "en-IN"
                            )}
                          </span>
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="inline-flex items-center gap-1.5 text-sky-700 font-medium">
                            <Landmark className="h-3.5 w-3.5" />
                            Officer Counter ({analyticsQuery.data.channels.counter.count} txns)
                          </span>
                          <span className="font-bold text-slate-900">
                            ₹
                            {analyticsQuery.data.channels.counter.amount.toLocaleString(
                              "en-IN"
                            )}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Revenue by Tax Category */}
                    <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs lg:col-span-7">
                      <h3 className="text-sm font-bold text-slate-900">
                        Revenue by Tax Category (Collected vs. Due)
                      </h3>
                      <p className="mt-0.5 text-xs text-slate-500">
                        Compare recovery progress across Property Tax, Shop Rent
                        Tax, Water, and Trade Licenses.
                      </p>

                      <div className="mt-5 space-y-4">
                        {analyticsQuery.data.categories.map((cat) => {
                          const total = cat.collected + cat.due;
                          const pct =
                            total > 0
                              ? Math.round((cat.collected / total) * 100)
                              : 0;
                          const labelMap: Record<string, string> = {
                            PROPERTY_TAX: "Property Tax",
                            SHOP_RENT_TAX: "Shop Rent Tax",
                            WATER_TAX: "Water & Sanitation Tax",
                            TRADE_LICENSE: "Trade License Fee",
                          };
                          return (
                            <div key={cat.category} className="space-y-1.5">
                              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                                <span className="font-semibold text-slate-800">
                                  {labelMap[cat.category] || cat.category}{" "}
                                  <span className="font-normal text-slate-400">
                                    ({cat.count} bills)
                                  </span>
                                </span>
                                <span className="font-mono text-slate-600">
                                  <strong className="text-emerald-700">
                                    ₹{cat.collected.toLocaleString("en-IN")}
                                  </strong>{" "}
                                  / ₹{total.toLocaleString("en-IN")} ({pct}%)
                                </span>
                              </div>
                              <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                                <div
                                  className="h-full rounded-full bg-emerald-500 transition-all duration-500"
                                  style={{ width: `${pct}%` }}
                                />
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </div>

                  {/* Pie Diagrams Row */}
                  <div className="grid gap-5 lg:grid-cols-2">
                    <AnalyticsPieChart
                      title="Tax Distribution by Category (Pie Diagram)"
                      subtitle="Total billed share across Property, Shop Rent, Water & Trade License"
                      centerLabel="Total Billed"
                      centerValue={`₹${analyticsQuery.data.overview.totalBilled.toLocaleString(
                        "en-IN"
                      )}`}
                      slices={[
                        {
                          label: "Property Tax",
                          value:
                            (analyticsQuery.data.categories.find(
                              (c) => c.category === "PROPERTY_TAX"
                            )?.collected ?? 0) +
                            (analyticsQuery.data.categories.find(
                              (c) => c.category === "PROPERTY_TAX"
                            )?.due ?? 0),
                          color: "#0284c7",
                        },
                        {
                          label: "Shop Rent Tax",
                          value:
                            (analyticsQuery.data.categories.find(
                              (c) => c.category === "SHOP_RENT_TAX"
                            )?.collected ?? 0) +
                            (analyticsQuery.data.categories.find(
                              (c) => c.category === "SHOP_RENT_TAX"
                            )?.due ?? 0),
                          color: "#d97706",
                        },
                        {
                          label: "Water & Sanitation",
                          value:
                            (analyticsQuery.data.categories.find(
                              (c) => c.category === "WATER_TAX"
                            )?.collected ?? 0) +
                            (analyticsQuery.data.categories.find(
                              (c) => c.category === "WATER_TAX"
                            )?.due ?? 0),
                          color: "#0891b2",
                        },
                        {
                          label: "Trade License",
                          value:
                            (analyticsQuery.data.categories.find(
                              (c) => c.category === "TRADE_LICENSE"
                            )?.collected ?? 0) +
                            (analyticsQuery.data.categories.find(
                              (c) => c.category === "TRADE_LICENSE"
                            )?.due ?? 0),
                          color: "#059669",
                        },
                      ]}
                    />

                    <AnalyticsPieChart
                      title="Collection Status & Channel Split (Pie Diagram)"
                      subtitle="WhatsApp vs. Officer Counter collections against Pending & Overdue dues"
                      centerLabel="Collected"
                      centerValue={`${analyticsQuery.data.overview.collectionRate}%`}
                      slices={[
                        {
                          label: "Paid via WhatsApp",
                          value: analyticsQuery.data.channels.whatsapp.amount,
                          color: "#10b981",
                        },
                        {
                          label: "Paid at Counter",
                          value: analyticsQuery.data.channels.counter.amount,
                          color: "#0284c7",
                        },
                        {
                          label: "Pending Dues",
                          value: analyticsQuery.data.overview.totalPending,
                          color: "#38bdf8",
                        },
                        {
                          label: "Overdue Arrears",
                          value: analyticsQuery.data.overview.totalOverdue,
                          color: "#f59e0b",
                        },
                      ]}
                    />
                  </div>

                  {/* Ward Performance & Priority Overdue Follow-ups */}
                  <div className="grid gap-5 lg:grid-cols-12">
                    {/* Ward-Wise Breakdown */}
                    <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white p-5 shadow-xs lg:col-span-6">
                      <h3 className="mb-3 text-sm font-bold text-slate-900">
                        Ward-Wise Collection Summary
                      </h3>
                      <table className="w-full text-left text-xs">
                        <thead className="border-b border-slate-200 bg-slate-50 text-slate-600">
                          <tr>
                            <th className="px-3 py-2.5 font-semibold">Ward</th>
                            <th className="px-3 py-2.5 font-semibold">Units</th>
                            <th className="px-3 py-2.5 font-semibold">
                              Collected
                            </th>
                            <th className="px-3 py-2.5 font-semibold">Due</th>
                            <th className="px-3 py-2.5 font-semibold">Rate</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {analyticsQuery.data.wards.map((w) => {
                            const wTotal = w.collected + w.due;
                            const wPct =
                              wTotal > 0
                                ? Math.round((w.collected / wTotal) * 100)
                                : 0;
                            return (
                              <tr key={w.wardNo} className="hover:bg-slate-50">
                                <td className="px-3 py-2.5 font-semibold text-slate-900">
                                  {w.wardNo}
                                </td>
                                <td className="px-3 py-2.5 text-slate-600">
                                  {w.propertiesCount}
                                </td>
                                <td className="px-3 py-2.5 font-semibold text-emerald-700">
                                  ₹{w.collected.toLocaleString("en-IN")}
                                </td>
                                <td className="px-3 py-2.5 font-semibold text-amber-700">
                                  ₹{w.due.toLocaleString("en-IN")}
                                </td>
                                <td className="px-3 py-2.5 font-mono font-bold text-slate-800">
                                  {wPct}%
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>

                    {/* Priority Overdue & Pending Follow-up */}
                    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs lg:col-span-6">
                      <h3 className="mb-3 text-sm font-bold text-slate-900">
                        Priority Follow-Up Accounts (Overdue & High Value)
                      </h3>
                      {analyticsQuery.data.priorityFollowUps.length === 0 ? (
                        <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-6 text-center text-xs font-medium text-emerald-700">
                          All municipal tax assessments are settled!
                        </div>
                      ) : (
                        <div className="space-y-2.5">
                          {analyticsQuery.data.priorityFollowUps.map((item) => (
                            <div
                              key={item.id}
                              className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-100 bg-slate-50/70 p-3 text-xs"
                            >
                              <div>
                                <div className="flex items-center gap-2">
                                  <span className="font-semibold text-slate-900">
                                    {item.citizenName}
                                  </span>
                                  <span
                                    className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                                      item.status === "OVERDUE"
                                        ? "bg-amber-100 text-amber-800"
                                        : "bg-sky-100 text-sky-800"
                                    }`}
                                  >
                                    {item.status}
                                  </span>
                                </div>
                                <div className="mt-0.5 font-mono text-[11px] text-slate-500">
                                  {item.parcelOrShopNo} ({item.wardNo}) •{" "}
                                  {item.citizenPhone}
                                </div>
                              </div>

                              <div className="flex items-center gap-3">
                                <span className="font-bold text-slate-900">
                                  ₹{item.totalAmount.toLocaleString("en-IN")}
                                </span>
                                <button
                                  onClick={() => collectMutation.mutate(item.id)}
                                  disabled={collectMutation.isPending}
                                  className="rounded-lg bg-slate-900 px-2.5 py-1.5 text-[11px] font-semibold text-white hover:bg-slate-800 disabled:opacity-50"
                                >
                                  Collect
                                </button>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                </>
              )}
            </div>
          )}

          {/* TAB 1: TAX ASSESSMENTS */}
          {activeTab === "taxes" && (
            <div className="space-y-4">
              <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-3.5 shadow-xs sm:flex-row sm:items-center sm:justify-between">
                <div className="relative w-full sm:max-w-xs">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => {
                      setSearchQuery(e.target.value);
                      setTaxPage(1);
                      setPropPage(1);
                      setInvPage(1);
                    }}
                    placeholder="Search citizen, ward, parcel..."
                    className="h-9 w-full rounded-lg border border-slate-200 bg-slate-50 pl-9 pr-3 text-xs text-slate-900 placeholder-slate-400 transition focus:border-emerald-600 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/15"
                  />
                </div>

                <div className="flex items-center justify-end gap-2.5">
                  <div className="relative flex items-center">
                    <Filter className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                    <select
                      aria-label="Filter by tax category"
                      value={categoryFilter}
                      onChange={(e) => {
                        setCategoryFilter(e.target.value);
                        setTaxPage(1);
                      }}
                      className="h-9 rounded-lg border border-slate-200 bg-slate-50 pl-8 pr-8 text-xs font-semibold text-slate-700 transition hover:bg-slate-100/70 focus:border-emerald-600 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/15"
                    >
                      <option value="ALL">All Categories</option>
                      <option value="PROPERTY_TAX">Property Tax</option>
                      <option value="SHOP_RENT_TAX">Shop Rent Tax</option>
                      <option value="WATER_TAX">Water Tax</option>
                      <option value="TRADE_LICENSE">Trade License</option>
                    </select>
                  </div>

                  <div className="inline-flex h-9 items-center rounded-lg border border-slate-200 bg-slate-50 p-0.5">
                    <button
                      type="button"
                      onClick={() => setViewMode("list")}
                      title="List View"
                      aria-label="List View"
                      className={`inline-flex h-7 w-8 items-center justify-center rounded-md transition ${
                        viewMode === "list"
                          ? "bg-white text-slate-900 shadow-xs"
                          : "text-slate-500 hover:text-slate-900"
                      }`}
                    >
                      <List className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setViewMode("grid")}
                      title="Grid View"
                      aria-label="Grid View"
                      className={`inline-flex h-7 w-8 items-center justify-center rounded-md transition ${
                        viewMode === "grid"
                          ? "bg-white text-slate-900 shadow-xs"
                          : "text-slate-500 hover:text-slate-900"
                      }`}
                    >
                      <LayoutGrid className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </div>

              {viewMode === "list" ? (
                <>
                  {/* Mobile Readable Cards (< md) */}
                  <div className="space-y-3 md:hidden">
                    {sortedTaxes.map(({ srNo, item: tax }) => {
                      const isPaid = tax.status === "PAID";
                      const isOverdue = tax.status === "OVERDUE";
                      return (
                        <div
                          key={tax.id}
                          className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <span className="font-mono text-[11px] font-semibold text-slate-500">
                                #{srNo} • {tax.assessmentId}
                              </span>
                              <h3 className="mt-0.5 text-sm font-bold text-slate-900">
                                {tax.title}
                              </h3>
                            </div>
                            <span
                              className={`shrink-0 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
                                isPaid
                                  ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                                  : isOverdue
                                  ? "border-amber-200 bg-amber-50 text-amber-700"
                                  : "border-sky-200 bg-sky-50 text-sky-700"
                              }`}
                            >
                              {tax.status}
                            </span>
                          </div>
                          <div className="mt-2.5 rounded-xl bg-slate-50 p-2.5 text-xs">
                            <div className="font-semibold text-slate-900">
                              {tax.citizen.name} •{" "}
                              <span className="font-mono text-emerald-700">
                                {tax.citizen.phone}
                              </span>
                            </div>
                            <div className="mt-0.5 text-[11px] text-slate-500">
                              {tax.property.parcelOrShopNo} (
                              {tax.property.wardNo})
                            </div>
                          </div>
                          <div className="mt-3 flex items-center justify-between gap-3 border-t border-slate-100 pt-3">
                            <div>
                              <div className="text-[11px] text-slate-500">
                                Total Payable
                              </div>
                              <div className="text-base font-extrabold text-slate-900">
                                ₹{tax.totalAmount.toLocaleString("en-IN")}
                              </div>
                            </div>
                            {isPaid ? (
                              <button
                                onClick={() => openInvoiceFromTax(tax)}
                                className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-700"
                              >
                                <ReceiptText className="h-3.5 w-3.5" />
                                Invoice / ACK
                              </button>
                            ) : (
                              <button
                                onClick={() => collectMutation.mutate(tax.id)}
                                disabled={collectMutation.isPending}
                                className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white disabled:opacity-50"
                              >
                                <CreditCard className="h-3.5 w-3.5" />
                                Collect
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Tablet & Desktop Table (md+) */}
                  <div className="hidden overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-xs md:block">
                    <table className="w-full min-w-[740px] text-left text-xs">
                      <thead className="border-b border-slate-200 bg-slate-50 text-slate-600">
                        <tr>
                          <th className="px-4 py-3">
                            <button
                              type="button"
                              onClick={() => handleSort("srNo")}
                              className="inline-flex items-center gap-1 font-semibold hover:text-slate-900"
                            >
                              Sr. No.
                              <ArrowUpDown className="h-3 w-3" />
                            </button>
                          </th>
                          <th className="px-4 py-3">
                            <button
                              type="button"
                              onClick={() => handleSort("title")}
                              className="inline-flex items-center gap-1 font-semibold hover:text-slate-900"
                            >
                              Assessment & Unit
                            <ArrowUpDown className="h-3 w-3" />
                          </button>
                        </th>
                        <th className="px-4 py-3">
                          <button
                            type="button"
                            onClick={() => handleSort("citizenName")}
                            className="inline-flex items-center gap-1 font-semibold hover:text-slate-900"
                          >
                            Citizen & Phone
                            <ArrowUpDown className="h-3 w-3" />
                          </button>
                        </th>
                        <th className="px-4 py-3">
                          <button
                            type="button"
                            onClick={() => handleSort("totalAmount")}
                            className="inline-flex items-center gap-1 font-semibold hover:text-slate-900"
                          >
                            Amount
                            <ArrowUpDown className="h-3 w-3" />
                          </button>
                        </th>
                        <th className="px-4 py-3">
                          <button
                            type="button"
                            onClick={() => handleSort("status")}
                            className="inline-flex items-center gap-1 font-semibold hover:text-slate-900"
                          >
                            Status
                            <ArrowUpDown className="h-3 w-3" />
                          </button>
                        </th>
                        <th className="px-4 py-3 font-semibold">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {sortedTaxes.map(({ srNo, item: tax }) => {
                        const isPaid = tax.status === "PAID";
                        const isOverdue = tax.status === "OVERDUE";
                        return (
                          <tr key={tax.id} className="hover:bg-slate-50/80">
                            <td className="px-4 py-3.5 font-mono font-semibold text-slate-700">
                              #{srNo}
                            </td>
                            <td className="px-4 py-3.5">
                              <div className="flex items-center gap-2.5">
                                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-100">
                                  {categoryIcon(tax.category)}
                                </div>
                                <div>
                                  <div className="font-semibold text-slate-900">
                                    {tax.title}
                                  </div>
                                  <div className="font-mono text-[11px] text-slate-500">
                                    {tax.assessmentId} •{" "}
                                    {tax.property.parcelOrShopNo} (
                                    {tax.property.wardNo})
                                  </div>
                                </div>
                              </div>
                            </td>
                            <td className="px-4 py-3.5">
                              <div className="font-medium text-slate-900">
                                {tax.citizen.name}
                              </div>
                              <div className="font-mono text-[11px] text-emerald-700">
                                {tax.citizen.phone}
                              </div>
                            </td>
                            <td className="px-4 py-3.5">
                              <div className="font-bold text-slate-900">
                                ₹{tax.totalAmount.toLocaleString("en-IN")}
                              </div>
                              <div className="text-[11px] text-slate-500">
                                Base ₹{tax.baseAmount.toLocaleString("en-IN")}
                              </div>
                            </td>
                            <td className="px-4 py-3.5">
                              <span
                                className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 font-semibold ${
                                  isPaid
                                    ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                                    : isOverdue
                                    ? "border-amber-200 bg-amber-50 text-amber-700"
                                    : "border-sky-200 bg-sky-50 text-sky-700"
                                }`}
                              >
                                {tax.status}
                              </span>
                            </td>
                            <td className="px-4 py-3.5 whitespace-nowrap">
                              {isPaid ? (
                                <button
                                  onClick={() => openInvoiceFromTax(tax)}
                                  className="inline-flex items-center gap-1 whitespace-nowrap rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 font-semibold text-emerald-700 hover:bg-emerald-100"
                                >
                                  <ReceiptText className="h-3.5 w-3.5" />
                                  Invoice / ACK
                                </button>
                              ) : (
                                <button
                                  onClick={() => collectMutation.mutate(tax.id)}
                                  disabled={collectMutation.isPending}
                                  className="inline-flex items-center gap-1 whitespace-nowrap rounded-lg bg-slate-900 px-3 py-1.5 font-semibold text-white hover:bg-slate-800 disabled:opacity-50"
                                >
                                  <CreditCard className="h-3.5 w-3.5" />
                                  Collect
                                </button>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
                </>
              ) : (
                <div className="grid gap-4 md:grid-cols-2">
                  {sortedTaxes.map(({ srNo, item: tax }, idx) => {
                    const isPaid = tax.status === "PAID";
                    const isOverdue = tax.status === "OVERDUE";

                    return (
                      <motion.div
                        key={tax.id}
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: idx * 0.03 }}
                        className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs"
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex items-center gap-3">
                            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-slate-100">
                              {categoryIcon(tax.category)}
                            </div>
                            <div>
                              <span className="font-mono text-xs text-slate-500">
                                #{srNo} • {tax.assessmentId} •{" "}
                                {tax.property.parcelOrShopNo} (
                                {tax.property.wardNo})
                              </span>
                              <h3 className="text-base font-bold text-slate-900">
                                {tax.title}
                              </h3>
                            </div>
                          </div>

                          <span
                            className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-semibold ${
                              isPaid
                                ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                                : isOverdue
                                ? "border-amber-200 bg-amber-50 text-amber-700"
                                : "border-sky-200 bg-sky-50 text-sky-700"
                            }`}
                          >
                            {isPaid ? (
                              <CheckCircle2 className="h-3.5 w-3.5" />
                            ) : isOverdue ? (
                              <AlertTriangle className="h-3.5 w-3.5" />
                            ) : (
                              <Clock className="h-3.5 w-3.5" />
                            )}
                            {tax.status}
                          </span>
                        </div>

                        <div className="mt-3 rounded-xl border border-slate-100 bg-slate-50 p-3 text-xs text-slate-700">
                          <div>
                            <strong>Owner:</strong> {tax.citizen.name} (
                            {tax.citizen.citizenId}) •{" "}
                            <span className="font-mono text-emerald-700">
                              {tax.citizen.phone}
                            </span>
                          </div>
                          <div className="mt-0.5 text-slate-500">
                            {tax.property.address} • {tax.property.usageType} (
                            {tax.property.areaSqFt} sq.ft)
                          </div>
                        </div>

                        <div className="mt-4 flex flex-wrap items-end justify-between gap-4 border-t border-slate-100 pt-4">
                          <div>
                            <p className="text-xs text-slate-500">
                              Base ₹{tax.baseAmount.toLocaleString("en-IN")} +
                              Penalty ₹
                              {tax.penaltyAmount.toLocaleString("en-IN")}
                            </p>
                            <p className="text-xl font-extrabold text-slate-900">
                              ₹{tax.totalAmount.toLocaleString("en-IN")}
                            </p>
                          </div>

                          {isPaid ? (
                            <div className="flex flex-col items-end gap-1.5">
                              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700">
                                {tax.payment?.channel === "WHATSAPP" ? (
                                  <MessageCircle className="h-3.5 w-3.5" />
                                ) : (
                                  <Landmark className="h-3.5 w-3.5" />
                                )}
                                Paid via {tax.payment?.channel}
                              </span>
                              <button
                                onClick={() => openInvoiceFromTax(tax)}
                                className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs font-semibold text-emerald-700 hover:bg-emerald-100"
                              >
                                <ReceiptText className="h-4 w-4" />
                                View Invoice, Receipt & ACK
                              </button>
                            </div>
                          ) : (
                            <button
                              onClick={() => collectMutation.mutate(tax.id)}
                              disabled={collectMutation.isPending}
                              className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-bold text-white transition hover:bg-slate-800 disabled:opacity-50"
                            >
                              <CreditCard className="h-4 w-4" />
                              {collectMutation.isPending
                                ? "Recording..."
                                : "Collect at Counter"}
                            </button>
                          )}
                        </div>
                      </motion.div>
                    );
                  })}
                </div>
              )}

              {taxesQuery.data?.pagination && (
                <Pagination
                  {...taxesQuery.data.pagination}
                  onPageChange={setTaxPage}
                />
              )}
            </div>
          )}

          {/* TAB 2: PROPERTY & SHOP REGISTRY */}
          {activeTab === "properties" && (
            <div className="space-y-4">
              <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-3.5 shadow-xs sm:flex-row sm:items-center sm:justify-between">
                <div className="relative w-full sm:max-w-xs">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => {
                      setSearchQuery(e.target.value);
                      setTaxPage(1);
                      setPropPage(1);
                      setInvPage(1);
                    }}
                    placeholder="Search parcel, ward, owner..."
                    className="h-9 w-full rounded-lg border border-slate-200 bg-slate-50 pl-9 pr-3 text-xs text-slate-900 placeholder-slate-400 transition focus:border-emerald-600 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/15"
                  />
                </div>

                <div className="flex items-center justify-end gap-3">
                  <span className="hidden text-xs font-semibold text-slate-500 sm:inline">
                    Property & Shop Registry
                  </span>
                  <div className="inline-flex h-9 items-center rounded-lg border border-slate-200 bg-slate-50 p-0.5">
                    <button
                      type="button"
                      onClick={() => setViewMode("list")}
                      title="List View"
                      aria-label="List View"
                      className={`inline-flex h-7 w-8 items-center justify-center rounded-md transition ${
                        viewMode === "list"
                          ? "bg-white text-slate-900 shadow-xs"
                          : "text-slate-500 hover:text-slate-900"
                      }`}
                    >
                      <List className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setViewMode("grid")}
                      title="Grid View"
                      aria-label="Grid View"
                      className={`inline-flex h-7 w-8 items-center justify-center rounded-md transition ${
                        viewMode === "grid"
                          ? "bg-white text-slate-900 shadow-xs"
                          : "text-slate-500 hover:text-slate-900"
                      }`}
                    >
                      <LayoutGrid className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </div>
              {viewMode === "list" ? (
                <>
                  {/* Mobile Readable Cards (< md) */}
                  <div className="space-y-3 md:hidden">
                    {sortedProps.map(({ srNo, item: prop }) => (
                      <div
                        key={prop.id}
                        className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono text-xs font-bold text-sky-700">
                            #{srNo} • {prop.parcelOrShopNo}
                          </span>
                          <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-700">
                            {prop.wardNo}
                          </span>
                        </div>
                        <h3 className="mt-1.5 text-sm font-bold text-slate-900">
                          {prop.usageType.replace("_", " ")} • {prop.areaSqFt}{" "}
                          sq.ft
                        </h3>
                        <p className="mt-0.5 text-xs text-slate-500">
                          {prop.address}
                        </p>
                        <div className="mt-2.5 rounded-xl bg-slate-50 p-2.5 text-xs">
                          <div className="font-semibold text-slate-900">
                            {prop.citizen.name}
                          </div>
                          <div className="font-mono text-[11px] text-emerald-700">
                            {prop.citizen.phone}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Tablet & Desktop Table (md+) */}
                  <div className="hidden overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-xs md:block">
                    <table className="w-full min-w-[720px] text-left text-xs">
                      <thead className="border-b border-slate-200 bg-slate-50 text-slate-600">
                        <tr>
                          <th className="px-4 py-3">
                            <button
                              type="button"
                              onClick={() => handleSort("srNo")}
                              className="inline-flex items-center gap-1 font-semibold hover:text-slate-900"
                            >
                              Sr. No.
                              <ArrowUpDown className="h-3 w-3" />
                            </button>
                          </th>
                          <th className="px-4 py-3">
                            <button
                              type="button"
                              onClick={() => handleSort("parcelOrShopNo")}
                            className="inline-flex items-center gap-1 font-semibold hover:text-slate-900"
                          >
                            Parcel / Shop No.
                            <ArrowUpDown className="h-3 w-3" />
                          </button>
                        </th>
                        <th className="px-4 py-3">
                          <button
                            type="button"
                            onClick={() => handleSort("usageType")}
                            className="inline-flex items-center gap-1 font-semibold hover:text-slate-900"
                          >
                            Usage & Area
                            <ArrowUpDown className="h-3 w-3" />
                          </button>
                        </th>
                        <th className="px-4 py-3">
                          <button
                            type="button"
                            onClick={() => handleSort("citizenName")}
                            className="inline-flex items-center gap-1 font-semibold hover:text-slate-900"
                          >
                            Owner & WhatsApp
                            <ArrowUpDown className="h-3 w-3" />
                          </button>
                        </th>
                        <th className="px-4 py-3">
                          <button
                            type="button"
                            onClick={() => handleSort("assessments")}
                            className="inline-flex items-center gap-1 font-semibold hover:text-slate-900"
                          >
                            Assessments
                            <ArrowUpDown className="h-3 w-3" />
                          </button>
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {sortedProps.map(({ srNo, item: prop }) => (
                        <tr key={prop.id} className="hover:bg-slate-50/80">
                          <td className="px-4 py-3.5 font-mono font-semibold text-slate-700">
                            #{srNo}
                          </td>
                          <td className="px-4 py-3.5">
                            <div className="font-mono font-bold text-sky-700">
                              {prop.parcelOrShopNo}
                            </div>
                            <div className="text-[11px] text-slate-500">
                              {prop.wardNo} • {prop.zone}
                            </div>
                          </td>
                          <td className="px-4 py-3.5">
                            <div className="font-semibold text-slate-900">
                              {prop.usageType.replace("_", " ")} (
                              {prop.areaSqFt} sq.ft)
                            </div>
                            <div className="text-[11px] text-slate-500">
                              {prop.address}
                            </div>
                          </td>
                          <td className="px-4 py-3.5">
                            <div className="font-medium text-slate-900">
                              {prop.citizen.name}
                            </div>
                            <div className="font-mono text-[11px] text-emerald-700">
                              {prop.citizen.phone}
                            </div>
                          </td>
                          <td className="px-4 py-3.5 space-y-1">
                            {prop.taxRecords.map((tr) => (
                              <div key={tr.id} className="font-mono text-[11px]">
                                {tr.assessmentId}: ₹
                                {tr.totalAmount.toLocaleString("en-IN")} (
                                <span
                                  className={
                                    tr.status === "PAID"
                                      ? "font-bold text-emerald-600"
                                      : "font-bold text-amber-600"
                                  }
                                >
                                  {tr.status}
                                </span>
                                )
                              </div>
                            ))}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                </>
              ) : (
                <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                  {sortedProps.map(({ srNo, item: prop }) => (
                    <div
                      key={prop.id}
                      className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-mono text-xs font-bold text-sky-700">
                          #{srNo} • {prop.parcelOrShopNo}
                        </span>
                        <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-700">
                          {prop.wardNo}
                        </span>
                      </div>
                      <h3 className="mt-2 text-base font-bold text-slate-900">
                        {prop.usageType.replace("_", " ")} • {prop.areaSqFt}{" "}
                        sq.ft
                      </h3>
                      <p className="mt-1 flex items-center gap-1 text-xs text-slate-500">
                        <MapPin className="h-3.5 w-3.5 text-emerald-600" />
                        {prop.address} ({prop.zone})
                      </p>

                      <div className="mt-4 rounded-xl border border-slate-100 bg-slate-50 p-3 text-xs">
                        <div className="font-semibold text-slate-900">
                          {prop.citizen.name} ({prop.citizen.citizenId})
                        </div>
                        <div className="font-mono text-emerald-700">
                          WhatsApp: {prop.citizen.phone}
                        </div>
                      </div>

                      <div className="mt-3 space-y-1.5 border-t border-slate-100 pt-3 text-xs">
                        {prop.taxRecords.map((tr) => (
                          <div
                            key={tr.id}
                            className="flex items-center justify-between"
                          >
                            <span className="text-slate-600">
                              {tr.assessmentId}
                            </span>
                            <span
                              className={`font-semibold ${
                                tr.status === "PAID"
                                  ? "text-emerald-600"
                                  : tr.status === "OVERDUE"
                                  ? "text-amber-600"
                                  : "text-sky-600"
                              }`}
                            >
                              ₹{tr.totalAmount.toLocaleString("en-IN")} (
                              {tr.status})
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {propertiesQuery.data?.pagination && (
                <Pagination
                  {...propertiesQuery.data.pagination}
                  onPageChange={setPropPage}
                />
              )}
            </div>
          )}

          {/* TAB 3: RECEIPTS, INVOICES & ACKNOWLEDGEMENTS */}
          {activeTab === "invoices" && (
            <div className="space-y-4">
              <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-3.5 shadow-xs sm:flex-row sm:items-center sm:justify-between">
                <div className="relative w-full sm:max-w-xs">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => {
                      setSearchQuery(e.target.value);
                      setTaxPage(1);
                      setPropPage(1);
                      setInvPage(1);
                    }}
                    placeholder="Search INV, RCP, ACK, citizen..."
                    className="h-9 w-full rounded-lg border border-slate-200 bg-slate-50 pl-9 pr-3 text-xs text-slate-900 placeholder-slate-400 transition focus:border-emerald-600 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/15"
                  />
                </div>
                <span className="text-xs font-semibold text-slate-500">
                  Official Receipts, Invoices & Acknowledgements
                </span>
              </div>
              {/* Mobile Readable Cards for Receipts & Invoices (< md) */}
              <div className="space-y-3 md:hidden">
                {sortedInvoices.map(({ srNo, item: inv }) => (
                  <div
                    key={inv.id}
                    className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-xs font-bold text-emerald-700">
                        #{srNo} • {inv.invoiceNumber}
                      </span>
                      <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[10px] font-semibold text-emerald-700">
                        {inv.payment.channel}
                      </span>
                    </div>

                    <div className="mt-2 text-sm font-bold text-slate-900">
                      {inv.payment.taxRecord.title}
                    </div>
                    <div className="mt-0.5 font-mono text-[11px] text-slate-500">
                      {inv.payment.taxRecord.property.parcelOrShopNo} •{" "}
                      {inv.payment.taxRecord.assessmentId}
                    </div>

                    <div className="mt-2.5 grid grid-cols-2 gap-2 rounded-xl bg-slate-50 p-2.5 font-mono text-[11px]">
                      <div>
                        <span className="block font-sans text-[10px] text-slate-400">
                          Receipt No
                        </span>
                        <span className="font-semibold text-amber-700">
                          {inv.receiptNumber}
                        </span>
                      </div>
                      <div>
                        <span className="block font-sans text-[10px] text-slate-400">
                          Acknowledgement
                        </span>
                        <span className="font-semibold text-sky-700">
                          {inv.acknowledgementNumber}
                        </span>
                      </div>
                      <div className="col-span-2 border-t border-slate-200/70 pt-1.5 font-sans">
                        <span className="font-semibold text-slate-900">
                          {inv.payment.citizen.name}
                        </span>{" "}
                        <span className="font-mono text-slate-500">
                          ({inv.payment.citizen.phone})
                        </span>
                      </div>
                    </div>

                    <div className="mt-3 flex items-center justify-between gap-3 border-t border-slate-100 pt-3">
                      <div className="text-base font-extrabold text-slate-900">
                        ₹{inv.payment.amount.toLocaleString("en-IN")}
                      </div>
                      <button
                        onClick={() => openInvoiceRecord(inv)}
                        className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs font-semibold text-emerald-700 hover:bg-emerald-100"
                      >
                        <ReceiptText className="h-3.5 w-3.5" />
                        View & Print
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              {/* Tablet & Desktop Table (md+) */}
              <div className="hidden overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-xs md:block">
                <table className="w-full min-w-[820px] text-left text-xs">
                  <thead className="border-b border-slate-200 bg-slate-50 text-slate-600">
                    <tr>
                      <th className="px-4 py-3">
                        <button
                          type="button"
                          onClick={() => handleSort("srNo")}
                          className="inline-flex items-center gap-1 font-semibold hover:text-slate-900"
                        >
                          Sr. No.
                          <ArrowUpDown className="h-3 w-3" />
                        </button>
                      </th>
                      <th className="px-4 py-3">
                        <button
                          type="button"
                          onClick={() => handleSort("invoiceNumber")}
                          className="inline-flex items-center gap-1 font-semibold hover:text-slate-900"
                        >
                          Invoice / Receipt / ACK
                          <ArrowUpDown className="h-3 w-3" />
                        </button>
                      </th>
                      <th className="px-4 py-3">
                        <button
                          type="button"
                          onClick={() => handleSort("citizenName")}
                          className="inline-flex items-center gap-1 font-semibold hover:text-slate-900"
                        >
                          Citizen & Phone
                          <ArrowUpDown className="h-3 w-3" />
                        </button>
                      </th>
                      <th className="px-4 py-3">
                        <button
                          type="button"
                          onClick={() => handleSort("taxTitle")}
                          className="inline-flex items-center gap-1 font-semibold hover:text-slate-900"
                        >
                          Property / Tax
                          <ArrowUpDown className="h-3 w-3" />
                        </button>
                      </th>
                      <th className="px-4 py-3">
                        <button
                          type="button"
                          onClick={() => handleSort("channel")}
                          className="inline-flex items-center gap-1 font-semibold hover:text-slate-900"
                        >
                          Channel
                          <ArrowUpDown className="h-3 w-3" />
                        </button>
                      </th>
                      <th className="px-4 py-3">
                        <button
                          type="button"
                          onClick={() => handleSort("amount")}
                          className="inline-flex items-center gap-1 font-semibold hover:text-slate-900"
                        >
                          Amount
                          <ArrowUpDown className="h-3 w-3" />
                        </button>
                      </th>
                      <th className="px-4 py-3 font-semibold">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {sortedInvoices.map(({ srNo, item: inv }) => (
                      <tr key={inv.id} className="hover:bg-slate-50">
                        <td className="px-4 py-3 font-mono font-semibold whitespace-nowrap text-slate-700">
                          #{srNo}
                        </td>
                        <td className="px-4 py-3 font-mono whitespace-nowrap">
                          <div className="font-semibold text-emerald-700">
                            {inv.invoiceNumber}
                          </div>
                          <div className="text-amber-700">
                            {inv.receiptNumber}
                          </div>
                          <div className="text-sky-700">
                            {inv.acknowledgementNumber}
                          </div>
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap">
                          <div className="font-semibold text-slate-900">
                            {inv.payment.citizen.name}
                          </div>
                          <div className="font-mono text-slate-500">
                            {inv.payment.citizen.phone}
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <div className="font-medium text-slate-900">
                            {inv.payment.taxRecord.title}
                          </div>
                          <div className="font-mono text-slate-500">
                            {inv.payment.taxRecord.property.parcelOrShopNo} •{" "}
                            {inv.payment.taxRecord.assessmentId}
                          </div>
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap">
                          <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 font-semibold text-emerald-700">
                            {inv.payment.channel}
                          </span>
                        </td>
                        <td className="px-4 py-3 font-bold whitespace-nowrap text-slate-900">
                          ₹{inv.payment.amount.toLocaleString("en-IN")}
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap">
                          <button
                            onClick={() => openInvoiceRecord(inv)}
                            className="inline-flex items-center gap-1 whitespace-nowrap rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 font-semibold text-emerald-700 hover:bg-emerald-100"
                          >
                            <ReceiptText className="h-3.5 w-3.5" />
                            View & Print
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {invoicesQuery.data?.pagination && (
                <Pagination
                  {...invoicesQuery.data.pagination}
                  onPageChange={setInvPage}
                />
              )}
            </div>
          )}

          {/* TAB 4: CLOUDINARY & GCP CLOUD BUCKET LOADER */}
          {activeTab === "storage" && (
            <div className="grid gap-6 md:grid-cols-2">
              <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
                <div className="flex items-center gap-2.5">
                  <UploadCloud className="h-5 w-5 text-emerald-600" />
                  <h3 className="text-base font-bold text-slate-900">
                    Municipal Property & Tax Document Uploader
                  </h3>
                </div>
                <p className="mt-1 text-xs text-slate-500">
                  Uses <strong>Cloudinary</strong> by default (configured in{" "}
                  <code>.env</code>) with seamless switching to the{" "}
                  <strong>GCP Cloud Storage Bucket</strong> loader utility.
                </p>

                <div className="mt-4 flex gap-2">
                  <button
                    type="button"
                    onClick={() => setStorageProvider("cloudinary")}
                    className={`flex-1 rounded-xl py-2 text-xs font-bold transition ${
                      storageProvider === "cloudinary"
                        ? "bg-emerald-600 text-white"
                        : "border border-slate-200 bg-slate-50 text-slate-700"
                    }`}
                  >
                    Cloudinary (Active)
                  </button>
                  <button
                    type="button"
                    onClick={() => setStorageProvider("gcp")}
                    className={`flex-1 rounded-xl py-2 text-xs font-bold transition ${
                      storageProvider === "gcp"
                        ? "bg-sky-600 text-white"
                        : "border border-slate-200 bg-slate-50 text-slate-700"
                    }`}
                  >
                    GCP Cloud Bucket
                  </button>
                </div>

                <label className="mt-4 flex cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-slate-50 p-6 text-center hover:border-emerald-500">
                  <Cloud className="mb-2 h-7 w-7 text-sky-600" />
                  <span className="text-xs font-semibold text-slate-700">
                    {uploadMutation.isPending
                      ? "Uploading to cloud storage..."
                      : "Click to upload Property Deed / Shop Inspection / Receipt PDF"}
                  </span>
                  <input
                    type="file"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) uploadMutation.mutate(f);
                    }}
                  />
                </label>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
                <h3 className="text-base font-bold text-slate-900">
                  Storage Loader Output
                </h3>
                <p className="mt-1 text-xs text-slate-500">
                  Resolves optimized Cloudinary CDN URLs or GCP V4 Signed Read
                  URLs.
                </p>

                {uploadResult ? (
                  <div className="mt-4 space-y-2 rounded-xl border border-emerald-200 bg-emerald-50/50 p-4 text-xs">
                    <div>
                      <span className="text-slate-500">Provider:</span>{" "}
                      <span className="font-mono font-bold text-emerald-700">
                        {uploadResult.provider.toUpperCase()}
                      </span>
                      {uploadResult.simulated && (
                        <span className="ml-2 rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold text-amber-800">
                          Dev Fallback (add env keys for live upload)
                        </span>
                      )}
                    </div>
                    <div className="break-all">
                      <span className="text-slate-500">Asset Key:</span>{" "}
                      <span className="font-mono text-slate-800">
                        {uploadResult.assetKey}
                      </span>
                    </div>
                    <div className="break-all">
                      <span className="text-slate-500">Loader URL:</span>{" "}
                      <span className="font-mono text-sky-700">
                        {uploadResult.url}
                      </span>
                    </div>
                  </div>
                ) : (
                  <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-6 text-center text-xs text-slate-500">
                    Upload a file on the left to test Cloudinary or GCP Bucket
                    URL generation.
                  </div>
                )}
              </div>
            </div>
          )}
        </main>
      </div>

      <InvoiceModal
        invoice={selectedInvoice}
        onClose={() => setSelectedInvoice(null)}
      />

      {/* Add Tax Assessment Modal */}
      {showAddModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
          onClick={() => setShowAddModal(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-slate-200 bg-white shadow-2xl"
          >
            {/* Modal Header */}
            <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50/80 px-6 py-4">
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  Add New Tax Assessment
                </h3>
                <p className="text-xs text-slate-500">
                  Saves to PostgreSQL and syncs automatically to the citizen&apos;s
                  WhatsApp Chatbot.
                </p>
              </div>
              <button
                onClick={() => setShowAddModal(false)}
                className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-200/60 hover:text-slate-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                createTaxMutation.mutate();
              }}
              className="space-y-5 p-6"
            >
              {/* Section 1: Citizen */}
              <div className="space-y-3 rounded-xl border border-slate-200/80 bg-slate-50/50 p-4">
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  1. Citizen Information
                </p>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">
                      Citizen Full Name *
                    </label>
                    <input
                      required
                      value={taxForm.citizenName}
                      onChange={(e) =>
                        setTaxForm({ ...taxForm, citizenName: e.target.value })
                      }
                      placeholder="e.g. Rohan Verma"
                      className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs text-slate-900 placeholder-slate-400 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-500/15"
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">
                      WhatsApp Phone Number *
                    </label>
                    <input
                      required
                      value={taxForm.citizenPhone}
                      onChange={(e) =>
                        setTaxForm({ ...taxForm, citizenPhone: e.target.value })
                      }
                      placeholder="e.g. +919822334455"
                      className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs text-slate-900 placeholder-slate-400 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-500/15"
                    />
                  </div>
                </div>
              </div>

              {/* Section 2: Property / Shop */}
              <div className="space-y-3 rounded-xl border border-slate-200/80 bg-slate-50/50 p-4">
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  2. Property / Shop Details
                </p>
                <div className="grid gap-3 sm:grid-cols-3">
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">
                      Parcel / Shop No *
                    </label>
                    <input
                      required
                      value={taxForm.parcelOrShopNo}
                      onChange={(e) =>
                        setTaxForm({
                          ...taxForm,
                          parcelOrShopNo: e.target.value,
                        })
                      }
                      placeholder="e.g. WARD07-PLOT-99"
                      className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs text-slate-900 placeholder-slate-400 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-500/15"
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">
                      Ward No *
                    </label>
                    <input
                      required
                      value={taxForm.wardNo}
                      onChange={(e) =>
                        setTaxForm({ ...taxForm, wardNo: e.target.value })
                      }
                      placeholder="e.g. Ward-07"
                      className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs text-slate-900 placeholder-slate-400 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-500/15"
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">
                      Property Usage
                    </label>
                    <select
                      value={taxForm.usageType}
                      onChange={(e) =>
                        setTaxForm({ ...taxForm, usageType: e.target.value })
                      }
                      className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-500/15"
                    >
                      <option value="RESIDENTIAL">Residential</option>
                      <option value="COMMERCIAL_SHOP">Commercial Shop</option>
                      <option value="INDUSTRIAL">Industrial</option>
                      <option value="MIXED_USE">Mixed Use</option>
                    </select>
                  </div>

                  <div className="sm:col-span-3">
                    <label className="mb-1 block text-xs font-semibold text-slate-700">
                      Property / Shop Address
                    </label>
                    <input
                      value={taxForm.address}
                      onChange={(e) =>
                        setTaxForm({ ...taxForm, address: e.target.value })
                      }
                      placeholder="e.g. Plot 99, Sector 7 Civic Enclave, Metro City"
                      className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs text-slate-900 placeholder-slate-400 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-500/15"
                    />
                  </div>
                </div>
              </div>

              {/* Section 3: Tax Assessment & Financials */}
              <div className="space-y-3 rounded-xl border border-slate-200/80 bg-slate-50/50 p-4">
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  3. Tax Assessment & Financials
                </p>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">
                      Tax Category *
                    </label>
                    <select
                      value={taxForm.category}
                      onChange={(e) =>
                        setTaxForm({ ...taxForm, category: e.target.value })
                      }
                      className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-500/15"
                    >
                      <option value="PROPERTY_TAX">Property Tax</option>
                      <option value="SHOP_RENT_TAX">Shop Rent Tax</option>
                      <option value="WATER_TAX">Water & Sanitation Tax</option>
                      <option value="TRADE_LICENSE">Trade License Fee</option>
                    </select>
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">
                      Assessment Title *
                    </label>
                    <input
                      required
                      value={taxForm.title}
                      onChange={(e) =>
                        setTaxForm({ ...taxForm, title: e.target.value })
                      }
                      placeholder="e.g. Municipal Market Shop Rent Tax (Shop #25)"
                      className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs text-slate-900 placeholder-slate-400 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-500/15"
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">
                      Base Tax Amount (INR) *
                    </label>
                    <input
                      type="number"
                      required
                      min="1"
                      value={taxForm.baseAmount}
                      onChange={(e) =>
                        setTaxForm({ ...taxForm, baseAmount: e.target.value })
                      }
                      placeholder="e.g. 10500"
                      className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs text-slate-900 placeholder-slate-400 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-500/15"
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">
                      Late Penalty (INR)
                    </label>
                    <input
                      type="number"
                      min="0"
                      value={taxForm.penaltyAmount}
                      onChange={(e) =>
                        setTaxForm({
                          ...taxForm,
                          penaltyAmount: e.target.value,
                        })
                      }
                      placeholder="e.g. 0"
                      className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs text-slate-900 placeholder-slate-400 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-500/15"
                    />
                  </div>
                </div>

                {/* Live Total Preview */}
                <div className="flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50/80 px-4 py-2.5 text-xs">
                  <span className="font-semibold text-emerald-800">
                    Total Payable Amount
                  </span>
                  <span className="text-sm font-extrabold text-emerald-700">
                    ₹
                    {(
                      Number(taxForm.baseAmount || 0) +
                      Number(taxForm.penaltyAmount || 0)
                    ).toLocaleString("en-IN")}
                  </span>
                </div>
              </div>

              {formError && (
                <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-medium text-rose-700">
                  {formError}
                </div>
              )}

              <div className="flex items-center justify-end gap-2.5 border-t border-slate-100 pt-4">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={createTaxMutation.isPending}
                  className="rounded-xl bg-emerald-600 px-5 py-2 text-xs font-bold text-white shadow-xs transition hover:bg-emerald-700 disabled:opacity-50"
                >
                  {createTaxMutation.isPending
                    ? "Saving Assessment..."
                    : "Save Tax Assessment"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <WhatsAppBotWidget
        open={botOpen}
        onOpenChange={setBotOpen}
        hideFloatingButton
        onPaymentSuccess={() => {
          queryClient.invalidateQueries({ queryKey: ["analytics"] });
          queryClient.invalidateQueries({ queryKey: ["taxes"] });
          queryClient.invalidateQueries({ queryKey: ["invoices"] });
          queryClient.invalidateQueries({ queryKey: ["properties"] });
        }}
      />
    </div>
  );
}
