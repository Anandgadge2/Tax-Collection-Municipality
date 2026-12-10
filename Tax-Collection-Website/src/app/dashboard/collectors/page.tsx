"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  UserPlus,
  Users,
  ShieldCheck,
  MapPin,
  Pencil,
  Search,
  Check,
  X,
  Eye,
  EyeOff,
  AlertCircle,
  CheckCircle2,
  Trash2,
  Loader2,
} from "lucide-react";
import { CollectorsPageSkeleton } from "@/components/Skeleton";
import DashboardSidebarShell from "@/components/DashboardSidebarShell";
import { OfficerProfile } from "../types";

interface OfficerItem {
  id: string;
  employeeId: string;
  name: string;
  email: string;
  role: "ADMIN" | "TAX_COLLECTOR";
  wardAssigned: string | null;
  isActive: boolean;
  createdAt: string;
  _count: {
    collections: number;
  };
  subordinateUsers?: {
    id: string;
    employeeId: string;
    name: string;
    wardAssigned: string | null;
    isActive: boolean;
  }[];
}

function parseWardSelection(
  wardAssigned: string | null,
  availableWards: string[]
): string[] {
  if (!wardAssigned) return [];
  const trimmed = wardAssigned.trim();
  if (trimmed === "ALL") return ["ALL"];
  const parts = trimmed
    .split(",")
    .map((w) => w.trim())
    .filter(Boolean);
  const validSet = new Set(availableWards);
  parts.forEach((p) => validSet.add(p));
  return parts;
}

function WardMultiSelector({
  availableWards,
  selectedWards,
  onChange,
}: {
  availableWards: string[];
  selectedWards: string[];
  onChange: (next: string[]) => void;
}) {
  const isAll = selectedWards.includes("ALL");

  const toggleWard = (ward: string) => {
    if (ward === "ALL") {
      onChange(isAll ? [] : ["ALL"]);
      return;
    }
    const base = selectedWards.filter((w) => w !== "ALL");
    if (base.includes(ward)) {
      onChange(base.filter((w) => w !== ward));
    } else {
      onChange([...base, ward]);
    }
  };

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-semibold text-slate-700">
          Assign Ward(s) — Single or Multiple
        </span>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => toggleWard("ALL")}
            className={`rounded-md border px-2 py-0.5 text-[11px] font-semibold transition ${
              isAll
                ? "border-emerald-600 bg-emerald-700 text-white"
                : "border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100"
            }`}
          >
            All Wards (ALL)
          </button>
          <button
            type="button"
            onClick={() => onChange([])}
            className="rounded-md border border-slate-200 bg-white px-2 py-0.5 text-[11px] font-medium text-slate-600 hover:bg-slate-50"
          >
            Clear
          </button>
        </div>
      </div>

      <div className="flex flex-wrap gap-1.5 rounded-xl border border-slate-200 bg-slate-50/70 p-2.5">
        {availableWards.map((ward) => {
          const active = !isAll && selectedWards.includes(ward);
          return (
            <button
              key={ward}
              type="button"
              onClick={() => toggleWard(ward)}
              className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-semibold transition ${
                active
                  ? "border-emerald-600 bg-emerald-50 text-emerald-900 shadow-2xs"
                  : "border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-100/70"
              }`}
            >
              {active && (
                <Check
                  className="h-3 w-3 shrink-0 text-emerald-700"
                  aria-hidden="true"
                />
              )}
              <span>{ward}</span>
            </button>
          );
        })}
      </div>

      <p className="text-[11px] text-slate-500">
        {isAll
          ? "Assigned to ALL municipal wards."
          : selectedWards.length === 0
            ? "Select one or more wards above."
            : `Selected (${selectedWards.length}): ${selectedWards.join(", ")}`}
      </p>
    </div>
  );
}

export default function TaxCollectorsAdminPage() {
  const router = useRouter();
  const queryClient = useQueryClient();

  const [search, setSearch] = useState("");
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingOfficer, setEditingOfficer] = useState<OfficerItem | null>(
    null
  );

  // Create form state
  const [createForm, setCreateForm] = useState({
    name: "",
    employeeId: "",
    email: "",
    password: "",
    role: "TAX_COLLECTOR" as const,
    wards: ["Ward-01"] as string[],
  });
  const [showPassword, setShowPassword] = useState(false);
  const [createError, setCreateError] = useState("");

  // Edit form state
  const [editName, setEditName] = useState("");
  const [editWards, setEditWards] = useState<string[]>([]);
  const [editActive, setEditActive] = useState(true);
  const [editPassword, setEditPassword] = useState("");
  const [showEditPassword, setShowEditPassword] = useState(false);
  const [editError, setEditError] = useState("");
  const [deletingOfficer, setDeletingOfficer] = useState<OfficerItem | null>(
    null
  );
  const [deleteError, setDeleteError] = useState("");
  const [statusBanner, setStatusBanner] = useState<string | null>(null);

  const meQuery = useQuery({
    queryKey: ["officer-me"],
    queryFn: async () => {
      const res = await fetch("/api/auth/me", { cache: "no-store" });
      if (res.status === 401) {
        router.push("/");
        return null;
      }
      const data = await res.json();
      return (data.officer ?? null) as {
        id: string;
        employeeId: string;
        name: string;
        email: string;
        role: string;
        wardAssigned: string | null;
      } | null;
    },
  });

  const rawMe = meQuery.data as
    | { id?: string; role?: string; officer?: { id?: string; role?: string } | null }
    | null
    | undefined;
  const currentOfficer =
    rawMe && typeof rawMe === "object" && "officer" in rawMe
      ? rawMe.officer ?? null
      : rawMe ?? null;
  const isAdmin = currentOfficer?.role === "ADMIN";

  const officersQuery = useQuery({
    queryKey: ["officers"],
    enabled: isAdmin,
    queryFn: async () => {
      const res = await fetch("/api/officers", { cache: "no-store" });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || "Failed to load tax collectors");
      }
      return (await res.json()) as {
        officers: OfficerItem[];
        availableWards: string[];
      };
    },
  });

  const createMutation = useMutation({
    mutationFn: async () => {
      const res = await fetch("/api/officers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(createForm),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || "Failed to register tax collector.");
      }
      return data;
    },
    onSuccess: (data) => {
      setCreateError("");
      setShowCreateModal(false);
      setCreateForm({
        name: "",
        employeeId: "",
        email: "",
        password: "",
        role: "TAX_COLLECTOR",
        wards: ["Ward-01"],
      });
      setStatusBanner(
        `Registered ${data.officer?.name} (${data.officer?.employeeId}) for ${data.officer?.wardAssigned}.`
      );
      queryClient.invalidateQueries({ queryKey: ["officers"] });
    },
    onError: (err) => {
      setCreateError(
        err instanceof Error ? err.message : "Failed to register collector."
      );
    },
  });

  const updateMutation = useMutation({
    mutationFn: async () => {
      if (!editingOfficer) return;
      const res = await fetch(`/api/officers/${editingOfficer.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: editName,
          wards: editWards,
          isActive: editActive,
          ...(editPassword ? { password: editPassword } : {}),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || "Failed to update tax collector.");
      }
      return data;
    },
    onSuccess: (data) => {
      setEditError("");
      setEditPassword("");
      setEditingOfficer(null);
      setStatusBanner(
        `Updated ${data.officer?.name} — Assigned Wards: ${data.officer?.wardAssigned}.`
      );
      queryClient.invalidateQueries({ queryKey: ["officers"] });
    },
    onError: (err) => {
      setEditError(
        err instanceof Error ? err.message : "Failed to update collector."
      );
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (officerId: string) => {
      const res = await fetch(`/api/officers/${officerId}`, {
        method: "DELETE",
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || "Failed to delete tax collector.");
      }
      return data;
    },
    onSuccess: () => {
      const deletedName = deletingOfficer?.name;
      setDeleteError("");
      setDeletingOfficer(null);
      setStatusBanner(
        `Deleted collector registration${deletedName ? ` (${deletedName})` : ""}.`
      );
      queryClient.invalidateQueries({ queryKey: ["officers"] });
    },
    onError: (err) => {
      setDeleteError(
        err instanceof Error ? err.message : "Failed to delete collector."
      );
    },
  });

  const officers = officersQuery.data?.officers ?? [];
  const availableWards = officersQuery.data?.availableWards ?? [
    "Ward-01",
    "Ward-02",
    "Ward-03",
    "Ward-04",
    "Ward-05",
    "Ward-06",
    "Ward-07",
    "Ward-08",
    "Ward-09",
    "Ward-10",
  ];

  const filteredOfficers = officers.filter((o) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      o.name.toLowerCase().includes(q) ||
      o.employeeId.toLowerCase().includes(q) ||
      o.email.toLowerCase().includes(q) ||
      (o.wardAssigned || "").toLowerCase().includes(q) ||
      o.role.toLowerCase().includes(q)
    );
  });

  const openEditModal = (item: OfficerItem) => {
    setEditError("");
    setEditingOfficer(item);
    setEditName(item.name);
    setEditWards(parseWardSelection(item.wardAssigned, availableWards));
    setEditActive(item.isActive);
    setEditPassword("");
    setShowEditPassword(false);
  };

  const collectorCount = officers.filter(
    (o) => o.role === "TAX_COLLECTOR"
  ).length;
  const activeCount = officers.filter((o) => o.isActive).length;

  return (
    <>
      <DashboardSidebarShell
        officer={currentOfficer as OfficerProfile | null | undefined}
        activeRoute="collectors"
        headerTitle="Tax Collector Management"
        headerRight={
          isAdmin ? (
            <button
              type="button"
              onClick={() => {
                setCreateError("");
                setShowCreateModal(true);
              }}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-emerald-700 px-3.5 text-xs font-bold text-white shadow-2xs transition hover:bg-emerald-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600"
            >
              <UserPlus className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>Register Tax Collector</span>
            </button>
          ) : undefined
        }
      >
        {meQuery.isLoading || officersQuery.isLoading ? (
          <CollectorsPageSkeleton />
        ) : currentOfficer && !isAdmin ? (
          <div className="rounded-2xl border border-rose-200 bg-white p-8 text-center shadow-xs">
            <ShieldCheck
              className="mx-auto h-10 w-10 text-rose-600"
              aria-hidden="true"
            />
            <h2 className="mt-3 text-base font-bold text-slate-900">
              Admin Access Required
            </h2>
            <p className="mt-1 text-xs text-slate-600">
              Only Municipality <strong>ADMIN</strong> officers can register new
              Tax Collectors and assign wards.
            </p>
            <Link
              href="/dashboard"
              className="mt-4 inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-4 py-2 text-xs font-bold text-white transition hover:bg-emerald-800"
            >
              Return to Dashboard
            </Link>
          </div>
        ) : (
          <>
            {statusBanner && (
              <div
                role="status"
                className="flex items-center justify-between gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-semibold text-emerald-900 shadow-xs"
              >
                <span className="flex items-center gap-2">
                  <CheckCircle2
                    className="h-4 w-4 shrink-0 text-emerald-700"
                    aria-hidden="true"
                  />
                  <span>{statusBanner}</span>
                </span>
                <button
                  type="button"
                  onClick={() => setStatusBanner(null)}
                  aria-label="Dismiss banner"
                  className="rounded-lg p-1 text-emerald-800 hover:bg-emerald-100"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            )}

            {/* Summary Strip */}
            <div className="grid grid-cols-3 gap-3 sm:gap-4">
              <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-semibold text-slate-600">
                    Total Officers
                  </span>
                  <Users
                    className="h-4 w-4 text-emerald-700"
                    aria-hidden="true"
                  />
                </div>
                <p className="mt-1.5 font-mono text-xl font-bold text-slate-900 tabular-nums sm:text-2xl">
                  {officers.length}
                </p>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-semibold text-slate-600">
                    Tax Collectors
                  </span>
                  <ShieldCheck
                    className="h-4 w-4 text-blue-700"
                    aria-hidden="true"
                  />
                </div>
                <p className="mt-1.5 font-mono text-xl font-bold text-slate-900 tabular-nums sm:text-2xl">
                  {collectorCount}
                </p>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-semibold text-slate-600">
                    Active Duty
                  </span>
                  <MapPin
                    className="h-4 w-4 text-emerald-700"
                    aria-hidden="true"
                  />
                </div>
                <p className="mt-1.5 font-mono text-xl font-bold text-emerald-700 tabular-nums sm:text-2xl">
                  {activeCount}
                </p>
              </div>
            </div>

            {/* Search Toolbar */}
            <div className="flex items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-3.5 shadow-xs">
              <div className="relative min-w-0 flex-1">
                <Search
                  className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                  aria-hidden="true"
                />
                <input
                  type="text"
                  aria-label="Search tax collectors"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search collector name, employee ID, email, or ward..."
                  className="h-9 w-full rounded-lg border border-slate-200 bg-slate-50 pl-9 pr-3 text-xs text-slate-900 placeholder-slate-400 transition focus:border-emerald-700 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
                />
              </div>
              <span className="hidden shrink-0 text-xs font-semibold text-slate-600 sm:inline">
                {filteredOfficers.length} officer
                {filteredOfficers.length === 1 ? "" : "s"}
              </span>
            </div>

            {/* Collector List / Table */}
            <>
                {/* Mobile Cards (< md) */}
                <div className="space-y-3 md:hidden">
                  {filteredOfficers.map((item) => {
                    const wards = (item.wardAssigned || "Unassigned")
                      .split(",")
                      .map((w) => w.trim())
                      .filter(Boolean);
                    return (
                      <div
                        key={item.id}
                        className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <div className="text-sm font-bold text-slate-900">
                              {item.name}
                            </div>
                            <div className="mt-0.5 font-mono text-[11px] text-slate-600">
                              {item.employeeId} • {item.role}
                            </div>
                            <div className="mt-0.5 truncate text-xs text-slate-600">
                              {item.email}
                            </div>
                          </div>
                          <span
                            className={`shrink-0 rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                              item.isActive
                                ? "border border-emerald-200 bg-emerald-50 text-emerald-800"
                                : "border border-slate-200 bg-slate-100 text-slate-600"
                            }`}
                          >
                            {item.isActive ? "ACTIVE" : "INACTIVE"}
                          </span>
                        </div>

                        <div className="mt-3 flex flex-wrap gap-1.5">
                          {wards.map((w) => (
                            <span
                              key={w}
                              className="inline-flex items-center gap-1 rounded-md border border-blue-200 bg-blue-50 px-2 py-0.5 font-mono text-[10px] font-semibold text-blue-800"
                            >
                              <MapPin className="h-2.5 w-2.5" aria-hidden="true" />
                              {w}
                            </span>
                          ))}
                        </div>

                        {item.role === "TAX_COLLECTOR" && (
                          <div className="mt-3 rounded-xl border border-slate-100 bg-slate-50/80 p-2.5 text-[11px]">
                            <div className="font-semibold text-slate-700">
                              Delegated Ward Users (
                              {item.subordinateUsers?.length ?? 0})
                            </div>
                            {(item.subordinateUsers?.length ?? 0) === 0 ? (
                              <div className="mt-0.5 text-[10px] text-slate-500">
                                No ward users assigned yet.
                              </div>
                            ) : (
                              <div className="mt-1.5 space-y-1">
                                {item.subordinateUsers!.map((u) => (
                                  <div
                                    key={u.id}
                                    className="flex flex-wrap items-center justify-between gap-1 rounded-lg bg-white px-2 py-1 ring-1 ring-slate-200/70"
                                  >
                                    <span className="font-semibold text-slate-800">
                                      {u.name} ({u.employeeId})
                                    </span>
                                    <span className="font-mono text-[10px] font-semibold text-emerald-800">
                                      {u.wardAssigned || "Unassigned"}
                                    </span>
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>
                        )}

                        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
                          <span className="font-mono text-xs text-slate-600">
                            {item._count.collections} collections
                          </span>
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => openEditModal(item)}
                              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                            >
                              <Pencil
                                className="h-3.5 w-3.5"
                                aria-hidden="true"
                              />
                              Edit
                            </button>
                            {item.id !== currentOfficer?.id && (
                              <button
                                type="button"
                                onClick={() => {
                                  setDeleteError("");
                                  setDeletingOfficer(item);
                                }}
                                aria-label={`Delete ${item.name}`}
                                className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-800 hover:bg-rose-100"
                              >
                                <Trash2
                                  className="h-3.5 w-3.5"
                                  aria-hidden="true"
                                />
                                Delete
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Desktop Table (md+) */}
                <div className="hidden overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-xs md:block">
                  <table className="w-full min-w-[780px] text-left text-xs">
                    <thead className="border-b border-slate-200 bg-slate-50 text-slate-600">
                      <tr>
                        <th className="px-4 py-3 font-semibold">
                          Collector &amp; ID
                        </th>
                        <th className="px-4 py-3 font-semibold">
                          Official Email
                        </th>
                        <th className="px-4 py-3 font-semibold">Role</th>
                        <th className="px-4 py-3 font-semibold">
                          Assigned Ward(s)
                        </th>
                        <th className="px-4 py-3 font-semibold">
                          Delegated Ward Users
                        </th>
                        <th className="px-4 py-3 font-semibold">Status</th>
                        <th className="px-4 py-3 font-semibold">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredOfficers.map((item) => {
                        const wards = (item.wardAssigned || "Unassigned")
                          .split(",")
                          .map((w) => w.trim())
                          .filter(Boolean);
                        return (
                          <tr
                            key={item.id}
                            className="transition hover:bg-slate-50/80"
                          >
                            <td className="px-4 py-3.5">
                              <div className="font-bold text-slate-900">
                                {item.name}
                              </div>
                              <div className="font-mono text-[11px] text-slate-500">
                                {item.employeeId} • {item._count.collections}{" "}
                                collections
                              </div>
                            </td>
                            <td className="px-4 py-3.5 text-slate-700">
                              {item.email}
                            </td>
                            <td className="px-4 py-3.5">
                              <span className="rounded-full border border-slate-200 bg-slate-100 px-2.5 py-0.5 font-mono text-[10px] font-semibold text-slate-800">
                                {item.role}
                              </span>
                            </td>
                            <td className="px-4 py-3.5">
                              <div className="flex flex-wrap gap-1">
                                {wards.map((w) => (
                                  <span
                                    key={w}
                                    className="inline-flex items-center gap-1 rounded-md border border-blue-200 bg-blue-50 px-2 py-0.5 font-mono text-[10px] font-semibold text-blue-800"
                                  >
                                    {w}
                                  </span>
                                ))}
                              </div>
                            </td>
                            <td className="px-4 py-3.5">
                              {item.role === "ADMIN" ? (
                                <span className="text-[11px] text-slate-400">
                                  All Wards (Admin)
                                </span>
                              ) : (item.subordinateUsers?.length ?? 0) === 0 ? (
                                <span className="rounded-full border border-slate-200 bg-slate-50 px-2 py-0.5 text-[10px] font-medium text-slate-500">
                                  0 Ward Users
                                </span>
                              ) : (
                                <div className="space-y-1">
                                  <span className="inline-flex rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 font-mono text-[10px] font-bold text-emerald-800">
                                    {item.subordinateUsers!.length} Ward User
                                    {item.subordinateUsers!.length === 1
                                      ? ""
                                      : "s"}
                                  </span>
                                  <div className="space-y-0.5">
                                    {item.subordinateUsers!.map((u) => (
                                      <div
                                        key={u.id}
                                        className="text-[11px] text-slate-700"
                                      >
                                        <span className="font-semibold">
                                          {u.name}
                                        </span>{" "}
                                        <span className="font-mono text-[10px] text-emerald-800">
                                          ({u.wardAssigned || "Unassigned"})
                                        </span>
                                      </div>
                                    ))}
                                  </div>
                                </div>
                              )}
                            </td>
                            <td className="px-4 py-3.5">
                              <span
                                className={`inline-flex rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                                  item.isActive
                                    ? "border border-emerald-200 bg-emerald-50 text-emerald-800"
                                    : "border border-slate-200 bg-slate-100 text-slate-600"
                                }`}
                              >
                                {item.isActive ? "ACTIVE" : "INACTIVE"}
                              </span>
                            </td>
                            <td className="px-4 py-3.5">
                              <div className="flex items-center gap-2">
                                <button
                                  type="button"
                                  onClick={() => openEditModal(item)}
                                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 font-semibold text-slate-700 transition hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600"
                                >
                                  <Pencil
                                    className="h-3.5 w-3.5"
                                    aria-hidden="true"
                                  />
                                  Edit
                                </button>
                                {item.id !== currentOfficer?.id && (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setDeleteError("");
                                      setDeletingOfficer(item);
                                    }}
                                    aria-label={`Delete ${item.name}`}
                                    className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 font-semibold text-rose-800 transition hover:bg-rose-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-600"
                                  >
                                    <Trash2
                                      className="h-3.5 w-3.5"
                                      aria-hidden="true"
                                    />
                                    Delete
                                  </button>
                                )}
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </>
          </>
        )}
      </DashboardSidebarShell>

      {/* Register New Tax Collector Modal */}
      {showCreateModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
          onClick={() => setShowCreateModal(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="register-collector-title"
            onClick={(e) => e.stopPropagation()}
            className="max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-slate-200 bg-white shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50/80 px-6 py-4">
              <div>
                <h2
                  id="register-collector-title"
                  className="text-base font-bold text-slate-900"
                >
                  Register New Tax Collector
                </h2>
                <p className="text-xs text-slate-500">
                  Create officer credentials and assign single or multiple wards.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowCreateModal(false)}
                aria-label="Close modal"
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (createMutation.isPending) return;
                setCreateError("");
                createMutation.mutate();
              }}
              className="space-y-4 p-6 text-xs"
            >
              {createError && (
                <div className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-rose-800">
                  <AlertCircle
                    className="mt-0.5 h-4 w-4 shrink-0"
                    aria-hidden="true"
                  />
                  <span>{createError}</span>
                </div>
              )}

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block font-semibold text-slate-700">
                    Collector Full Name *
                  </label>
                  <input
                    required
                    type="text"
                    value={createForm.name}
                    onChange={(e) =>
                      setCreateForm((p) => ({ ...p, name: e.target.value }))
                    }
                    placeholder="e.g. Rahul Verma"
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-slate-900 focus:border-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
                  />
                </div>

                <div>
                  <label className="mb-1 block font-semibold text-slate-700">
                    Employee ID *
                  </label>
                  <input
                    required
                    type="text"
                    value={createForm.employeeId}
                    onChange={(e) =>
                      setCreateForm((p) => ({
                        ...p,
                        employeeId: e.target.value,
                      }))
                    }
                    placeholder="e.g. EMP-MUN-205"
                    className="w-full rounded-xl border border-slate-200 font-mono uppercase px-3 py-2 text-slate-900 focus:border-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
                  />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block font-semibold text-slate-700">
                    Official Email *
                  </label>
                  <input
                    required
                    type="email"
                    value={createForm.email}
                    onChange={(e) =>
                      setCreateForm((p) => ({ ...p, email: e.target.value }))
                    }
                    placeholder="collector@municipality.gov"
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-slate-900 focus:border-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
                  />
                </div>

                <div>
                  <label className="mb-1 block font-semibold text-slate-700">
                    Portal Role
                  </label>
                  <div className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-mono font-semibold text-slate-700">
                    TAX_COLLECTOR
                  </div>
                </div>
              </div>

              <div>
                <label className="mb-1 block font-semibold text-slate-700">
                  Initial Password * (min 6 characters)
                </label>
                <div className="relative">
                  <input
                    required
                    minLength={6}
                    type={showPassword ? "text" : "password"}
                    value={createForm.password}
                    onChange={(e) =>
                      setCreateForm((p) => ({ ...p, password: e.target.value }))
                    }
                    placeholder="Set login password"
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 pr-10 text-slate-900 focus:border-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={
                      showPassword ? "Hide password" : "Show password"
                    }
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-slate-400 hover:text-slate-700"
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      <Eye className="h-4 w-4" aria-hidden="true" />
                    )}
                  </button>
                </div>
              </div>

              <WardMultiSelector
                availableWards={availableWards}
                selectedWards={createForm.wards}
                onChange={(wards) => setCreateForm((p) => ({ ...p, wards }))}
              />

              <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="rounded-xl border border-slate-200 px-4 py-2 font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={createMutation.isPending}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-700 px-5 py-2 font-bold text-white shadow-xs transition hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {createMutation.isPending && (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                  )}
                  {createMutation.isPending
                    ? "Registering..."
                    : "Register Collector"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Tax Collector Name & Wards Modal */}
      {editingOfficer && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
          onClick={() => setEditingOfficer(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="edit-collector-title"
            onClick={(e) => e.stopPropagation()}
            className="max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-slate-200 bg-white shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50/80 px-6 py-4">
              <div>
                <h2
                  id="edit-collector-title"
                  className="text-base font-bold text-slate-900"
                >
                  Edit Tax Collector ({editingOfficer.employeeId})
                </h2>
                <p className="text-xs text-slate-500">
                  Update collector name, assigned wards, or active status.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditingOfficer(null)}
                aria-label="Close modal"
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (updateMutation.isPending) return;
                setEditError("");
                updateMutation.mutate();
              }}
              className="space-y-4 p-6 text-xs"
            >
              {editError && (
                <div className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-rose-800">
                  <AlertCircle
                    className="mt-0.5 h-4 w-4 shrink-0"
                    aria-hidden="true"
                  />
                  <span>{editError}</span>
                </div>
              )}

              <div>
                <label className="mb-1 block font-semibold text-slate-700">
                  Collector Name *
                </label>
                <input
                  required
                  type="text"
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-slate-900 focus:border-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
                />
              </div>

              <WardMultiSelector
                availableWards={availableWards}
                selectedWards={editWards}
                onChange={setEditWards}
              />

              <div>
                <label className="mb-1 block font-semibold text-slate-700">
                  Reset / Update Password (Optional, min 6 characters)
                </label>
                <div className="relative">
                  <input
                    minLength={6}
                    type={showEditPassword ? "text" : "password"}
                    value={editPassword}
                    onChange={(e) => setEditPassword(e.target.value)}
                    placeholder="Leave blank to keep current password"
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 pr-10 text-slate-900 focus:border-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
                  />
                  <button
                    type="button"
                    onClick={() => setShowEditPassword((v) => !v)}
                    aria-label={
                      showEditPassword ? "Hide password" : "Show password"
                    }
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-slate-400 hover:text-slate-700"
                  >
                    {showEditPassword ? (
                      <EyeOff className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      <Eye className="h-4 w-4" aria-hidden="true" />
                    )}
                  </button>
                </div>
              </div>

              <label className="flex items-center gap-2.5 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 font-semibold text-slate-700">
                <input
                  type="checkbox"
                  checked={editActive}
                  onChange={(e) => setEditActive(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 text-emerald-700 focus:ring-emerald-600"
                />
                <span>Collector account is Active (can sign in &amp; collect taxes)</span>
              </label>

              <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
                <button
                  type="button"
                  onClick={() => setEditingOfficer(null)}
                  className="rounded-xl border border-slate-200 px-4 py-2 font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={updateMutation.isPending}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-700 px-5 py-2 font-bold text-white shadow-xs transition hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {updateMutation.isPending && (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                  )}
                  {updateMutation.isPending ? "Saving..." : "Save Changes"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Confirm Delete Collector Modal */}
      {deletingOfficer && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
          onClick={() => setDeletingOfficer(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="delete-collector-title"
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl"
          >
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-rose-50 text-rose-700">
                <Trash2 className="h-5 w-5" aria-hidden="true" />
              </div>
              <div>
                <h2
                  id="delete-collector-title"
                  className="text-base font-bold text-slate-900"
                >
                  Delete Collector Registration
                </h2>
                <p className="mt-1 text-xs leading-relaxed text-slate-600">
                  Are you sure you want to delete{" "}
                  <strong className="text-slate-900">
                    {deletingOfficer.name}
                  </strong>{" "}
                  (<span className="font-mono">{deletingOfficer.employeeId}</span>)?
                  Historical payments and invoices collected by this officer will
                  be preserved in the ledger.
                </p>
              </div>
            </div>

            {deleteError && (
              <div className="mt-4 flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-800">
                <AlertCircle
                  className="mt-0.5 h-4 w-4 shrink-0"
                  aria-hidden="true"
                />
                <span>{deleteError}</span>
              </div>
            )}

            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeletingOfficer(null)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deleteMutation.isPending}
                onClick={() => {
                  if (deleteMutation.isPending) return;
                  deleteMutation.mutate(deletingOfficer.id);
                }}
                className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-4 py-2 text-xs font-bold text-white shadow-xs transition hover:bg-rose-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {deleteMutation.isPending && (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                )}
                {deleteMutation.isPending ? "Deleting..." : "Delete Collector"}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
