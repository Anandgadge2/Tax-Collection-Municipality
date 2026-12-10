"use client";

import { ReactNode, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import {
  BarChart3,
  Building2,
  ChevronLeft,
  ChevronRight,
  Cloud,
  LayoutDashboard,
  LogOut,
  Menu,
  ReceiptText,
  UserCog,
  Users,
  X,
  Loader2,
} from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { OfficerProfile } from "@/app/dashboard/types";

interface DashboardSidebarShellProps {
  officer: OfficerProfile | null | undefined;
  activeRoute: "profile" | "collectors" | "users";
  headerTitle: string;
  headerRight?: ReactNode;
  children: ReactNode;
}

const COMMAND_MODULES = [
  { id: "analytics", label: "Data Analytics", icon: BarChart3 },
  { id: "taxes", label: "Tax Assessments", icon: LayoutDashboard },
  { id: "properties", label: "Property & Shops", icon: Building2 },
  { id: "invoices", label: "Receipts & Invoices", icon: ReceiptText },
  { id: "storage", label: "Cloudinary Vault", icon: Cloud },
];

export default function DashboardSidebarShell({
  officer,
  activeRoute,
  headerTitle,
  headerRight,
  children,
}: DashboardSidebarShellProps) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [sidebarHovered, setSidebarHovered] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  const isSidebarExpanded = !sidebarCollapsed || sidebarHovered;
  const officerWards = (officer?.wardAssigned || "")
    .split(",")
    .map((w) => w.trim())
    .filter(Boolean);
  const canManageWardUsers =
    officer?.role === "ADMIN" ||
    (officer?.role === "TAX_COLLECTOR" &&
      (officerWards.length > 1 ||
        officer?.wardAssigned?.trim().toUpperCase() === "ALL"));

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

  return (
    <div className="flex min-h-screen scroll-smooth bg-slate-50 text-slate-900">
      {/* Collapsible + Hover-to-Expand Executive Light Sidebar (Desktop) */}
      <aside
        aria-label="Primary Sidebar Navigation"
        onMouseEnter={() => {
          if (sidebarCollapsed) setSidebarHovered(true);
        }}
        onMouseLeave={() => setSidebarHovered(false)}
        className={`liquid-glass sticky top-0 z-40 hidden h-screen shrink-0 flex-col justify-between border-r border-slate-200 bg-white py-5 transition-all duration-200 ease-out lg:flex ${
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
                  CivicTax Portal
                </div>
                <div className="truncate whitespace-nowrap text-[11px] font-medium text-slate-600">
                  Municipal Officer Desk
                </div>
              </div>
            )}
          </div>

          {/* Navigation */}
          <div className="space-y-1.5">
            {isSidebarExpanded && (
              <p className="whitespace-nowrap px-3 text-[10px] font-bold uppercase tracking-wider text-slate-500">
                Command Modules
              </p>
            )}
            <nav className="space-y-1">
              {COMMAND_MODULES.map((item) => {
                const Icon = item.icon;
                return (
                  <Link
                    key={item.id}
                    href={`/dashboard?tab=${item.id}`}
                    title={!isSidebarExpanded ? item.label : undefined}
                    className={`group relative flex h-10 w-full items-center justify-between rounded-xl px-3 text-left text-[13px] font-semibold text-slate-700 transition-all duration-150 hover:bg-emerald-50/60 hover:text-emerald-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 ${
                      !isSidebarExpanded ? "justify-center px-0" : ""
                    }`}
                  >
                    <span className="flex min-w-0 items-center gap-3">
                      <Icon
                        aria-hidden="true"
                        className="h-4 w-4 shrink-0 text-slate-500 transition-transform duration-150 group-hover:scale-110 group-hover:text-emerald-700"
                      />
                      {isSidebarExpanded && (
                        <span className="truncate whitespace-nowrap transition-transform duration-150 group-hover:translate-x-0.5">
                          {item.label}
                        </span>
                      )}
                    </span>
                  </Link>
                );
              })}

              {officer?.role === "ADMIN" && (
                <Link
                  href="/dashboard/collectors"
                  title={!isSidebarExpanded ? "Tax Collectors" : undefined}
                  className={`group relative flex h-10 w-full items-center justify-between rounded-xl px-3 text-left text-[13px] font-semibold transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 ${
                    !isSidebarExpanded ? "justify-center px-0" : ""
                  } ${
                    activeRoute === "collectors"
                      ? "bg-emerald-50 text-emerald-800 shadow-2xs ring-1 ring-emerald-200"
                      : "text-slate-700 hover:bg-emerald-50/60 hover:text-emerald-900"
                  }`}
                >
                  <span className="flex min-w-0 items-center gap-3">
                    <UserCog
                      aria-hidden="true"
                      className={`h-4 w-4 shrink-0 transition-transform duration-150 group-hover:scale-110 ${
                        activeRoute === "collectors"
                          ? "text-emerald-700"
                          : "text-slate-500 group-hover:text-emerald-700"
                      }`}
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
                  className={`group relative flex h-10 w-full items-center justify-between rounded-xl px-3 text-left text-[13px] font-semibold transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 ${
                    !isSidebarExpanded ? "justify-center px-0" : ""
                  } ${
                    activeRoute === "users"
                      ? "bg-emerald-50 text-emerald-800 shadow-2xs ring-1 ring-emerald-200"
                      : "text-slate-700 hover:bg-emerald-50/60 hover:text-emerald-900"
                  }`}
                >
                  <span className="flex min-w-0 items-center gap-3">
                    <Users
                      aria-hidden="true"
                      className={`h-4 w-4 shrink-0 transition-transform duration-150 group-hover:scale-110 ${
                        activeRoute === "users"
                          ? "text-emerald-700"
                          : "text-slate-500 group-hover:text-emerald-700"
                      }`}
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
              className={`group flex items-center justify-between gap-2.5 rounded-xl border p-3 text-xs transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 ${
                activeRoute === "profile"
                  ? "border-emerald-300 bg-emerald-50/70"
                  : "border-slate-200 bg-slate-50 hover:border-emerald-300 hover:bg-emerald-50/60"
              }`}
            >
              <div className="flex min-w-0 flex-1 items-center gap-2.5">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-emerald-700 text-xs font-bold text-white">
                  {officer?.name?.charAt(0) || "O"}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="truncate font-semibold text-slate-900 group-hover:text-emerald-900">
                    {officer?.name || "Officer"}
                  </div>
                  <div className="truncate font-mono text-[10px] text-slate-600">
                    {officer?.employeeId || "—"} • {officer?.role || "—"}
                  </div>
                  <div className="mt-0.5 break-words text-[10px] font-semibold leading-snug text-emerald-800">
                    Ward: {officer?.wardAssigned || "ALL"}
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
              title={`${officer?.name || "Officer"} — View Profile`}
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
                {loggingOut ? "Signing out..." : "Sign Out"}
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
                        CivicTax Portal
                      </div>
                      <div className="text-[11px] font-medium text-slate-600">
                        Municipal Officer Desk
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
                    Command Modules
                  </p>
                  <nav className="space-y-1">
                    {COMMAND_MODULES.map((item) => {
                      const Icon = item.icon;
                      return (
                        <Link
                          key={item.id}
                          href={`/dashboard?tab=${item.id}`}
                          onClick={() => setMobileMenuOpen(false)}
                          className="flex h-10 w-full items-center gap-3 rounded-xl px-3 text-left text-[13px] font-semibold text-slate-700 transition hover:bg-slate-100/80 hover:text-slate-900"
                        >
                          <Icon
                            aria-hidden="true"
                            className="h-4 w-4 shrink-0 text-slate-500"
                          />
                          <span>{item.label}</span>
                        </Link>
                      );
                    })}

                    {officer?.role === "ADMIN" && (
                      <Link
                        href="/dashboard/collectors"
                        onClick={() => setMobileMenuOpen(false)}
                        className={`flex h-10 w-full items-center gap-3 rounded-xl px-3 text-left text-[13px] font-semibold transition ${
                          activeRoute === "collectors"
                            ? "bg-emerald-50 text-emerald-800 ring-1 ring-emerald-200"
                            : "text-slate-700 hover:bg-emerald-50/60 hover:text-emerald-900"
                        }`}
                      >
                        <UserCog
                          aria-hidden="true"
                          className={`h-4 w-4 shrink-0 ${
                            activeRoute === "collectors"
                              ? "text-emerald-700"
                              : "text-slate-500"
                          }`}
                        />
                        <span>Tax Collectors</span>
                      </Link>
                    )}

                    {canManageWardUsers && (
                      <Link
                        href="/dashboard/users"
                        onClick={() => setMobileMenuOpen(false)}
                        className={`flex h-10 w-full items-center gap-3 rounded-xl px-3 text-left text-[13px] font-semibold transition ${
                          activeRoute === "users"
                            ? "bg-emerald-50 text-emerald-800 ring-1 ring-emerald-200"
                            : "text-slate-700 hover:bg-emerald-50/60 hover:text-emerald-900"
                        }`}
                      >
                        <Users
                          aria-hidden="true"
                          className={`h-4 w-4 shrink-0 ${
                            activeRoute === "users"
                              ? "text-emerald-700"
                              : "text-slate-500"
                          }`}
                        />
                        <span>Ward Users</span>
                      </Link>
                    )}
                  </nav>
                </div>
              </div>

              <div className="space-y-3 border-t border-slate-200 pt-4">
                <Link
                  href="/dashboard/profile"
                  onClick={() => setMobileMenuOpen(false)}
                  className={`group flex items-center justify-between gap-2.5 rounded-xl border p-3 text-xs transition ${
                    activeRoute === "profile"
                      ? "border-emerald-300 bg-emerald-50/70"
                      : "border-slate-200 bg-slate-50 hover:border-emerald-300 hover:bg-emerald-50/60"
                  }`}
                >
                  <div className="flex min-w-0 flex-1 items-center gap-2.5">
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-emerald-700 text-xs font-bold text-white">
                      {officer?.name?.charAt(0) || "O"}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="truncate font-semibold text-slate-900">
                        {officer?.name || "Officer"}
                      </div>
                      <div className="truncate font-mono text-[10px] text-slate-600">
                        {officer?.employeeId || "—"} • {officer?.role || "—"}
                      </div>
                      <div className="mt-0.5 break-words text-[10px] font-semibold leading-snug text-emerald-800">
                        Ward: {officer?.wardAssigned || "ALL"}
                      </div>
                    </div>
                  </div>
                  <ChevronRight
                    className="h-4 w-4 shrink-0 text-slate-400"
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
                  <span>{loggingOut ? "Signing out..." : "Sign Out"}</span>
                </button>
              </div>
            </motion.aside>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col scroll-smooth">
        <header
          className={`liquid-glass sticky top-0 z-30 border-b border-slate-200 bg-white/95 py-3.5 transition-[padding] duration-200 ${
            isSidebarExpanded
              ? "px-4 sm:px-6 lg:px-8"
              : "px-4 sm:px-3.5 lg:px-4"
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-2.5">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                aria-label="Open navigation sidebar"
                className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-slate-700 transition hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 lg:hidden"
              >
                <Menu className="h-4 w-4" aria-hidden="true" />
              </button>
              <h1 className="truncate text-[15px] font-bold tracking-tight text-slate-900 sm:text-lg">
                {headerTitle}
              </h1>
            </div>
            {headerRight && (
              <div className="flex shrink-0 items-center gap-2">
                {headerRight}
              </div>
            )}
          </div>
        </header>

        <main
          className={`w-full space-y-5 py-4 transition-[padding,max-width] duration-200 sm:py-6 ${
            isSidebarExpanded
              ? "mx-auto max-w-7xl px-4 sm:px-6 lg:px-8"
              : "px-4 sm:px-3.5 lg:px-4"
          }`}
        >
          {children}
        </main>
      </div>
    </div>
  );
}
