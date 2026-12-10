"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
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
  Cloud,
  LayoutDashboard,
  LayoutGrid,
  List,
  ArrowUpDown,
  FileCheck2,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  Check,
  Plus,
  X,
  BarChart3,
  Filter,
  Menu,
  Pencil,
  AlertCircle,
  BellRing,
  Globe,
  UserCog,
  Users,
  Loader2,
} from "lucide-react";
import {
  DASHBOARD_LANGUAGES,
  DASHBOARD_TEXT,
  DashboardLang,
} from "@/lib/dashboard-i18n";
import InvoiceModal, { InvoiceModalData } from "@/components/InvoiceModal";
import WhatsAppBotWidget from "@/components/WhatsAppBotWidget";
import Pagination from "@/components/Pagination";
import {
  DashboardShellSkeleton,
  ResponsiveListTableSkeleton,
} from "@/components/Skeleton";
import AnalyticsOverviewTab from "./_components/AnalyticsOverviewTab";
import EditTaxModal from "./_components/EditTaxModal";
import CloudinaryVaultTab from "./_components/CloudinaryVaultTab";
import {
  AnalyticsData,
  InvoiceRecord,
  OfficerProfile,
  PaginationMeta,
  PropertyInfo,
  TaxRecordItem,
} from "./types";

type DashboardTab =
  | "analytics"
  | "taxes"
  | "properties"
  | "invoices"
  | "storage";

export default function OfficerDashboardPage() {
  const router = useRouter();
  const queryClient = useQueryClient();

  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [sidebarHovered, setSidebarHovered] = useState(false);
  const isSidebarExpanded = !sidebarCollapsed || sidebarHovered;
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [viewMode, setViewMode] = useState<"grid" | "list">("list");
  const [sortConfig, setSortConfig] = useState<{
    field: string;
    dir: "asc" | "desc";
  }>({ field: "srNo", dir: "asc" });

  const [activeTab, setActiveTab] = useState<DashboardTab>("analytics");

  useEffect(() => {
    const param = new URLSearchParams(window.location.search).get("tab");
    if (
      param === "analytics" ||
      param === "taxes" ||
      param === "properties" ||
      param === "invoices" ||
      param === "storage"
    ) {
      setActiveTab(param);
    }
  }, []);
  const [dashboardLang, setDashboardLang] = useState<DashboardLang>("en");
  const t = DASHBOARD_TEXT[dashboardLang];
  const [langMenuOpen, setLangMenuOpen] = useState(false);
  const langMenuRef = useRef<HTMLDivElement | null>(null);
  const [categoryFilter, setCategoryFilter] = useState<string>("ALL");
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [manualRefreshing, setManualRefreshing] = useState(false);
  const [collectingId, setCollectingId] = useState<string | null>(null);
  const [loggingOut, setLoggingOut] = useState(false);
  const [openTaxMenu, setOpenTaxMenu] = useState<
    "merged" | "category" | "status" | null
  >(null);
  const taxFilterRef = useRef<HTMLDivElement | null>(null);
  const [searchQuery, setSearchQuery] = useState("");

  useEffect(() => {
    if (!openTaxMenu) return;
    const handleOutside = (e: MouseEvent) => {
      if (
        taxFilterRef.current &&
        !taxFilterRef.current.contains(e.target as Node)
      ) {
        setOpenTaxMenu(null);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpenTaxMenu(null);
    };
    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("keydown", handleKey);
    };
  }, [openTaxMenu]);

  useEffect(() => {
    if (!langMenuOpen) return;
    const handleOutside = (e: MouseEvent) => {
      if (
        langMenuRef.current &&
        !langMenuRef.current.contains(e.target as Node)
      ) {
        setLangMenuOpen(false);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setLangMenuOpen(false);
    };
    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("keydown", handleKey);
    };
  }, [langMenuOpen]);
  const [taxPage, setTaxPage] = useState(1);
  const [propPage, setPropPage] = useState(1);
  const [invPage, setInvPage] = useState(1);

  const [selectedInvoice, setSelectedInvoice] =
    useState<InvoiceModalData | null>(null);
  const [editingTax, setEditingTax] = useState<TaxRecordItem | null>(null);
  const [botOpen, setBotOpen] = useState(false);
  const [botPhone, setBotPhone] = useState("+919876543210");
  const [botRefreshKey, setBotRefreshKey] = useState(0);
  const [reminderPendingId, setReminderPendingId] = useState<string | null>(
    null
  );
  const [reminderNotice, setReminderNotice] = useState<{
    message: string;
    phone: string | null;
    isError?: boolean;
  } | null>(null);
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
    penaltyAmount: "0",
    status: "PENDING",
  });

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

  const analyticsQuery = useQuery({
    queryKey: ["analytics"],
    queryFn: async () => {
      const res = await fetch("/api/analytics", { cache: "no-store" });
      if (res.status === 401) {
        router.push("/");
        throw new Error("Unauthorized");
      }
      return (await res.json()) as AnalyticsData;
    },
    refetchInterval: 4000,
  });

  const taxesQuery = useQuery({
    queryKey: ["taxes", taxPage, categoryFilter, statusFilter, searchQuery],
    queryFn: async () => {
      const params = new URLSearchParams({
        page: String(taxPage),
        limit: "6",
        category: categoryFilter,
        status: statusFilter,
        search: searchQuery,
      });
      const res = await fetch(`/api/taxes?${params.toString()}`, {
        cache: "no-store",
      });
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
      const res = await fetch(`/api/properties?${params.toString()}`, {
        cache: "no-store",
      });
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
      const res = await fetch(`/api/invoices?${params.toString()}`, {
        cache: "no-store",
      });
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
      setCollectingId(taxRecordId);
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
    onSettled: () => {
      setCollectingId(null);
    },
  });

  const handleCollectTax = (taxRecordId: string) => {
    if (collectMutation.isPending) return;
    collectMutation.mutate(taxRecordId);
  };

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

  const reminderMutation = useMutation({
    mutationFn: async (payload: {
      mode: "single" | "broadcast_overdue";
      taxRecordId?: string;
    }) => {
      if (payload.mode === "single" && payload.taxRecordId) {
        setReminderPendingId(payload.taxRecordId);
      } else {
        setReminderPendingId("BROADCAST");
      }
      const res = await fetch("/api/whatsapp/reminder", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || "Failed to send WhatsApp reminder.");
      }
      return data as {
        success: boolean;
        sentCount: number;
        citizenCount: number;
        notifiedPhones: string[];
        primaryPhone: string | null;
      };
    },
    onSuccess: (data, vars) => {
      setBotRefreshKey((k) => k + 1);
      if (botOpen && data.primaryPhone) {
        setBotPhone(data.primaryPhone);
      }
      setReminderNotice({
        message:
          vars.mode === "broadcast_overdue"
            ? `Broadcasted official overdue notice to ${data.citizenCount} citizen${data.citizenCount === 1 ? "" : "s"} (${data.sentCount} overdue bill${data.sentCount === 1 ? "" : "s"}).`
            : `Official reminder pushed to citizen's WhatsApp chat (${data.primaryPhone ?? ""}).`,
        phone: data.primaryPhone,
      });
    },
    onError: (err) => {
      setReminderNotice({
        message:
          err instanceof Error
            ? err.message
            : "Could not send WhatsApp reminder.",
        phone: null,
        isError: true,
      });
    },
    onSettled: () => {
      setReminderPendingId(null);
    },
  });

  const handleSendReminder = (payload: {
    mode: "single" | "broadcast_overdue";
    taxRecordId?: string;
  }) => {
    if (reminderMutation.isPending) return;
    reminderMutation.mutate(payload);
  };

  const handleLogout = async () => {
    if (loggingOut) return;
    setLoggingOut(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      queryClient.clear();
      router.push("/");
    } finally {
      setLoggingOut(false);
    }
  };

  const handleRefresh = async () => {
    if (manualRefreshing) return;
    setManualRefreshing(true);
    try {
      await Promise.all([
        queryClient.invalidateQueries(),
        queryClient.refetchQueries({ type: "active" }),
        new Promise((r) => setTimeout(r, 350)),
      ]);
    } finally {
      setManualRefreshing(false);
    }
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
        return <Building2 className="h-4 w-4 text-blue-700" aria-hidden="true" />;
      case "SHOP_RENT_TAX":
        return <Store className="h-4 w-4 text-amber-700" aria-hidden="true" />;
      case "WATER_TAX":
        return <Droplets className="h-4 w-4 text-cyan-700" aria-hidden="true" />;
      case "TRADE_LICENSE":
        return (
          <FileBadge2 className="h-4 w-4 text-emerald-700" aria-hidden="true" />
        );
    }
  };

  const formatShortDate = (iso?: string | null) => {
    if (!iso) return "—";
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return "—";
    return d.toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

  const getDueUrgency = (dueDateIso: string, status: string) => {
    if (status === "PAID") {
      return {
        label: "Settled",
        badgeClass: "border-emerald-200 bg-emerald-50 text-emerald-800",
      };
    }
    const due = new Date(dueDateIso);
    if (Number.isNaN(due.getTime())) {
      return {
        label: "Scheduled",
        badgeClass: "border-slate-200 bg-slate-50 text-slate-700",
      };
    }
    const now = new Date();
    const todayUtc = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
    const dueUtc = Date.UTC(due.getFullYear(), due.getMonth(), due.getDate());
    const diffDays = Math.round((dueUtc - todayUtc) / 86_400_000);

    if (diffDays < 0) {
      const abs = Math.abs(diffDays);
      return {
        label: `Overdue by ${abs} day${abs === 1 ? "" : "s"}`,
        badgeClass: "border-rose-200 bg-rose-50 text-rose-800",
      };
    }
    if (diffDays === 0) {
      return {
        label: "Due today",
        badgeClass: "border-amber-300 bg-amber-50 text-amber-900",
      };
    }
    if (diffDays <= 15) {
      return {
        label: `Due in ${diffDays} day${diffDays === 1 ? "" : "s"}`,
        badgeClass: "border-amber-200 bg-amber-50 text-amber-800",
      };
    }
    return {
      label: `Due in ${diffDays} days`,
      badgeClass: "border-sky-200 bg-sky-50 text-sky-800",
    };
  };

  const officer = officerQuery.data;
  const officerAssignedWards = (officer?.wardAssigned || "")
    .split(",")
    .map((w) => w.trim())
    .filter(Boolean);
  const canManageWardUsers =
    officer?.role === "ADMIN" ||
    (officer?.role === "TAX_COLLECTOR" &&
      (officerAssignedWards.length > 1 ||
        officer?.wardAssigned?.trim().toUpperCase() === "ALL"));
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
      case "dueDate":
        return new Date(row.item.dueDate).getTime();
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
    return <DashboardShellSkeleton isSidebarExpanded={isSidebarExpanded} />;
  }

  const navItems: {
    id: DashboardTab;
    label: string;
    icon: typeof BarChart3;
    badge?: number;
  }[] = [
      { id: "analytics", label: t.nav.analytics, icon: BarChart3 },
      { id: "taxes", label: t.nav.taxes, icon: LayoutDashboard },
      { id: "properties", label: t.nav.properties, icon: Building2 },
      { id: "invoices", label: t.nav.invoices, icon: ReceiptText },
      { id: "storage", label: t.nav.storage, icon: Cloud },
    ];

  const isRefreshing =
    manualRefreshing ||
    analyticsQuery.isFetching ||
    taxesQuery.isFetching ||
    propertiesQuery.isFetching ||
    invoicesQuery.isFetching;

  return (
    <div className="flex min-h-screen scroll-smooth bg-slate-50 text-slate-900">
      {isRefreshing && (
        <div
          aria-hidden="true"
          className="fixed inset-x-0 top-0 z-50 h-0.5 overflow-hidden bg-emerald-100"
        >
          <motion.div
            className="h-full w-1/3 bg-emerald-600"
            initial={{ x: "-100%" }}
            animate={{ x: "300%" }}
            transition={{ repeat: Infinity, duration: 1.1, ease: "easeInOut" }}
          />
        </div>
      )}
      {/* Collapsible + Hover-to-Expand Executive Light Sidebar (Desktop) */}
      <aside
        aria-label="Primary Sidebar Navigation"
        onMouseEnter={() => {
          if (sidebarCollapsed) setSidebarHovered(true);
        }}
        onMouseLeave={() => setSidebarHovered(false)}
        className={`sticky top-0 z-40 hidden h-screen shrink-0 flex-col justify-between border-r border-slate-200 bg-white py-5 transition-all duration-200 ease-out lg:flex ${
          isSidebarExpanded ? "w-[268px] px-4" : "w-[76px] px-2.5"
        }`}
      >
          <button
            type="button"
            onClick={() => {
              if (isSidebarExpanded) {
                setSidebarCollapsed(true);
                setSidebarHovered(false);
              } else {
                setSidebarCollapsed(false);
              }
            }}
            title={isSidebarExpanded ? "Collapse sidebar" : "Expand sidebar"}
            aria-label={
              isSidebarExpanded ? "Collapse sidebar" : "Expand sidebar"
            }
            className="absolute -right-3.5 top-7 z-40 flex h-7 w-7 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-600 shadow-sm transition hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600"
          >
            {isSidebarExpanded ? (
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            ) : (
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            )}
          </button>

          <div className="space-y-5">
            {/* Brand Header */}
            <div
              className={`flex items-center border-b border-slate-100 pb-4 ${
                isSidebarExpanded ? "gap-3" : "justify-center"
              }`}
            >
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-700 text-sm font-bold tracking-tight text-white shadow-xs">
                CT
              </div>
              {isSidebarExpanded && (
                <div className="min-w-0">
                  <div className="truncate whitespace-nowrap text-sm font-bold leading-tight text-slate-900">
                    {t.portalName}
                  </div>
                  <div className="truncate whitespace-nowrap text-[11px] font-medium text-slate-600">
                    {t.portalSubtitle}
                  </div>
                </div>
              )}
            </div>

            {/* Navigation */}
            <div className="space-y-1.5">
              {isSidebarExpanded && (
                <p className="whitespace-nowrap px-3 text-[10px] font-bold uppercase tracking-wider text-slate-500">
                  {t.commandModules}
                </p>
              )}
              <nav className="space-y-1">
                {navItems.map((item) => {
                  const Icon = item.icon;
                  const active = activeTab === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setActiveTab(item.id)}
                      aria-label={item.label}
                      className={`group relative flex h-10 w-full items-center justify-between rounded-xl px-3 text-left text-[13px] font-semibold transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 ${
                        !isSidebarExpanded ? "justify-center px-0" : ""
                      } ${
                        active
                          ? "bg-emerald-50 text-emerald-800 ring-1 ring-emerald-200 shadow-2xs"
                          : "text-slate-700 hover:bg-emerald-50/60 hover:text-emerald-900 hover:ring-1 hover:ring-emerald-200/70 hover:shadow-2xs"
                      }`}
                    >
                      <span className="flex min-w-0 items-center gap-3">
                        <Icon
                          aria-hidden="true"
                          className={`h-4 w-4 shrink-0 transition-all duration-150 ${
                            active
                              ? "text-emerald-700"
                              : "text-slate-500 group-hover:scale-105 group-hover:text-emerald-700"
                          }`}
                        />
                        {isSidebarExpanded && (
                          <span className="truncate whitespace-nowrap transition-transform duration-150 group-hover:translate-x-0.5">
                            {item.label}
                          </span>
                        )}
                      </span>

                      {isSidebarExpanded &&
                        item.badge !== undefined &&
                        item.badge > 0 && (
                          <span className="ml-2 shrink-0 rounded-full bg-blue-700 px-2 py-0.5 font-mono text-[10px] font-bold text-white tabular-nums transition-transform duration-150 group-hover:scale-105">
                            {item.badge}
                          </span>
                        )}

                      {!isSidebarExpanded &&
                        item.badge !== undefined &&
                        item.badge > 0 && (
                          <span
                            aria-label={`${item.badge} open`}
                            className="absolute right-2.5 top-2 h-2 w-2 rounded-full bg-blue-700 ring-2 ring-white"
                          />
                        )}
                    </button>
                  );
                })}

                {officer?.role === "ADMIN" && (
                  <Link
                    href="/dashboard/collectors"
                    title={!isSidebarExpanded ? "Tax Collectors" : undefined}
                    className={`group relative flex h-10 w-full items-center justify-between rounded-xl px-3 text-left text-[13px] font-semibold text-slate-700 transition-all duration-150 hover:bg-emerald-50/60 hover:text-emerald-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 ${
                      !isSidebarExpanded ? "justify-center px-0" : ""
                    }`}
                  >
                    <span className="flex min-w-0 items-center gap-3">
                      <UserCog
                        aria-hidden="true"
                        className="h-4 w-4 shrink-0 text-slate-500 transition-transform duration-150 group-hover:scale-110 group-hover:text-emerald-700"
                      />
                      {isSidebarExpanded && (
                        <span className="truncate whitespace-nowrap transition-transform duration-150 group-hover:translate-x-0.5">
                          Tax Collectors
                        </span>
                      )}
                    </span>
                  </Link>
                )}

                {canManageWardUsers && (
                  <Link
                    href="/dashboard/users"
                    title={!isSidebarExpanded ? "Ward Users" : undefined}
                    className={`group relative flex h-10 w-full items-center justify-between rounded-xl px-3 text-left text-[13px] font-semibold text-slate-700 transition-all duration-150 hover:bg-emerald-50/60 hover:text-emerald-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 ${
                      !isSidebarExpanded ? "justify-center px-0" : ""
                    }`}
                  >
                    <span className="flex min-w-0 items-center gap-3">
                      <Users
                        aria-hidden="true"
                        className="h-4 w-4 shrink-0 text-slate-500 transition-transform duration-150 group-hover:scale-110 group-hover:text-emerald-700"
                      />
                      {isSidebarExpanded && (
                        <span className="truncate whitespace-nowrap transition-transform duration-150 group-hover:translate-x-0.5">
                          Ward Users
                        </span>
                      )}
                    </span>
                  </Link>
                )}
              </nav>
            </div>
          </div>

          {/* Footer Officer Profile & Sign Out */}
          <div className="space-y-3 border-t border-slate-200 pt-4">
            {isSidebarExpanded ? (
              <Link
                href="/dashboard/profile"
                title="View Officer Profile"
                className="group flex items-center justify-between gap-2.5 rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs transition hover:border-emerald-300 hover:bg-emerald-50/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600"
              >
                <div className="flex min-w-0 flex-1 items-center gap-2.5">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-emerald-700 text-xs font-bold text-white">
                    {officer?.name?.charAt(0) || "O"}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="truncate font-semibold text-slate-900 group-hover:text-emerald-900">
                      {officer?.name}
                    </div>
                    <div className="truncate font-mono text-[10px] text-slate-600">
                      {officer?.employeeId} • {officer?.role}
                    </div>
                    <div className="mt-0.5 break-words text-[10px] font-semibold leading-snug text-emerald-800">
                      {t.ward}: {officer?.wardAssigned || "ALL"}
                    </div>
                  </div>
                </div>
                <ChevronRight
                  className="h-4 w-4 shrink-0 text-slate-400 transition group-hover:translate-x-0.5 group-hover:text-emerald-700"
                  aria-hidden="true"
                />
              </Link>
            ) : (
              <Link
                href="/dashboard/profile"
                title={`${officer?.name} (${officer?.role}) — View Profile`}
                aria-label="View Officer Profile"
                className="mx-auto flex h-9 w-9 items-center justify-center rounded-full bg-emerald-700 text-xs font-bold text-white ring-2 ring-transparent transition hover:ring-emerald-300 focus-visible:outline-none focus-visible:ring-emerald-600"
              >
                {officer?.name?.charAt(0) || "O"}
              </Link>
            )}

            <button
              type="button"
              onClick={handleLogout}
              disabled={loggingOut}
              title="Sign Out"
              className={`flex h-9 w-full items-center justify-center gap-2 rounded-xl border border-rose-200 bg-rose-50 text-xs font-semibold text-rose-800 transition hover:bg-rose-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-600 disabled:cursor-not-allowed disabled:opacity-50 ${
                !isSidebarExpanded ? "px-0" : "px-3"
              }`}
            >
              {loggingOut ? (
                <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin" aria-hidden="true" />
              ) : (
                <LogOut className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              )}
              {isSidebarExpanded && (
                <span className="whitespace-nowrap">
                  {loggingOut ? "Signing out..." : t.signOut}
                </span>
              )}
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
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-700 text-sm font-bold text-white shadow-xs">
                      CT
                    </div>
                    <div>
                      <div className="text-sm font-bold leading-tight text-slate-900">
                        {t.portalName}
                      </div>
                      <div className="text-[11px] font-medium text-slate-600">
                        {t.portalSubtitle}
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setMobileMenuOpen(false)}
                    aria-label="Close navigation menu"
                    className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-800"
                  >
                    <X className="h-5 w-5" aria-hidden="true" />
                  </button>
                </div>

                <div className="space-y-1.5">
                  <p className="px-3 text-[10px] font-bold uppercase tracking-wider text-slate-500">
                    {t.commandModules}
                  </p>
                  <nav className="space-y-1">
                    {navItems.map((item) => {
                      const Icon = item.icon;
                      const active = activeTab === item.id;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => {
                            setActiveTab(item.id);
                            setMobileMenuOpen(false);
                          }}
                          className={`flex h-10 w-full items-center justify-between rounded-xl px-3 text-left text-[13px] font-semibold transition ${active
                            ? "bg-emerald-50 text-emerald-800 ring-1 ring-emerald-200 shadow-2xs"
                            : "text-slate-700 hover:bg-slate-100/80 hover:text-slate-900"
                            }`}
                        >
                          <span className="flex items-center gap-3">
                            <Icon
                              aria-hidden="true"
                              className={`h-4 w-4 shrink-0 ${active ? "text-emerald-700" : "text-slate-500"
                                }`}
                            />
                            <span>{item.label}</span>
                          </span>
                          {item.badge !== undefined && item.badge > 0 && (
                            <span className="rounded-full bg-blue-700 px-2 py-0.5 font-mono text-[10px] font-bold text-white">
                              {item.badge}
                            </span>
                          )}
                        </button>
                      );
                    })}

                    {officer?.role === "ADMIN" && (
                      <Link
                        href="/dashboard/collectors"
                        onClick={() => setMobileMenuOpen(false)}
                        className="flex h-10 w-full items-center justify-between rounded-xl px-3 text-left text-[13px] font-semibold text-slate-700 transition hover:bg-emerald-50/60 hover:text-emerald-900"
                      >
                        <span className="flex items-center gap-3">
                          <UserCog
                            aria-hidden="true"
                            className="h-4 w-4 shrink-0 text-slate-500"
                          />
                          <span>Tax Collectors</span>
                        </span>
                      </Link>
                    )}

                    {canManageWardUsers && (
                      <Link
                        href="/dashboard/users"
                        onClick={() => setMobileMenuOpen(false)}
                        className="flex h-10 w-full items-center justify-between rounded-xl px-3 text-left text-[13px] font-semibold text-slate-700 transition hover:bg-emerald-50/60 hover:text-emerald-900"
                      >
                        <span className="flex items-center gap-3">
                          <Users
                            aria-hidden="true"
                            className="h-4 w-4 shrink-0 text-slate-500"
                          />
                          <span>Ward Users</span>
                        </span>
                      </Link>
                    )}
                  </nav>
                </div>
              </div>

              <div className="space-y-3 border-t border-slate-200 pt-4">
                <Link
                  href="/dashboard/profile"
                  onClick={() => setMobileMenuOpen(false)}
                  className="group flex items-center justify-between gap-2.5 rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs transition hover:border-emerald-300 hover:bg-emerald-50/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600"
                >
                  <div className="flex min-w-0 flex-1 items-center gap-2.5">
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-emerald-700 text-xs font-bold text-white">
                      {officer?.name?.charAt(0) || "O"}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="truncate font-semibold text-slate-900 group-hover:text-emerald-900">
                        {officer?.name}
                      </div>
                      <div className="truncate font-mono text-[10px] text-slate-600">
                        {officer?.employeeId} • {officer?.role}
                      </div>
                      <div className="mt-0.5 break-words text-[10px] font-semibold leading-snug text-emerald-800">
                        {t.ward}: {officer?.wardAssigned || "ALL"}
                      </div>
                    </div>
                  </div>
                  <ChevronRight
                    className="h-4 w-4 shrink-0 text-slate-400 transition group-hover:text-emerald-700"
                    aria-hidden="true"
                  />
                </Link>

                <button
                  type="button"
                  onClick={handleLogout}
                  disabled={loggingOut}
                  className="flex h-9 w-full items-center justify-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 text-xs font-semibold text-rose-800 transition hover:bg-rose-100 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {loggingOut ? (
                    <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin" aria-hidden="true" />
                  ) : (
                    <LogOut className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  )}
                  <span>{loggingOut ? "Signing out..." : t.signOut}</span>
                </button>
              </div>
            </motion.aside>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col scroll-smooth">
        {/* Sticky Top Bar */}
        <header
          className={`sticky top-0 z-30 border-b border-slate-200 bg-white/95 py-3 backdrop-blur-md transition-[padding] duration-200 ${
            isSidebarExpanded
              ? "px-4 sm:px-6 lg:px-8"
              : "px-4 sm:px-3.5 lg:px-4"
          }`}
        >
          <div className="flex flex-col gap-2.5 md:flex-row md:items-center md:justify-between md:gap-4">
            {/* Top Row: Menu + Title + Mobile Quick Utility Icons */}
            <div className="flex items-center justify-between gap-2.5 md:min-w-0">
              <div className="flex min-w-0 items-center gap-2.5 md:gap-3">
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(true)}
                  aria-label="Open navigation sidebar"
                  className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-slate-700 transition hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 lg:hidden"
                >
                  <Menu className="h-4 w-4" aria-hidden="true" />
                </button>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h1 className="text-[15px] font-bold leading-snug tracking-tight text-slate-900 sm:text-lg">
                      {t.headerTitle}
                    </h1>
                    {officer &&
                      officer.role !== "ADMIN" &&
                      officer.wardAssigned &&
                      officer.wardAssigned !== "ALL" && (
                        <span
                          title={`${t.ward}: ${officer.wardAssigned}`}
                          className="inline-flex max-w-[220px] items-center gap-1 rounded-full border border-blue-200 bg-blue-50 px-2.5 py-0.5 font-mono text-[10px] font-bold text-blue-800 sm:max-w-xs lg:max-w-sm"
                        >
                          <MapPin className="h-3 w-3 shrink-0" aria-hidden="true" />
                          <span className="truncate">
                            {t.ward}: {officer.wardAssigned}
                          </span>
                        </span>
                      )}
                  </div>
                </div>
              </div>

              {/* Mobile-only Top-Right Utility Actions (Refresh + Logout) */}
              <div className="flex shrink-0 items-center gap-1.5 md:hidden">
                <button
                  type="button"
                  onClick={handleRefresh}
                  disabled={manualRefreshing}
                  aria-label="Refresh ledger data"
                  className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 shadow-2xs transition hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 disabled:opacity-60"
                >
                  <RefreshCw
                    aria-hidden="true"
                    className={`h-4 w-4 text-emerald-700 ${isRefreshing ? "animate-spin" : ""
                      }`}
                  />
                </button>
                <button
                  type="button"
                  onClick={handleLogout}
                  disabled={loggingOut}
                  aria-label={t.logout}
                  title={t.logout}
                  className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-rose-200 bg-rose-50 text-rose-700 transition hover:bg-rose-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {loggingOut ? (
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  ) : (
                    <LogOut className="h-4 w-4" aria-hidden="true" />
                  )}
                </button>
              </div>
            </div>

            {/* Language Selector Dropdown (Positioned between Heading and Simulator Button) */}
            <div
              ref={langMenuRef}
              className="relative md:ml-auto md:shrink-0"
            >
              {(() => {
                const activeLangObj =
                  DASHBOARD_LANGUAGES.find((l) => l.code === dashboardLang) ??
                  DASHBOARD_LANGUAGES[0];
                return (
                  <>
                    <button
                      type="button"
                      aria-label="Select dashboard language"
                      aria-expanded={langMenuOpen}
                      aria-haspopup="listbox"
                      onClick={() => setLangMenuOpen((o) => !o)}
                      className="inline-flex h-9 w-full items-center justify-between gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 text-xs font-semibold text-slate-700 shadow-2xs transition hover:bg-slate-100 focus-visible:border-emerald-700 focus-visible:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600/20 md:w-auto"
                    >
                      <span className="flex items-center gap-1.5">
                        <Globe
                          className="h-3.5 w-3.5 shrink-0 text-emerald-700"
                          aria-hidden="true"
                        />
                        <span>{activeLangObj.label}</span>
                      </span>
                      <ChevronDown
                        className={`h-3.5 w-3.5 shrink-0 text-slate-500 transition-transform duration-150 ${
                          langMenuOpen ? "rotate-180" : ""
                        }`}
                        aria-hidden="true"
                      />
                    </button>

                    {langMenuOpen && (
                      <div
                        role="listbox"
                        aria-label="Dashboard language options"
                        className="liquid-glass absolute left-0 right-0 top-full z-50 mt-1.5 overflow-hidden rounded-xl border border-slate-200 bg-white/95 p-1.5 shadow-xl md:left-auto md:w-44"
                      >
                        {DASHBOARD_LANGUAGES.map((item) => {
                          const selected = item.code === dashboardLang;
                          return (
                            <button
                              key={item.code}
                              type="button"
                              role="option"
                              aria-selected={selected}
                              onClick={() => {
                                setDashboardLang(item.code);
                                setLangMenuOpen(false);
                              }}
                              className={`flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left text-xs font-medium transition ${
                                selected
                                  ? "bg-emerald-50 font-semibold text-emerald-800"
                                  : "text-slate-700 hover:bg-slate-100/80"
                              }`}
                            >
                              <span>{item.label}</span>
                              {selected && (
                                <Check
                                  className="h-3.5 w-3.5 shrink-0 text-emerald-700"
                                  aria-hidden="true"
                                />
                              )}
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </>
                );
              })()}
            </div>

            {/* Mobile-only Balanced 2-Column Primary Action Bar */}
            <div className="grid grid-cols-2 gap-2 md:hidden">
              <button
                type="button"
                onClick={() => setBotOpen((v) => !v)}
                className={`inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-lg border px-2.5 text-xs font-bold shadow-2xs transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 ${botOpen
                  ? "border-emerald-700 bg-emerald-50 text-emerald-800"
                  : "border-emerald-200 bg-emerald-50/80 text-emerald-800 hover:bg-emerald-100"
                  }`}
              >
                <MessageCircle
                  className="h-3.5 w-3.5 shrink-0"
                  aria-hidden="true"
                />
                <span className="truncate">
                  {botOpen ? t.closeSimulator : t.whatsappSimShort}
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setBotOpen(false);
                  setFormError("");
                  setShowAddModal(true);
                }}
                className="inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-lg bg-emerald-700 px-2.5 text-xs font-bold text-white shadow-2xs transition hover:bg-emerald-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600"
              >
                <Plus className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>{t.addTax}</span>
              </button>
            </div>

            {/* Tablet & Desktop Action Bar */}
            <div className="hidden shrink-0 items-center gap-2 md:flex">
              <button
                type="button"
                onClick={() => setBotOpen((v) => !v)}
                className={`inline-flex h-9 items-center gap-1.5 rounded-lg border px-3 text-xs font-bold shadow-2xs transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 ${botOpen
                  ? "border-emerald-700 bg-emerald-50 text-emerald-800"
                  : "border-emerald-200 bg-emerald-50/80 text-emerald-800 hover:bg-emerald-100"
                  }`}
              >
                <MessageCircle
                  className="h-3.5 w-3.5 shrink-0"
                  aria-hidden="true"
                />
                <span>{botOpen ? t.closeSimulator : t.whatsappSim}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setBotOpen(false);
                  setFormError("");
                  setShowAddModal(true);
                }}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-emerald-700 px-3 text-xs font-bold text-white shadow-2xs transition hover:bg-emerald-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600"
              >
                <Plus className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>{t.addTax}</span>
              </button>

              <button
                type="button"
                onClick={handleRefresh}
                disabled={manualRefreshing}
                aria-label="Refresh ledger data"
                className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 shadow-2xs transition hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 disabled:opacity-60"
              >
                <RefreshCw
                  aria-hidden="true"
                  className={`h-3.5 w-3.5 shrink-0 text-emerald-700 ${isRefreshing ? "animate-spin" : ""
                    }`}
                />
                <span>{manualRefreshing ? t.refreshing : t.refresh}</span>
              </button>

              <button
                type="button"
                onClick={handleLogout}
                disabled={loggingOut}
                title={t.logout}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-2.5 text-xs font-semibold text-rose-800 hover:bg-rose-100 disabled:cursor-not-allowed disabled:opacity-50 lg:hidden"
              >
                {loggingOut ? (
                  <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin" aria-hidden="true" />
                ) : (
                  <LogOut className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                )}
                <span>{loggingOut ? "..." : t.logout}</span>
              </button>
            </div>
          </div>
        </header>

        <main
          className={`w-full space-y-6 py-4 pb-24 transition-[padding,max-width] duration-200 sm:py-6 lg:py-8 ${
            isSidebarExpanded
              ? "mx-auto max-w-7xl px-4 sm:px-6 lg:px-8"
              : "px-4 sm:px-3.5 lg:px-4"
          }`}
        >
          {reminderNotice && (
            <div
              role="status"
              className={`fixed bottom-5 left-1/2 z-50 flex w-[calc(100vw-2rem)] max-w-lg -translate-x-1/2 flex-wrap items-center justify-between gap-3 rounded-2xl border px-4 py-3 text-xs shadow-xl backdrop-blur-md ${
                reminderNotice.isError
                  ? "border-rose-200 bg-rose-50/95 text-rose-800"
                  : "border-emerald-300 bg-emerald-50/95 text-emerald-950"
              }`}
            >
              <div className="flex min-w-0 items-center gap-2 font-semibold">
                <BellRing className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{reminderNotice.message}</span>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                {reminderNotice.phone && !reminderNotice.isError && (
                  <button
                    type="button"
                    onClick={() => {
                      if (reminderNotice.phone) {
                        setBotPhone(reminderNotice.phone);
                      }
                      setBotOpen(true);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-700 px-3 py-1.5 text-[11px] font-bold text-white transition hover:bg-emerald-800"
                  >
                    <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
                    <span className="text-[11px] font-bold">
                      {t.viewInWhatsapp}
                    </span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setReminderNotice(null)}
                  aria-label="Dismiss notification"
                  className="rounded-lg p-1 text-slate-500 transition hover:bg-white/70 hover:text-slate-800"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </div>
          )}
          {/* 4 KPI Cards (Data Analytics tab only) */}
          {activeTab === "analytics" && (
            <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
              <button
                type="button"
                onClick={() => {
                  const hasOverdue =
                    (analyticsQuery.data?.overview?.totalOverdue ?? 0) > 0;
                  setCategoryFilter("ALL");
                  setStatusFilter(hasOverdue ? "OVERDUE" : "PENDING");
                  setSearchQuery("");
                  setTaxPage(1);
                  setActiveTab("taxes");
                }}
                className="rounded-2xl border border-slate-200 bg-white p-3.5 text-left shadow-xs transition hover:border-amber-300 hover:bg-amber-50/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 sm:p-5"
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="text-[11px] font-semibold text-slate-600 sm:text-xs">
                    {t.kpi.pendingOverdue}
                  </p>
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-amber-50 text-amber-700 sm:h-8 sm:w-8">
                    <AlertTriangle
                      className="h-3.5 w-3.5 sm:h-4 sm:w-4"
                      aria-hidden="true"
                    />
                  </span>
                </div>
                <p className="mt-2 font-mono text-lg font-bold text-amber-700 tabular-nums sm:text-2xl">
                  ₹{summary.totalDue.toLocaleString("en-IN")}
                </p>
                <p className="mt-1 text-[11px] text-slate-600 sm:text-xs">
                  {summary.pendingCount}{" "}
                  {summary.pendingCount === 1
                    ? t.kpi.unpaidBillSingular
                    : t.kpi.unpaidBillPlural}
                </p>
              </button>

              <button
                type="button"
                onClick={() => {
                  setInvPage(1);
                  setActiveTab("invoices");
                }}
                className="rounded-2xl border border-slate-200 bg-white p-3.5 text-left shadow-xs transition hover:border-emerald-300 hover:bg-emerald-50/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 sm:p-5"
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="text-[11px] font-semibold text-slate-600 sm:text-xs">
                    {t.kpi.revenueCollected}
                  </p>
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700 sm:h-8 sm:w-8">
                    <CheckCircle2
                      className="h-3.5 w-3.5 sm:h-4 sm:w-4"
                      aria-hidden="true"
                    />
                  </span>
                </div>
                <p className="mt-2 font-mono text-lg font-bold text-emerald-700 tabular-nums sm:text-2xl">
                  ₹{summary.totalPaid.toLocaleString("en-IN")}
                </p>
                <p className="mt-1 text-[11px] text-slate-600 sm:text-xs">
                  {summary.paidCount}{" "}
                  {summary.paidCount === 1
                    ? t.kpi.settledInvoiceSingular
                    : t.kpi.settledInvoicePlural}
                </p>
              </button>

              <button
                type="button"
                onClick={() => setBotOpen(true)}
                className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-3.5 text-left shadow-xs transition hover:border-emerald-400 hover:bg-emerald-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 sm:p-5"
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="text-[11px] font-semibold text-emerald-900 sm:text-xs">
                    {t.kpi.whatsappPaid}
                  </p>
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-emerald-100 text-emerald-800 sm:h-8 sm:w-8">
                    <MessageCircle
                      className="h-3.5 w-3.5 sm:h-4 sm:w-4"
                      aria-hidden="true"
                    />
                  </span>
                </div>
                <p className="mt-2 font-mono text-lg font-bold text-slate-900 tabular-nums sm:text-2xl">
                  ₹{summary.whatsappCollected.toLocaleString("en-IN")}
                </p>
                <p className="mt-1 text-[11px] font-medium text-emerald-800 sm:text-xs">
                  {t.kpi.whatsappSync}
                </p>
              </button>

              <button
                type="button"
                onClick={() => {
                  setCategoryFilter("ALL");
                  setStatusFilter("ALL");
                  setSearchQuery("");
                  setTaxPage(1);
                  setActiveTab("taxes");
                }}
                className="rounded-2xl border border-slate-200 bg-white p-3.5 text-left shadow-xs transition hover:border-blue-300 hover:bg-blue-50/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 sm:p-5"
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="text-[11px] font-semibold text-slate-600 sm:text-xs">
                    {t.kpi.totalTaxBills}
                  </p>
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-blue-700 sm:h-8 sm:w-8">
                    <FileCheck2
                      className="h-3.5 w-3.5 sm:h-4 sm:w-4"
                      aria-hidden="true"
                    />
                  </span>
                </div>
                <p className="mt-2 font-mono text-lg font-bold text-slate-900 tabular-nums sm:text-2xl">
                  {summary.pendingCount + summary.paidCount}
                </p>
                <p className="mt-1 text-[11px] text-slate-600 sm:text-xs">
                  {summary.paidCount} {t.kpi.settledWord} • {summary.pendingCount}{" "}
                  {t.kpi.dueWord}
                </p>
              </button>
            </div>
          )}

          {/* TAB 0: DATA ANALYTICS & REVIEW */}
          {activeTab === "analytics" && (
            <AnalyticsOverviewTab
              analytics={analyticsQuery.data}
              taxes={rawTaxes}
              lang={dashboardLang}
              onOpenTaxes={() => {
                setCategoryFilter("ALL");
                setStatusFilter("ALL");
                setSearchQuery("");
                setTaxPage(1);
                setActiveTab("taxes");
              }}
              onDrillDownTaxes={(filters) => {
                setCategoryFilter(filters.category ?? "ALL");
                setStatusFilter(filters.status ?? "ALL");
                setSearchQuery(filters.search ?? "");
                setTaxPage(1);
                setActiveTab("taxes");
              }}
              onCollect={handleCollectTax}
              collectPending={collectMutation.isPending}
              onSendReminder={(taxRecordId) =>
                handleSendReminder({ mode: "single", taxRecordId })
              }
              onBroadcastOverdue={() =>
                handleSendReminder({ mode: "broadcast_overdue" })
              }
              reminderPendingId={reminderPendingId}
              broadcastPending={reminderPendingId === "BROADCAST"}
            />
          )}

          {/* TAB 1: TAX ASSESSMENTS */}
          {activeTab === "taxes" && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center gap-2.5 rounded-2xl border border-slate-200 bg-white p-3.5 shadow-xs sm:flex-nowrap">
                <div className="order-1 relative min-w-0 flex-1">
                  <Search
                    className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                    aria-hidden="true"
                  />
                  <input
                    type="text"
                    aria-label="Search tax assessments"
                    value={searchQuery}
                    onChange={(e) => {
                      setSearchQuery(e.target.value);
                      setTaxPage(1);
                      setPropPage(1);
                      setInvPage(1);
                    }}
                    placeholder={t.taxes.searchPlaceholder}
                    className="h-9 w-full rounded-lg border border-slate-200 bg-slate-50 pl-9 pr-3 text-xs text-slate-900 placeholder-slate-400 transition focus:border-emerald-700 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
                  />
                </div>

                <div
                  ref={taxFilterRef}
                  className="order-3 w-full min-w-0 sm:order-2 sm:w-auto sm:shrink-0"
                >
                  {(() => {
                    const categoryOptions = [
                      { value: "ALL", label: t.taxes.allCategories },
                      { value: "PROPERTY_TAX", label: t.taxes.propertyTax },
                      { value: "SHOP_RENT_TAX", label: t.taxes.shopRentTax },
                      { value: "WATER_TAX", label: t.taxes.waterTax },
                      { value: "TRADE_LICENSE", label: t.taxes.tradeLicense },
                    ];
                    const statusOptions = [
                      { value: "ALL", label: t.taxes.allStatuses },
                      { value: "PENDING", label: t.taxes.pending },
                      { value: "OVERDUE", label: t.taxes.overdue },
                      { value: "PAID", label: t.taxes.paid },
                    ];

                    const currentVal =
                      categoryFilter !== "ALL"
                        ? `CAT:${categoryFilter}`
                        : statusFilter !== "ALL"
                          ? `STAT:${statusFilter}`
                          : "ALL";
                    const mergedOptions = [
                      {
                        group: "ALL",
                        value: "ALL",
                        label: t.taxes.allCategoriesAndStatuses,
                      },
                      {
                        group: "By Category",
                        value: "CAT:PROPERTY_TAX",
                        label: t.taxes.propertyTax,
                      },
                      {
                        group: "By Category",
                        value: "CAT:SHOP_RENT_TAX",
                        label: t.taxes.shopRentTax,
                      },
                      {
                        group: "By Category",
                        value: "CAT:WATER_TAX",
                        label: t.taxes.waterTax,
                      },
                      {
                        group: "By Category",
                        value: "CAT:TRADE_LICENSE",
                        label: t.taxes.tradeLicense,
                      },
                      {
                        group: "By Status",
                        value: "STAT:PENDING",
                        label: t.taxes.pending,
                      },
                      {
                        group: "By Status",
                        value: "STAT:OVERDUE",
                        label: t.taxes.overdue,
                      },
                      {
                        group: "By Status",
                        value: "STAT:PAID",
                        label: t.taxes.paid,
                      },
                    ];
                    const activeMerged =
                      mergedOptions.find((o) => o.value === currentVal) ??
                      mergedOptions[0];
                    const activeCategory =
                      categoryOptions.find((o) => o.value === categoryFilter) ??
                      categoryOptions[0];
                    const activeStatus =
                      statusOptions.find((o) => o.value === statusFilter) ??
                      statusOptions[0];

                    const selectMerged = (val: string) => {
                      if (val.startsWith("CAT:")) {
                        setCategoryFilter(val.slice(4));
                        setStatusFilter("ALL");
                      } else if (val.startsWith("STAT:")) {
                        setCategoryFilter("ALL");
                        setStatusFilter(val.slice(5));
                      } else {
                        setCategoryFilter("ALL");
                        setStatusFilter("ALL");
                      }
                      setTaxPage(1);
                      setOpenTaxMenu(null);
                    };

                    return (
                      <>
                        {/* Mobile (< sm): Merged Category & Status Dropdown */}
                        <div className="relative sm:hidden">
                          <button
                            type="button"
                            aria-label="Filter by category or status"
                            aria-expanded={openTaxMenu === "merged"}
                            aria-haspopup="listbox"
                            onClick={() =>
                              setOpenTaxMenu((m) =>
                                m === "merged" ? null : "merged"
                              )
                            }
                            className="flex h-9 w-full items-center justify-between gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 text-xs font-semibold text-slate-700 transition hover:bg-slate-100/80 focus-visible:border-emerald-700 focus-visible:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600/20"
                          >
                            <span className="flex min-w-0 items-center gap-2">
                              <Filter
                                className="h-3.5 w-3.5 shrink-0 text-slate-400"
                                aria-hidden="true"
                              />
                              <span className="truncate">
                                {activeMerged.label}
                              </span>
                            </span>
                            <ChevronDown
                              className={`h-3.5 w-3.5 shrink-0 text-slate-500 transition-transform duration-150 ${
                                openTaxMenu === "merged" ? "rotate-180" : ""
                              }`}
                              aria-hidden="true"
                            />
                          </button>

                          {openTaxMenu === "merged" && (
                            <div
                              role="listbox"
                              aria-label="Category and Status filters"
                              className="liquid-glass absolute left-0 right-0 top-full z-40 mt-1.5 max-h-72 overflow-y-auto rounded-xl border border-slate-200 bg-white/95 p-1.5 shadow-xl"
                            >
                              {["ALL", "By Category", "By Status"].map(
                                (groupName) => {
                                  const groupItems = mergedOptions.filter(
                                    (o) => o.group === groupName
                                  );
                                  return (
                                    <div
                                      key={groupName}
                                      className={
                                        groupName !== "ALL"
                                          ? "mt-1 border-t border-slate-100 pt-1"
                                          : ""
                                      }
                                    >
                                      {groupName !== "ALL" && (
                                        <div className="px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                                          {groupName}
                                        </div>
                                      )}
                                      {groupItems.map((opt) => {
                                        const selected =
                                          opt.value === currentVal;
                                        return (
                                          <button
                                            key={opt.value}
                                            type="button"
                                            role="option"
                                            aria-selected={selected}
                                            onClick={() =>
                                              selectMerged(opt.value)
                                            }
                                            className={`flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left text-xs font-medium transition ${
                                              selected
                                                ? "bg-emerald-50 font-semibold text-emerald-800"
                                                : "text-slate-700 hover:bg-slate-100/80"
                                            }`}
                                          >
                                            <span className="truncate">
                                              {opt.label}
                                            </span>
                                            {selected && (
                                              <Check
                                                className="h-3.5 w-3.5 shrink-0 text-emerald-700"
                                                aria-hidden="true"
                                              />
                                            )}
                                          </button>
                                        );
                                      })}
                                    </div>
                                  );
                                }
                              )}
                            </div>
                          )}
                        </div>

                        {/* Tablet & Laptop (sm+): Split Category & Status Dropdowns */}
                        <div className="hidden sm:flex sm:items-center sm:gap-2">
                          {/* Category Dropdown */}
                          <div className="relative">
                            <button
                              type="button"
                              aria-label="Filter by category"
                              aria-expanded={openTaxMenu === "category"}
                              aria-haspopup="listbox"
                              onClick={() =>
                                setOpenTaxMenu((m) =>
                                  m === "category" ? null : "category"
                                )
                              }
                              className="flex h-9 w-40 items-center justify-between gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 text-xs font-semibold text-slate-700 transition hover:bg-slate-100/80 focus-visible:border-emerald-700 focus-visible:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600/20 lg:w-44"
                            >
                              <span className="flex min-w-0 items-center gap-2">
                                <Filter
                                  className="h-3.5 w-3.5 shrink-0 text-slate-400"
                                  aria-hidden="true"
                                />
                                <span className="truncate">
                                  {activeCategory.label}
                                </span>
                              </span>
                              <ChevronDown
                                className={`h-3.5 w-3.5 shrink-0 text-slate-500 transition-transform duration-150 ${
                                  openTaxMenu === "category" ? "rotate-180" : ""
                                }`}
                                aria-hidden="true"
                              />
                            </button>

                            {openTaxMenu === "category" && (
                              <div
                                role="listbox"
                                aria-label="Tax Categories"
                                className="liquid-glass absolute right-0 top-full z-40 mt-1.5 w-48 overflow-y-auto rounded-xl border border-slate-200 bg-white/95 p-1.5 shadow-xl"
                              >
                                {categoryOptions.map((opt) => {
                                  const selected = opt.value === categoryFilter;
                                  return (
                                    <button
                                      key={opt.value}
                                      type="button"
                                      role="option"
                                      aria-selected={selected}
                                      onClick={() => {
                                        setCategoryFilter(opt.value);
                                        setTaxPage(1);
                                        setOpenTaxMenu(null);
                                      }}
                                      className={`flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left text-xs font-medium transition ${
                                        selected
                                          ? "bg-emerald-50 font-semibold text-emerald-800"
                                          : "text-slate-700 hover:bg-slate-100/80"
                                      }`}
                                    >
                                      <span className="truncate">
                                        {opt.label}
                                      </span>
                                      {selected && (
                                        <Check
                                          className="h-3.5 w-3.5 shrink-0 text-emerald-700"
                                          aria-hidden="true"
                                        />
                                      )}
                                    </button>
                                  );
                                })}
                              </div>
                            )}
                          </div>

                          {/* Status Dropdown */}
                          <div className="relative">
                            <button
                              type="button"
                              aria-label="Filter by status"
                              aria-expanded={openTaxMenu === "status"}
                              aria-haspopup="listbox"
                              onClick={() =>
                                setOpenTaxMenu((m) =>
                                  m === "status" ? null : "status"
                                )
                              }
                              className="flex h-9 w-32 items-center justify-between gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 text-xs font-semibold text-slate-700 transition hover:bg-slate-100/80 focus-visible:border-emerald-700 focus-visible:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600/20 lg:w-36"
                            >
                              <span className="truncate">
                                {activeStatus.label}
                              </span>
                              <ChevronDown
                                className={`h-3.5 w-3.5 shrink-0 text-slate-500 transition-transform duration-150 ${
                                  openTaxMenu === "status" ? "rotate-180" : ""
                                }`}
                                aria-hidden="true"
                              />
                            </button>

                            {openTaxMenu === "status" && (
                              <div
                                role="listbox"
                                aria-label="Tax Statuses"
                                className="liquid-glass absolute right-0 top-full z-40 mt-1.5 w-40 overflow-y-auto rounded-xl border border-slate-200 bg-white/95 p-1.5 shadow-xl"
                              >
                                {statusOptions.map((opt) => {
                                  const selected = opt.value === statusFilter;
                                  return (
                                    <button
                                      key={opt.value}
                                      type="button"
                                      role="option"
                                      aria-selected={selected}
                                      onClick={() => {
                                        setStatusFilter(opt.value);
                                        setTaxPage(1);
                                        setOpenTaxMenu(null);
                                      }}
                                      className={`flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left text-xs font-medium transition ${
                                        selected
                                          ? "bg-emerald-50 font-semibold text-emerald-800"
                                          : "text-slate-700 hover:bg-slate-100/80"
                                      }`}
                                    >
                                      <span className="truncate">
                                        {opt.label}
                                      </span>
                                      {selected && (
                                        <Check
                                          className="h-3.5 w-3.5 shrink-0 text-emerald-700"
                                          aria-hidden="true"
                                        />
                                      )}
                                    </button>
                                  );
                                })}
                              </div>
                            )}
                          </div>
                        </div>
                      </>
                    );
                  })()}
                </div>

                <div className="order-2 inline-flex h-9 shrink-0 items-center rounded-lg border border-slate-200 bg-slate-50 p-0.5 sm:order-3">
                  <button
                    type="button"
                    onClick={() => setViewMode("list")}
                    title="List View"
                    aria-label="List View"
                    className={`inline-flex h-7 w-8 items-center justify-center rounded-md transition ${viewMode === "list"
                      ? "bg-white text-slate-900 shadow-xs"
                      : "text-slate-500 hover:text-slate-900"
                      }`}
                  >
                    <List className="h-4 w-4" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewMode("grid")}
                    title="Grid View"
                    aria-label="Grid View"
                    className={`inline-flex h-7 w-8 items-center justify-center rounded-md transition ${viewMode === "grid"
                      ? "bg-white text-slate-900 shadow-xs"
                      : "text-slate-500 hover:text-slate-900"
                      }`}
                  >
                    <LayoutGrid className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </div>

              {taxesQuery.isLoading ? (
                <ResponsiveListTableSkeleton
                  rows={6}
                  cols={7}
                  viewMode={viewMode}
                />
              ) : viewMode === "list" ? (
                <>
                  {/* Mobile Readable Cards (< md) */}
                  <div className="space-y-3 md:hidden">
                    {sortedTaxes.map(({ srNo, item: tax }) => {
                      const isPaid = tax.status === "PAID";
                      const isOverdue = tax.status === "OVERDUE";
                      const urgency = getDueUrgency(tax.dueDate, tax.status);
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
                              className={`inline-flex shrink-0 items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${isPaid
                                ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                                : isOverdue
                                  ? "border-amber-200 bg-amber-50 text-amber-800"
                                  : "border-sky-200 bg-sky-50 text-sky-800"
                                }`}
                            >
                              {isPaid ? (
                                <CheckCircle2
                                  className="h-3 w-3"
                                  aria-hidden="true"
                                />
                              ) : isOverdue ? (
                                <AlertTriangle
                                  className="h-3 w-3"
                                  aria-hidden="true"
                                />
                              ) : (
                                <Clock className="h-3 w-3" aria-hidden="true" />
                              )}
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
                            <div className="mt-0.5 text-[11px] text-slate-600">
                              {tax.property.parcelOrShopNo} (
                              {tax.property.wardNo})
                            </div>
                          </div>
                          <div className="mt-2.5 grid grid-cols-2 gap-2 rounded-xl border border-slate-100 bg-slate-50/90 p-2.5 text-[11px]">
                            <div>
                              <span className="block text-[10px] font-medium text-slate-500">
                                {isPaid && tax.payment?.paidAt
                                  ? "Settled On"
                                  : "Payment Due"}
                              </span>
                              <span className="font-mono font-semibold text-slate-900">
                                {isPaid && tax.payment?.paidAt
                                  ? formatShortDate(tax.payment.paidAt)
                                  : formatShortDate(tax.dueDate)}
                              </span>
                              <span
                                className={`mt-1 inline-block rounded border px-1.5 py-0.5 text-[10px] font-bold ${urgency.badgeClass}`}
                              >
                                {urgency.label}
                              </span>
                            </div>
                            <div className="space-y-0.5 text-right">
                              <div className="text-[10px] text-slate-500">
                                Issued:{" "}
                                <span className="font-mono font-medium text-slate-700">
                                  {formatShortDate(tax.createdAt)}
                                </span>
                              </div>
                              <div className="text-[10px] text-slate-500">
                                Updated:{" "}
                                <span className="font-mono font-medium text-slate-700">
                                  {formatShortDate(tax.updatedAt)}
                                </span>
                              </div>
                            </div>
                          </div>
                          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
                            <div>
                              <div className="text-[11px] text-slate-500">
                                Total Payable
                              </div>
                              <div className="font-mono text-base font-bold text-slate-900 tabular-nums">
                                ₹{tax.totalAmount.toLocaleString("en-IN")}
                              </div>
                            </div>
                            {isPaid ? (
                              <button
                                type="button"
                                onClick={() => openInvoiceFromTax(tax)}
                                className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-800"
                              >
                                <ReceiptText
                                  className="h-3.5 w-3.5"
                                  aria-hidden="true"
                                />
                                Invoice / ACK
                              </button>
                            ) : (
                              <div className="flex items-center gap-2">
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleSendReminder({
                                      mode: "single",
                                      taxRecordId: tax.id,
                                    })
                                  }
                                  disabled={reminderMutation.isPending}
                                  className="inline-flex items-center gap-1 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-800 hover:bg-emerald-100 disabled:cursor-not-allowed disabled:opacity-50"
                                >
                                  {reminderPendingId === tax.id ? (
                                    <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                                  ) : (
                                    <BellRing
                                      className="h-3.5 w-3.5"
                                      aria-hidden="true"
                                    />
                                  )}
                                  {reminderPendingId === tax.id
                                    ? "Sending..."
                                    : "Remind"}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setEditingTax(tax)}
                                  className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                                >
                                  <Pencil
                                    className="h-3.5 w-3.5"
                                    aria-hidden="true"
                                  />
                                  Edit
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleCollectTax(tax.id)}
                                  disabled={collectMutation.isPending}
                                  className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50"
                                >
                                  {collectMutation.isPending && collectingId === tax.id ? (
                                    <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                                  ) : (
                                    <CreditCard
                                      className="h-3.5 w-3.5"
                                      aria-hidden="true"
                                    />
                                  )}
                                  {collectMutation.isPending && collectingId === tax.id
                                    ? "Collecting..."
                                    : "Collect"}
                                </button>
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Tablet & Desktop Table (md+) */}
                  <div className="hidden overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-xs md:block">
                    <table className="w-full min-w-[920px] text-left text-xs">
                      <thead className="border-b border-slate-200 bg-slate-50 text-slate-600">
                        <tr>
                          <th className="px-4 py-3">
                            <button
                              type="button"
                              onClick={() => handleSort("srNo")}
                              className="inline-flex items-center gap-1 font-semibold hover:text-slate-900"
                            >
                              Sr. No.
                              <ArrowUpDown
                                className="h-3 w-3"
                                aria-hidden="true"
                              />
                            </button>
                          </th>
                          <th className="px-4 py-3">
                            <button
                              type="button"
                              onClick={() => handleSort("title")}
                              className="inline-flex items-center gap-1 font-semibold hover:text-slate-900"
                            >
                              Assessment &amp; Unit
                              <ArrowUpDown
                                className="h-3 w-3"
                                aria-hidden="true"
                              />
                            </button>
                          </th>
                          <th className="px-4 py-3">
                            <button
                              type="button"
                              onClick={() => handleSort("citizenName")}
                              className="inline-flex items-center gap-1 font-semibold hover:text-slate-900"
                            >
                              Citizen &amp; Phone
                              <ArrowUpDown
                                className="h-3 w-3"
                                aria-hidden="true"
                              />
                            </button>
                          </th>
                          <th className="px-4 py-3">
                            <button
                              type="button"
                              onClick={() => handleSort("totalAmount")}
                              className="inline-flex items-center gap-1 font-semibold hover:text-slate-900"
                            >
                              Amount
                              <ArrowUpDown
                                className="h-3 w-3"
                                aria-hidden="true"
                              />
                            </button>
                          </th>
                          <th className="px-4 py-3">
                            <button
                              type="button"
                              onClick={() => handleSort("dueDate")}
                              className="inline-flex items-center gap-1 font-semibold hover:text-slate-900"
                            >
                              Due &amp; Dates
                              <ArrowUpDown
                                className="h-3 w-3"
                                aria-hidden="true"
                              />
                            </button>
                          </th>
                          <th className="px-4 py-3">
                            <button
                              type="button"
                              onClick={() => handleSort("status")}
                              className="inline-flex items-center gap-1 font-semibold hover:text-slate-900"
                            >
                              Status
                              <ArrowUpDown
                                className="h-3 w-3"
                                aria-hidden="true"
                              />
                            </button>
                          </th>
                          <th className="px-4 py-3 font-semibold">
                            Officer Actions
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {sortedTaxes.map(({ srNo, item: tax }) => {
                          const isPaid = tax.status === "PAID";
                          const isOverdue = tax.status === "OVERDUE";
                          const urgency = getDueUrgency(tax.dueDate, tax.status);
                          return (
                            <tr key={tax.id} className="hover:bg-slate-50/80">
                              <td className="px-4 py-3.5 font-mono font-semibold text-slate-700 tabular-nums">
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
                                    <div className="font-mono text-[11px] text-slate-600">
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
                              <td className="px-4 py-3.5 whitespace-nowrap">
                                <div className="font-mono font-bold text-slate-900 tabular-nums">
                                  ₹{tax.totalAmount.toLocaleString("en-IN")}
                                </div>
                                <div className="font-mono text-[10px] text-slate-500 tabular-nums">
                                  Base ₹{tax.baseAmount.toLocaleString("en-IN")}
                                  {tax.penaltyAmount > 0
                                    ? ` + Pen ₹${tax.penaltyAmount.toLocaleString(
                                      "en-IN"
                                    )}`
                                    : ""}
                                </div>
                              </td>
                              <td className="px-4 py-3.5 whitespace-nowrap">
                                <div className="flex items-center gap-1.5">
                                  <span className="font-mono font-semibold text-slate-900 tabular-nums">
                                    {isPaid && tax.payment?.paidAt
                                      ? `Paid ${formatShortDate(tax.payment.paidAt)}`
                                      : `Due ${formatShortDate(tax.dueDate)}`}
                                  </span>
                                  <span
                                    className={`rounded border px-1.5 py-0.5 text-[10px] font-bold ${urgency.badgeClass}`}
                                  >
                                    {urgency.label}
                                  </span>
                                </div>
                                <div className="mt-0.5 font-mono text-[10px] text-slate-500">
                                  Issued {formatShortDate(tax.createdAt)} •
                                  Updated {formatShortDate(tax.updatedAt)}
                                </div>
                              </td>
                              <td className="px-4 py-3.5 whitespace-nowrap">
                                <span
                                  className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 font-semibold ${isPaid
                                    ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                                    : isOverdue
                                      ? "border-amber-200 bg-amber-50 text-amber-800"
                                      : "border-sky-200 bg-sky-50 text-sky-800"
                                    }`}
                                >
                                  {isPaid ? (
                                    <CheckCircle2
                                      className="h-3 w-3"
                                      aria-hidden="true"
                                    />
                                  ) : isOverdue ? (
                                    <AlertTriangle
                                      className="h-3 w-3"
                                      aria-hidden="true"
                                    />
                                  ) : (
                                    <Clock
                                      className="h-3 w-3"
                                      aria-hidden="true"
                                    />
                                  )}
                                  {tax.status}
                                </span>
                              </td>
                              <td className="px-4 py-3.5 whitespace-nowrap">
                                {isPaid ? (
                                  <button
                                    type="button"
                                    onClick={() => openInvoiceFromTax(tax)}
                                    className="inline-flex items-center gap-1 whitespace-nowrap rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 font-semibold text-emerald-800 hover:bg-emerald-100"
                                  >
                                    <ReceiptText
                                      className="h-3.5 w-3.5"
                                      aria-hidden="true"
                                    />
                                    Invoice / ACK
                                  </button>
                                ) : (
                                  <div className="flex items-center gap-2">
                                    <button
                                      type="button"
                                      onClick={() =>
                                        handleSendReminder({
                                          mode: "single",
                                          taxRecordId: tax.id,
                                        })
                                      }
                                      disabled={reminderMutation.isPending}
                                      title="Push official reminder to citizen's WhatsApp chat"
                                      className="inline-flex items-center gap-1 whitespace-nowrap rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1.5 font-semibold text-emerald-800 hover:bg-emerald-100 disabled:cursor-not-allowed disabled:opacity-50"
                                    >
                                      {reminderPendingId === tax.id ? (
                                        <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                                      ) : (
                                        <BellRing
                                          className="h-3.5 w-3.5"
                                          aria-hidden="true"
                                        />
                                      )}
                                      {reminderPendingId === tax.id
                                        ? "Sending..."
                                        : "Remind"}
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => setEditingTax(tax)}
                                      className="inline-flex items-center gap-1 whitespace-nowrap rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 font-semibold text-slate-700 hover:bg-slate-100"
                                    >
                                      <Pencil
                                        className="h-3.5 w-3.5"
                                        aria-hidden="true"
                                      />
                                      Edit
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() =>
                                        handleCollectTax(tax.id)
                                      }
                                      disabled={collectMutation.isPending}
                                      className="inline-flex items-center gap-1 whitespace-nowrap rounded-lg bg-slate-900 px-3 py-1.5 font-semibold text-white hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-50"
                                    >
                                      {collectMutation.isPending && collectingId === tax.id ? (
                                        <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                                      ) : (
                                        <CreditCard
                                          className="h-3.5 w-3.5"
                                          aria-hidden="true"
                                        />
                                      )}
                                      {collectMutation.isPending && collectingId === tax.id
                                        ? "Collecting..."
                                        : "Collect"}
                                    </button>
                                  </div>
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
                  {sortedTaxes.map(({ srNo, item: tax }) => {
                    const isPaid = tax.status === "PAID";
                    const isOverdue = tax.status === "OVERDUE";
                    const urgency = getDueUrgency(tax.dueDate, tax.status);

                    return (
                      <div
                        key={tax.id}
                        className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs"
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex items-center gap-3">
                            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-slate-100">
                              {categoryIcon(tax.category)}
                            </div>
                            <div>
                              <span className="font-mono text-xs text-slate-600">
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
                            className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-semibold ${isPaid
                              ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                              : isOverdue
                                ? "border-amber-200 bg-amber-50 text-amber-800"
                                : "border-sky-200 bg-sky-50 text-sky-800"
                              }`}
                          >
                            {isPaid ? (
                              <CheckCircle2
                                className="h-3.5 w-3.5"
                                aria-hidden="true"
                              />
                            ) : isOverdue ? (
                              <AlertTriangle
                                className="h-3.5 w-3.5"
                                aria-hidden="true"
                              />
                            ) : (
                              <Clock
                                className="h-3.5 w-3.5"
                                aria-hidden="true"
                              />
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
                          <div className="mt-0.5 text-slate-600">
                            {tax.property.address} • {tax.property.usageType} (
                            {tax.property.areaSqFt} sq.ft)
                          </div>
                          <div className="mt-2.5 grid grid-cols-2 gap-2 border-t border-slate-200/80 pt-2.5 text-[11px] sm:grid-cols-3">
                            <div>
                              <span className="block text-[10px] text-slate-500">
                                {isPaid && tax.payment?.paidAt
                                  ? "Settled Date"
                                  : "Due Date"}
                              </span>
                              <span className="font-mono font-semibold text-slate-900">
                                {isPaid && tax.payment?.paidAt
                                  ? formatShortDate(tax.payment.paidAt)
                                  : formatShortDate(tax.dueDate)}
                              </span>
                              <span
                                className={`ml-1.5 inline-block rounded border px-1.5 py-0.5 text-[9px] font-bold ${urgency.badgeClass}`}
                              >
                                {urgency.label}
                              </span>
                            </div>
                            <div>
                              <span className="block text-[10px] text-slate-500">
                                Assessment Issued
                              </span>
                              <span className="font-mono font-medium text-slate-800">
                                {formatShortDate(tax.createdAt)}
                              </span>
                            </div>
                            <div>
                              <span className="block text-[10px] text-slate-500">
                                Last Updated
                              </span>
                              <span className="font-mono font-medium text-slate-800">
                                {formatShortDate(tax.updatedAt)}
                              </span>
                            </div>
                          </div>
                        </div>

                        <div className="mt-4 flex flex-wrap items-end justify-between gap-4 border-t border-slate-100 pt-4">
                          <div>
                            <p className="font-mono text-xs text-slate-600 tabular-nums">
                              Base ₹{tax.baseAmount.toLocaleString("en-IN")} +
                              Penalty ₹
                              {tax.penaltyAmount.toLocaleString("en-IN")}
                            </p>
                            <p className="font-mono text-xl font-bold text-slate-900 tabular-nums">
                              ₹{tax.totalAmount.toLocaleString("en-IN")}
                            </p>
                          </div>

                          {isPaid ? (
                            <div className="flex flex-col items-end gap-1.5">
                              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-800">
                                {tax.payment?.channel === "WHATSAPP" ? (
                                  <MessageCircle
                                    className="h-3.5 w-3.5"
                                    aria-hidden="true"
                                  />
                                ) : (
                                  <Landmark
                                    className="h-3.5 w-3.5"
                                    aria-hidden="true"
                                  />
                                )}
                                Paid via {tax.payment?.channel}
                              </span>
                              <button
                                type="button"
                                onClick={() => openInvoiceFromTax(tax)}
                                className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs font-semibold text-emerald-800 hover:bg-emerald-100"
                              >
                                <ReceiptText
                                  className="h-4 w-4"
                                  aria-hidden="true"
                                />
                                View Invoice, Receipt &amp; ACK
                              </button>
                            </div>
                          ) : (
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() =>
                                  handleSendReminder({
                                    mode: "single",
                                    taxRecordId: tax.id,
                                  })
                                }
                                disabled={reminderMutation.isPending}
                                className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-800 hover:bg-emerald-100 disabled:cursor-not-allowed disabled:opacity-50"
                              >
                                {reminderPendingId === tax.id ? (
                                  <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                                ) : (
                                  <BellRing
                                    className="h-3.5 w-3.5"
                                    aria-hidden="true"
                                  />
                                )}
                                {reminderPendingId === tax.id
                                  ? "Sending..."
                                  : "Send Reminder"}
                              </button>
                              <button
                                type="button"
                                onClick={() => setEditingTax(tax)}
                                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                              >
                                <Pencil
                                  className="h-3.5 w-3.5"
                                  aria-hidden="true"
                                />
                                Edit / Status
                              </button>
                              <button
                                type="button"
                                onClick={() => handleCollectTax(tax.id)}
                                disabled={collectMutation.isPending}
                                className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-bold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-50"
                              >
                                {collectMutation.isPending && collectingId === tax.id ? (
                                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                                ) : (
                                  <CreditCard
                                    className="h-4 w-4"
                                    aria-hidden="true"
                                  />
                                )}
                                {collectMutation.isPending && collectingId === tax.id
                                  ? "Recording..."
                                  : "Collect at Counter"}
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {taxesQuery.data?.pagination && (
                <Pagination
                  {...taxesQuery.data.pagination}
                  onPageChange={setTaxPage}
                  loading={taxesQuery.isFetching}
                />
              )}
            </div>
          )}

          {/* TAB 2: PROPERTY & SHOP REGISTRY */}
          {activeTab === "properties" && (
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-2.5 rounded-2xl border border-slate-200 bg-white p-3.5 shadow-xs sm:gap-3">
                <div className="relative min-w-0 flex-1">
                  <Search
                    className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                    aria-hidden="true"
                  />
                  <input
                    type="text"
                    aria-label="Search properties and shops"
                    value={searchQuery}
                    onChange={(e) => {
                      setSearchQuery(e.target.value);
                      setTaxPage(1);
                      setPropPage(1);
                      setInvPage(1);
                    }}
                    placeholder={t.properties.searchPlaceholder}
                    className="h-9 w-full rounded-lg border border-slate-200 bg-slate-50 pl-9 pr-3 text-xs text-slate-900 placeholder-slate-400 transition focus:border-emerald-700 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
                  />
                </div>

                <div className="flex shrink-0 items-center gap-3">
                  <span className="hidden text-xs font-semibold text-slate-600 sm:inline">
                    {t.properties.registryTitle}
                  </span>
                  <div className="inline-flex h-9 items-center rounded-lg border border-slate-200 bg-slate-50 p-0.5">
                    <button
                      type="button"
                      onClick={() => setViewMode("list")}
                      title="List View"
                      aria-label="List View"
                      className={`inline-flex h-7 w-8 items-center justify-center rounded-md transition ${viewMode === "list"
                        ? "bg-white text-slate-900 shadow-xs"
                        : "text-slate-500 hover:text-slate-900"
                        }`}
                    >
                      <List className="h-4 w-4" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setViewMode("grid")}
                      title="Grid View"
                      aria-label="Grid View"
                      className={`inline-flex h-7 w-8 items-center justify-center rounded-md transition ${viewMode === "grid"
                        ? "bg-white text-slate-900 shadow-xs"
                        : "text-slate-500 hover:text-slate-900"
                        }`}
                    >
                      <LayoutGrid className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              </div>

              {propertiesQuery.isLoading ? (
                <ResponsiveListTableSkeleton
                  rows={6}
                  cols={5}
                  viewMode={viewMode}
                />
              ) : viewMode === "list" ? (
                <>
                  <div className="space-y-3 md:hidden">
                    {sortedProps.map(({ srNo, item: prop }) => (
                      <div
                        key={prop.id}
                        className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono text-xs font-bold text-blue-700">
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
                        <p className="mt-0.5 text-xs text-slate-600">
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
                              <ArrowUpDown
                                className="h-3 w-3"
                                aria-hidden="true"
                              />
                            </button>
                          </th>
                          <th className="px-4 py-3">
                            <button
                              type="button"
                              onClick={() => handleSort("parcelOrShopNo")}
                              className="inline-flex items-center gap-1 font-semibold hover:text-slate-900"
                            >
                              Parcel / Shop No.
                              <ArrowUpDown
                                className="h-3 w-3"
                                aria-hidden="true"
                              />
                            </button>
                          </th>
                          <th className="px-4 py-3">
                            <button
                              type="button"
                              onClick={() => handleSort("usageType")}
                              className="inline-flex items-center gap-1 font-semibold hover:text-slate-900"
                            >
                              Usage &amp; Area
                              <ArrowUpDown
                                className="h-3 w-3"
                                aria-hidden="true"
                              />
                            </button>
                          </th>
                          <th className="px-4 py-3">
                            <button
                              type="button"
                              onClick={() => handleSort("citizenName")}
                              className="inline-flex items-center gap-1 font-semibold hover:text-slate-900"
                            >
                              Owner &amp; WhatsApp
                              <ArrowUpDown
                                className="h-3 w-3"
                                aria-hidden="true"
                              />
                            </button>
                          </th>
                          <th className="px-4 py-3">
                            <button
                              type="button"
                              onClick={() => handleSort("assessments")}
                              className="inline-flex items-center gap-1 font-semibold hover:text-slate-900"
                            >
                              Assessments
                              <ArrowUpDown
                                className="h-3 w-3"
                                aria-hidden="true"
                              />
                            </button>
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {sortedProps.map(({ srNo, item: prop }) => (
                          <tr key={prop.id} className="hover:bg-slate-50/80">
                            <td className="px-4 py-3.5 font-mono font-semibold text-slate-700 tabular-nums">
                              #{srNo}
                            </td>
                            <td className="px-4 py-3.5">
                              <div className="font-mono font-bold text-blue-700">
                                {prop.parcelOrShopNo}
                              </div>
                              <div className="text-[11px] text-slate-600">
                                {prop.wardNo} • {prop.zone}
                              </div>
                            </td>
                            <td className="px-4 py-3.5">
                              <div className="font-semibold text-slate-900">
                                {prop.usageType.replace("_", " ")} (
                                {prop.areaSqFt} sq.ft)
                              </div>
                              <div className="text-[11px] text-slate-600">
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
                                <div
                                  key={tr.id}
                                  className="font-mono text-[11px] tabular-nums"
                                >
                                  {tr.assessmentId}: ₹
                                  {tr.totalAmount.toLocaleString("en-IN")} (
                                  <span
                                    className={
                                      tr.status === "PAID"
                                        ? "font-bold text-emerald-700"
                                        : "font-bold text-amber-700"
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
                        <span className="font-mono text-xs font-bold text-blue-700">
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
                      <p className="mt-1 flex items-center gap-1 text-xs text-slate-600">
                        <MapPin
                          className="h-3.5 w-3.5 text-emerald-700"
                          aria-hidden="true"
                        />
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
                            <span className="font-mono text-slate-600">
                              {tr.assessmentId}
                            </span>
                            <span
                              className={`font-mono font-semibold tabular-nums ${tr.status === "PAID"
                                ? "text-emerald-700"
                                : tr.status === "OVERDUE"
                                  ? "text-amber-700"
                                  : "text-sky-700"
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
                  loading={propertiesQuery.isFetching}
                />
              )}
            </div>
          )}

          {/* TAB 4: RECEIPTS, INVOICES & ACKNOWLEDGEMENTS */}
          {activeTab === "invoices" && (
            <div className="space-y-4">
              <div className="flex flex-col gap-2.5 rounded-2xl border border-slate-200 bg-white p-3.5 shadow-xs sm:flex-row sm:items-center sm:justify-between sm:gap-3">
                <div className="relative min-w-0 w-full sm:flex-1">
                  <Search
                    className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                    aria-hidden="true"
                  />
                  <input
                    type="text"
                    aria-label="Search invoices and receipts"
                    value={searchQuery}
                    onChange={(e) => {
                      setSearchQuery(e.target.value);
                      setTaxPage(1);
                      setPropPage(1);
                      setInvPage(1);
                    }}
                    placeholder={t.invoices.searchPlaceholder}
                    className="h-9 w-full rounded-lg border border-slate-200 bg-slate-50 pl-9 pr-3 text-xs text-slate-900 placeholder-slate-400 transition focus:border-emerald-700 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
                  />
                </div>
                <span className="shrink-0 text-xs font-semibold text-slate-600">
                  {t.invoices.headerTitle}
                </span>
              </div>

              {invoicesQuery.isLoading ? (
                <ResponsiveListTableSkeleton rows={6} cols={6} viewMode="list" />
              ) : (
                <>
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
                      <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[10px] font-semibold text-emerald-800">
                        {inv.payment.channel}
                      </span>
                    </div>

                    <div className="mt-2 text-sm font-bold text-slate-900">
                      {inv.payment.taxRecord.title}
                    </div>
                    <div className="mt-0.5 font-mono text-[11px] text-slate-600">
                      {inv.payment.taxRecord.property.parcelOrShopNo} •{" "}
                      {inv.payment.taxRecord.assessmentId}
                    </div>

                    <div className="mt-2.5 grid grid-cols-2 gap-2 rounded-xl bg-slate-50 p-2.5 font-mono text-[11px]">
                      <div>
                        <span className="block font-sans text-[10px] text-slate-500">
                          Receipt No
                        </span>
                        <span className="font-semibold text-amber-800">
                          {inv.receiptNumber}
                        </span>
                      </div>
                      <div>
                        <span className="block font-sans text-[10px] text-slate-500">
                          Acknowledgement
                        </span>
                        <span className="font-semibold text-blue-800">
                          {inv.acknowledgementNumber}
                        </span>
                      </div>
                      <div className="col-span-2 border-t border-slate-200/70 pt-1.5 font-sans">
                        <span className="font-semibold text-slate-900">
                          {inv.payment.citizen.name}
                        </span>{" "}
                        <span className="font-mono text-slate-600">
                          ({inv.payment.citizen.phone})
                        </span>
                      </div>
                    </div>

                    <div className="mt-3 flex items-center justify-between gap-3 border-t border-slate-100 pt-3">
                      <div className="font-mono text-base font-bold text-slate-900 tabular-nums">
                        ₹{inv.payment.amount.toLocaleString("en-IN")}
                      </div>
                      <button
                        type="button"
                        onClick={() => openInvoiceRecord(inv)}
                        className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs font-semibold text-emerald-800 hover:bg-emerald-100"
                      >
                        <ReceiptText
                          className="h-3.5 w-3.5"
                          aria-hidden="true"
                        />
                        View &amp; Print
                      </button>
                    </div>
                  </div>
                ))}
              </div>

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
                          <ArrowUpDown className="h-3 w-3" aria-hidden="true" />
                        </button>
                      </th>
                      <th className="px-4 py-3">
                        <button
                          type="button"
                          onClick={() => handleSort("invoiceNumber")}
                          className="inline-flex items-center gap-1 font-semibold hover:text-slate-900"
                        >
                          Invoice / Receipt / ACK
                          <ArrowUpDown className="h-3 w-3" aria-hidden="true" />
                        </button>
                      </th>
                      <th className="px-4 py-3">
                        <button
                          type="button"
                          onClick={() => handleSort("citizenName")}
                          className="inline-flex items-center gap-1 font-semibold hover:text-slate-900"
                        >
                          Citizen &amp; Phone
                          <ArrowUpDown className="h-3 w-3" aria-hidden="true" />
                        </button>
                      </th>
                      <th className="px-4 py-3">
                        <button
                          type="button"
                          onClick={() => handleSort("taxTitle")}
                          className="inline-flex items-center gap-1 font-semibold hover:text-slate-900"
                        >
                          Property / Tax
                          <ArrowUpDown className="h-3 w-3" aria-hidden="true" />
                        </button>
                      </th>
                      <th className="px-4 py-3">
                        <button
                          type="button"
                          onClick={() => handleSort("channel")}
                          className="inline-flex items-center gap-1 font-semibold hover:text-slate-900"
                        >
                          Channel
                          <ArrowUpDown className="h-3 w-3" aria-hidden="true" />
                        </button>
                      </th>
                      <th className="px-4 py-3">
                        <button
                          type="button"
                          onClick={() => handleSort("amount")}
                          className="inline-flex items-center gap-1 font-semibold hover:text-slate-900"
                        >
                          Amount
                          <ArrowUpDown className="h-3 w-3" aria-hidden="true" />
                        </button>
                      </th>
                      <th className="px-4 py-3 font-semibold">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {sortedInvoices.map(({ srNo, item: inv }) => (
                      <tr key={inv.id} className="hover:bg-slate-50">
                        <td className="px-4 py-3 font-mono font-semibold whitespace-nowrap text-slate-700 tabular-nums">
                          #{srNo}
                        </td>
                        <td className="px-4 py-3 font-mono whitespace-nowrap">
                          <div className="font-semibold text-emerald-700">
                            {inv.invoiceNumber}
                          </div>
                          <div className="text-amber-800">
                            {inv.receiptNumber}
                          </div>
                          <div className="text-blue-700">
                            {inv.acknowledgementNumber}
                          </div>
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap">
                          <div className="font-semibold text-slate-900">
                            {inv.payment.citizen.name}
                          </div>
                          <div className="font-mono text-slate-600">
                            {inv.payment.citizen.phone}
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <div className="font-medium text-slate-900">
                            {inv.payment.taxRecord.title}
                          </div>
                          <div className="font-mono text-slate-600">
                            {inv.payment.taxRecord.property.parcelOrShopNo} •{" "}
                            {inv.payment.taxRecord.assessmentId}
                          </div>
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap">
                          <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 font-semibold text-emerald-800">
                            {inv.payment.channel}
                          </span>
                        </td>
                        <td className="px-4 py-3 font-mono font-bold whitespace-nowrap text-slate-900 tabular-nums">
                          ₹{inv.payment.amount.toLocaleString("en-IN")}
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => openInvoiceRecord(inv)}
                            className="inline-flex items-center gap-1 whitespace-nowrap rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 font-semibold text-emerald-800 hover:bg-emerald-100"
                          >
                            <ReceiptText
                              className="h-3.5 w-3.5"
                              aria-hidden="true"
                            />
                            View &amp; Print
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
                </>
              )}

              {invoicesQuery.data?.pagination && (
                <Pagination
                  {...invoicesQuery.data.pagination}
                  onPageChange={setInvPage}
                  loading={invoicesQuery.isFetching}
                />
              )}
            </div>
          )}

          {/* TAB 5: CLOUDINARY MEDIA VAULT */}
          {activeTab === "storage" && <CloudinaryVaultTab />}
        </main>
      </div>

      <InvoiceModal
        invoice={selectedInvoice}
        onClose={() => setSelectedInvoice(null)}
      />

      <EditTaxModal tax={editingTax} onClose={() => setEditingTax(null)} />

      {/* Add Tax Assessment Modal */}
      {showAddModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
          onClick={() => setShowAddModal(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="add-tax-modal-title"
            onClick={(e) => e.stopPropagation()}
            className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-slate-200 bg-white shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50/80 px-6 py-4">
              <div>
                <h3
                  id="add-tax-modal-title"
                  className="text-base font-bold text-slate-900"
                >
                  Add New Tax Assessment
                </h3>
                <p className="text-xs text-slate-600">
                  Saves to PostgreSQL and syncs automatically to the
                  citizen&apos;s WhatsApp Chatbot.
                </p>
              </div>
              <button
                type="button"
                aria-label="Close modal"
                onClick={() => setShowAddModal(false)}
                className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-200/60 hover:text-slate-700"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (createTaxMutation.isPending) return;
                createTaxMutation.mutate();
              }}
              className="space-y-5 p-6"
            >
              {formError && (
                <div
                  role="alert"
                  className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-medium text-rose-800"
                >
                  <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{formError}</span>
                </div>
              )}

              <div className="space-y-3 rounded-xl border border-slate-200/80 bg-slate-50/50 p-4">
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-600">
                  1. Citizen Information
                </p>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="add-citizen-name"
                      className="mb-1 block text-xs font-semibold text-slate-800"
                    >
                      Citizen Full Name *
                    </label>
                    <input
                      id="add-citizen-name"
                      required
                      value={taxForm.citizenName}
                      onChange={(e) =>
                        setTaxForm({ ...taxForm, citizenName: e.target.value })
                      }
                      placeholder="e.g. Rohan Verma"
                      className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs text-slate-900 placeholder-slate-400 focus:border-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="add-citizen-phone"
                      className="mb-1 block text-xs font-semibold text-slate-800"
                    >
                      WhatsApp Phone Number *
                    </label>
                    <input
                      id="add-citizen-phone"
                      required
                      value={taxForm.citizenPhone}
                      onChange={(e) =>
                        setTaxForm({ ...taxForm, citizenPhone: e.target.value })
                      }
                      placeholder="e.g. +919822334455"
                      className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 font-mono text-xs text-slate-900 placeholder-slate-400 focus:border-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
                    />
                  </div>
                </div>
              </div>

              <div className="space-y-3 rounded-xl border border-slate-200/80 bg-slate-50/50 p-4">
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-600">
                  2. Property / Shop Details
                </p>
                <div className="grid gap-3 sm:grid-cols-3">
                  <div>
                    <label
                      htmlFor="add-parcel"
                      className="mb-1 block text-xs font-semibold text-slate-800"
                    >
                      Parcel / Shop No *
                    </label>
                    <input
                      id="add-parcel"
                      required
                      value={taxForm.parcelOrShopNo}
                      onChange={(e) =>
                        setTaxForm({
                          ...taxForm,
                          parcelOrShopNo: e.target.value,
                        })
                      }
                      placeholder="e.g. WARD07-PLOT-99"
                      className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 font-mono text-xs text-slate-900 placeholder-slate-400 focus:border-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="add-ward"
                      className="mb-1 block text-xs font-semibold text-slate-800"
                    >
                      Ward No *
                    </label>
                    <input
                      id="add-ward"
                      required
                      value={taxForm.wardNo}
                      onChange={(e) =>
                        setTaxForm({ ...taxForm, wardNo: e.target.value })
                      }
                      placeholder="e.g. Ward-07"
                      className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs text-slate-900 placeholder-slate-400 focus:border-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="add-usage"
                      className="mb-1 block text-xs font-semibold text-slate-800"
                    >
                      Property Usage
                    </label>
                    <select
                      id="add-usage"
                      value={taxForm.usageType}
                      onChange={(e) =>
                        setTaxForm({ ...taxForm, usageType: e.target.value })
                      }
                      className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:border-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
                    >
                      <option value="RESIDENTIAL">Residential</option>
                      <option value="COMMERCIAL_SHOP">Commercial Shop</option>
                      <option value="INDUSTRIAL">Industrial</option>
                      <option value="MIXED_USE">Mixed Use</option>
                    </select>
                  </div>

                  <div className="sm:col-span-3">
                    <label
                      htmlFor="add-address"
                      className="mb-1 block text-xs font-semibold text-slate-800"
                    >
                      Property / Shop Address
                    </label>
                    <input
                      id="add-address"
                      value={taxForm.address}
                      onChange={(e) =>
                        setTaxForm({ ...taxForm, address: e.target.value })
                      }
                      placeholder="e.g. Plot 99, Sector 7 Civic Enclave, Metro City"
                      className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs text-slate-900 placeholder-slate-400 focus:border-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
                    />
                  </div>
                </div>
              </div>

              <div className="space-y-3 rounded-xl border border-slate-200/80 bg-slate-50/50 p-4">
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-600">
                  3. Tax Assessment &amp; Financials
                </p>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="add-category"
                      className="mb-1 block text-xs font-semibold text-slate-800"
                    >
                      Tax Category *
                    </label>
                    <select
                      id="add-category"
                      value={taxForm.category}
                      onChange={(e) =>
                        setTaxForm({ ...taxForm, category: e.target.value })
                      }
                      className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:border-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
                    >
                      <option value="PROPERTY_TAX">Property Tax</option>
                      <option value="SHOP_RENT_TAX">Shop Rent Tax</option>
                      <option value="WATER_TAX">
                        Water &amp; Sanitation Tax
                      </option>
                      <option value="TRADE_LICENSE">Trade License Fee</option>
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="add-title"
                      className="mb-1 block text-xs font-semibold text-slate-800"
                    >
                      Assessment Title *
                    </label>
                    <input
                      id="add-title"
                      required
                      value={taxForm.title}
                      onChange={(e) =>
                        setTaxForm({ ...taxForm, title: e.target.value })
                      }
                      placeholder="e.g. Municipal Market Shop Rent Tax (Shop #25)"
                      className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs text-slate-900 placeholder-slate-400 focus:border-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="add-base-amount"
                      className="mb-1 block text-xs font-semibold text-slate-800"
                    >
                      Base Tax Amount (INR) *
                    </label>
                    <input
                      id="add-base-amount"
                      type="number"
                      required
                      min="1"
                      value={taxForm.baseAmount}
                      onChange={(e) =>
                        setTaxForm({ ...taxForm, baseAmount: e.target.value })
                      }
                      placeholder="e.g. 10500"
                      className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 font-mono text-xs text-slate-900 placeholder-slate-400 focus:border-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="add-penalty"
                      className="mb-1 block text-xs font-semibold text-slate-800"
                    >
                      Late Penalty (INR)
                    </label>
                    <input
                      id="add-penalty"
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
                      className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 font-mono text-xs text-slate-900 placeholder-slate-400 focus:border-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
                    />
                  </div>
                </div>

                <div className="flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50/80 px-4 py-2.5 text-xs">
                  <span className="font-semibold text-emerald-900">
                    Total Payable Amount
                  </span>
                  <span className="font-mono text-sm font-bold text-emerald-800 tabular-nums">
                    ₹
                    {(
                      Number(taxForm.baseAmount || 0) +
                      Number(taxForm.penaltyAmount || 0)
                    ).toLocaleString("en-IN")}
                  </span>
                </div>
              </div>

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
                  className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-700 px-5 py-2 text-xs font-bold text-white shadow-xs transition hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {createTaxMutation.isPending && (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                  )}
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
        defaultPhone={botPhone}
        open={botOpen}
        onOpenChange={setBotOpen}
        lang={dashboardLang}
        onLangChange={setDashboardLang}
        refreshTrigger={botRefreshKey}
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
