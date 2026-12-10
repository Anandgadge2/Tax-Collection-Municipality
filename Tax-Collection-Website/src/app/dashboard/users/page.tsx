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

interface WardUserItem {
  id: string;
  employeeId: string;
  name: string;
  email: string;
  role: "WARD_USER";
  wardAssigned: string | null;
  isActive: boolean;
  createdByOfficer?: { name: string; employeeId: string } | null;
  createdAt: string;
  _count: {
    collections: number;
  };
}

function parseWardList(wardAssigned: string | null | undefined): string[] {
  if (!wardAssigned) return [];
  return Array.from(
    new Set(
      wardAssigned
        .split(",")
        .map((w) => w.trim())
        .filter(Boolean)
    )
  );
}

function WardSelector({
  assignableWards,
  selectedWards,
  onChange,
}: {
  assignableWards: string[];
  selectedWards: string[];
  onChange: (next: string[]) => void;
}) {
  const toggleWard = (ward: string) => {
    if (selectedWards.includes(ward)) {
      onChange(selectedWards.filter((w) => w !== ward));
    } else {
      onChange([...selectedWards, ward]);
    }
  };

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-semibold text-slate-700">
          Assign Ward(s) from Your Jurisdiction *
        </span>
        <button
          type="button"
          onClick={() => onChange([])}
          className="rounded-md border border-slate-200 bg-white px-2 py-0.5 text-[11px] font-medium text-slate-600 hover:bg-slate-50"
        >
          Clear
        </button>
      </div>

      <div className="flex flex-wrap gap-1.5 rounded-xl border border-slate-200 bg-slate-50/70 p-2.5">
        {assignableWards.map((ward) => {
          const active = selectedWards.includes(ward);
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
        {selectedWards.length === 0
          ? "Select one or more wards for this user."
          : `Selected (${selectedWards.length}): ${selectedWards.join(", ")}`}
      </p>
    </div>
  );
}

export default function WardUsersPage() {
  const router = useRouter();
  const queryClient = useQueryClient();

  const [search, setSearch] = useState("");
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingUser, setEditingUser] = useState<WardUserItem | null>(null);
  const [deletingUser, setDeletingUser] = useState<WardUserItem | null>(null);

  const [createForm, setCreateForm] = useState({
    name: "",
    employeeId: "",
    email: "",
    password: "",
    wards: [] as string[],
  });
  const [showPassword, setShowPassword] = useState(false);
  const [createError, setCreateError] = useState("");

  const [editName, setEditName] = useState("");
  const [editWards, setEditWards] = useState<string[]>([]);
  const [editActive, setEditActive] = useState(true);
  const [editPassword, setEditPassword] = useState("");
  const [showEditPassword, setShowEditPassword] = useState(false);
  const [editError, setEditError] = useState("");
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
      return (data.officer ?? null) as OfficerProfile | null;
    },
  });

  const rawMe = meQuery.data as
    | OfficerProfile
    | { officer?: OfficerProfile | null }
    | null
    | undefined;
  const currentOfficer =
    rawMe && typeof rawMe === "object" && "officer" in rawMe
      ? rawMe.officer ?? null
      : (rawMe as OfficerProfile | null | undefined) ?? null;

  const officerWards = parseWardList(currentOfficer?.wardAssigned);
  const canManageUsers =
    currentOfficer?.role === "ADMIN" ||
    (currentOfficer?.role === "TAX_COLLECTOR" &&
      (officerWards.length > 1 ||
        currentOfficer.wardAssigned?.trim().toUpperCase() === "ALL"));

  const usersQuery = useQuery({
    queryKey: ["ward-users"],
    enabled: Boolean(canManageUsers),
    queryFn: async () => {
      const res = await fetch("/api/users", { cache: "no-store" });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || "Failed to load ward users");
      }
      return (await res.json()) as {
        users: WardUserItem[];
        assignableWards: string[];
      };
    },
  });

  const createMutation = useMutation({
    mutationFn: async () => {
      const res = await fetch("/api/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(createForm),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || "Failed to register ward user.");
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
        wards: [],
      });
      setStatusBanner(
        `Registered Ward User ${data.user?.name} (${data.user?.employeeId}) for ${data.user?.wardAssigned}.`
      );
      queryClient.invalidateQueries({ queryKey: ["ward-users"] });
    },
    onError: (err) => {
      setCreateError(
        err instanceof Error ? err.message : "Failed to register ward user."
      );
    },
  });

  const updateMutation = useMutation({
    mutationFn: async () => {
      if (!editingUser) return;
      const res = await fetch(`/api/users/${editingUser.id}`, {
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
        throw new Error(data.error || "Failed to update ward user.");
      }
      return data;
    },
    onSuccess: (data) => {
      setEditError("");
      setEditPassword("");
      setEditingUser(null);
      setStatusBanner(
        `Updated ${data.user?.name} — Assigned Wards: ${data.user?.wardAssigned}.`
      );
      queryClient.invalidateQueries({ queryKey: ["ward-users"] });
    },
    onError: (err) => {
      setEditError(
        err instanceof Error ? err.message : "Failed to update ward user."
      );
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (userId: string) => {
      const res = await fetch(`/api/users/${userId}`, { method: "DELETE" });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || "Failed to delete ward user.");
      }
      return data;
    },
    onSuccess: () => {
      const deletedName = deletingUser?.name;
      setDeleteError("");
      setDeletingUser(null);
      setStatusBanner(
        `Deleted Ward User${deletedName ? ` (${deletedName})` : ""}.`
      );
      queryClient.invalidateQueries({ queryKey: ["ward-users"] });
    },
    onError: (err) => {
      setDeleteError(
        err instanceof Error ? err.message : "Failed to delete ward user."
      );
    },
  });

  const users = usersQuery.data?.users ?? [];
  const assignableWards = usersQuery.data?.assignableWards ?? officerWards;

  const filteredUsers = users.filter((u) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      u.name.toLowerCase().includes(q) ||
      u.employeeId.toLowerCase().includes(q) ||
      u.email.toLowerCase().includes(q) ||
      (u.wardAssigned || "").toLowerCase().includes(q)
    );
  });

  const openEditModal = (item: WardUserItem) => {
    setEditError("");
    setEditingUser(item);
    setEditName(item.name);
    setEditWards(parseWardList(item.wardAssigned));
    setEditActive(item.isActive);
    setEditPassword("");
    setShowEditPassword(false);
  };

  const activeCount = users.filter((u) => u.isActive).length;

  return (
    <>
      <DashboardSidebarShell
        officer={currentOfficer}
        activeRoute="users"
        headerTitle="Ward User Management"
        headerRight={
          canManageUsers ? (
            <button
              type="button"
              onClick={() => {
                setCreateError("");
                setCreateForm((p) => ({
                  ...p,
                  wards:
                    p.wards.length > 0
                      ? p.wards
                      : assignableWards.slice(0, 1),
                }));
                setShowCreateModal(true);
              }}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-emerald-700 px-3.5 text-xs font-bold text-white shadow-2xs transition hover:bg-emerald-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600"
            >
              <UserPlus className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>Add Ward User</span>
            </button>
          ) : undefined
        }
      >
        {meQuery.isLoading || (canManageUsers && usersQuery.isLoading) ? (
          <CollectorsPageSkeleton />
        ) : currentOfficer && !canManageUsers ? (
          <div className="rounded-2xl border border-amber-200 bg-white p-8 text-center shadow-xs">
            <ShieldCheck
              className="mx-auto h-10 w-10 text-amber-600"
              aria-hidden="true"
            />
            <h2 className="mt-3 text-base font-bold text-slate-900">
              Multi-Ward Collector or Admin Access Required
            </h2>
            <p className="mt-1 text-xs text-slate-600">
              Only Municipality <strong>ADMIN</strong>s or{" "}
              <strong>Tax Collectors</strong> with multiple assigned wards can
              add and assign Ward Users.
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
                    Ward Users
                  </span>
                  <Users
                    className="h-4 w-4 text-emerald-700"
                    aria-hidden="true"
                  />
                </div>
                <p className="mt-1.5 font-mono text-xl font-bold text-slate-900 tabular-nums sm:text-2xl">
                  {users.length}
                </p>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-semibold text-slate-600">
                    Active Users
                  </span>
                  <ShieldCheck
                    className="h-4 w-4 text-blue-700"
                    aria-hidden="true"
                  />
                </div>
                <p className="mt-1.5 font-mono text-xl font-bold text-emerald-700 tabular-nums sm:text-2xl">
                  {activeCount}
                </p>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-semibold text-slate-600">
                    Assignable Wards
                  </span>
                  <MapPin
                    className="h-4 w-4 text-emerald-700"
                    aria-hidden="true"
                  />
                </div>
                <p className="mt-1.5 font-mono text-xl font-bold text-slate-900 tabular-nums sm:text-2xl">
                  {assignableWards.length}
                </p>
              </div>
            </div>

            {/* Admin-Only: Collector-Wise Ward User Delegation Overview */}
            {currentOfficer?.role === "ADMIN" && users.length > 0 && (
              <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="text-sm font-bold text-slate-900">
                      Collector-Wise Ward User Delegation
                    </h2>
                    <p className="text-[11px] text-slate-600">
                      Overview of how many Ward Users each Collector assigned and
                      which wards each user handles.
                    </p>
                  </div>
                </div>
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {Array.from(
                    users.reduce((map, u) => {
                      const key = u.createdByOfficer
                        ? `${u.createdByOfficer.name} (${u.createdByOfficer.employeeId})`
                        : "Admin Direct";
                      const list = map.get(key) ?? [];
                      list.push(u);
                      map.set(key, list);
                      return map;
                    }, new Map<string, WardUserItem[]>())
                  ).map(([collectorLabel, delegatedUsers]) => (
                    <div
                      key={collectorLabel}
                      className="rounded-xl border border-slate-200 bg-slate-50/80 p-3 text-xs"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="truncate font-bold text-slate-900">
                          {collectorLabel}
                        </span>
                        <span className="shrink-0 rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 font-mono text-[10px] font-bold text-emerald-800">
                          {delegatedUsers.length} user
                          {delegatedUsers.length === 1 ? "" : "s"}
                        </span>
                      </div>
                      <div className="mt-2 space-y-1">
                        {delegatedUsers.map((du) => (
                          <div
                            key={du.id}
                            className="flex items-center justify-between gap-2 rounded-lg bg-white px-2.5 py-1.5 text-[11px] ring-1 ring-slate-200/70"
                          >
                            <span className="truncate font-semibold text-slate-800">
                              {du.name}
                            </span>
                            <span className="shrink-0 font-mono text-[10px] font-semibold text-blue-800">
                              {du.wardAssigned || "Unassigned"}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Search Toolbar */}
            <div className="flex items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-3.5 shadow-xs">
              <div className="relative min-w-0 flex-1">
                <Search
                  className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                  aria-hidden="true"
                />
                <input
                  type="text"
                  aria-label="Search ward users"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search user name, employee ID, email, or ward..."
                  className="h-9 w-full rounded-lg border border-slate-200 bg-slate-50 pl-9 pr-3 text-xs text-slate-900 placeholder-slate-400 transition focus:border-emerald-700 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
                />
              </div>
              <span className="hidden shrink-0 text-xs font-semibold text-slate-600 sm:inline">
                {filteredUsers.length} user
                {filteredUsers.length === 1 ? "" : "s"}
              </span>
            </div>

            {filteredUsers.length === 0 ? (
              <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-xs text-slate-600 shadow-xs">
                No ward users found. Click <strong>Add Ward User</strong> to
                delegate a ward from your jurisdiction.
              </div>
            ) : (
              <>
                {/* Mobile Cards (< md) */}
                <div className="space-y-3 md:hidden">
                  {filteredUsers.map((item) => {
                    const wards = parseWardList(item.wardAssigned);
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
                              {item.employeeId} • WARD_USER
                            </div>
                            <div className="mt-0.5 truncate text-xs text-slate-600">
                              {item.email}
                            </div>
                            {item.createdByOfficer && (
                              <div className="mt-0.5 text-[11px] text-slate-500">
                                Added by: {item.createdByOfficer.name}
                              </div>
                            )}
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
                            <button
                              type="button"
                              onClick={() => {
                                setDeleteError("");
                                setDeletingUser(item);
                              }}
                              className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-800 hover:bg-rose-100"
                            >
                              <Trash2
                                className="h-3.5 w-3.5"
                                aria-hidden="true"
                              />
                              Delete
                            </button>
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
                        <th className="px-4 py-3 font-semibold">User &amp; ID</th>
                        <th className="px-4 py-3 font-semibold">Email</th>
                        <th className="px-4 py-3 font-semibold">
                          Assigned Ward(s)
                        </th>
                        <th className="px-4 py-3 font-semibold">Added By</th>
                        <th className="px-4 py-3 font-semibold">Status</th>
                        <th className="px-4 py-3 font-semibold">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredUsers.map((item) => {
                        const wards = parseWardList(item.wardAssigned);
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
                            <td className="px-4 py-3.5 text-slate-600">
                              {item.createdByOfficer
                                ? `${item.createdByOfficer.name} (${item.createdByOfficer.employeeId})`
                                : "Admin"}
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
                                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 font-semibold text-slate-700 transition hover:bg-slate-100"
                                >
                                  <Pencil
                                    className="h-3.5 w-3.5"
                                    aria-hidden="true"
                                  />
                                  Edit
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setDeleteError("");
                                    setDeletingUser(item);
                                  }}
                                  className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 font-semibold text-rose-800 transition hover:bg-rose-100"
                                >
                                  <Trash2
                                    className="h-3.5 w-3.5"
                                    aria-hidden="true"
                                  />
                                  Delete
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </>
            )}
          </>
        )}
      </DashboardSidebarShell>

      {/* Register New Ward User Modal */}
      {showCreateModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
          onClick={() => setShowCreateModal(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="add-ward-user-title"
            onClick={(e) => e.stopPropagation()}
            className="max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-slate-200 bg-white shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50/80 px-6 py-4">
              <div>
                <h2
                  id="add-ward-user-title"
                  className="text-base font-bold text-slate-900"
                >
                  Add New Ward User
                </h2>
                <p className="text-xs text-slate-500">
                  Delegate ward(s) under your jurisdiction to a Ward User.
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
                    User Full Name *
                  </label>
                  <input
                    required
                    type="text"
                    value={createForm.name}
                    onChange={(e) =>
                      setCreateForm((p) => ({ ...p, name: e.target.value }))
                    }
                    placeholder="e.g. Rohan Sahoo"
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-slate-900 focus:border-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
                  />
                </div>

                <div>
                  <label className="mb-1 block font-semibold text-slate-700">
                    Employee / User ID *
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
                    placeholder="e.g. USR-MUN-301"
                    className="w-full rounded-xl border border-slate-200 font-mono uppercase px-3 py-2 text-slate-900 focus:border-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
                  />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block font-semibold text-slate-700">
                    Login Email *
                  </label>
                  <input
                    required
                    type="email"
                    value={createForm.email}
                    onChange={(e) =>
                      setCreateForm((p) => ({ ...p, email: e.target.value }))
                    }
                    placeholder="user@municipality.gov"
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-slate-900 focus:border-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
                  />
                </div>

                <div>
                  <label className="mb-1 block font-semibold text-slate-700">
                    Hierarchy Role
                  </label>
                  <div className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-mono font-semibold text-slate-700">
                    WARD_USER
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

              <WardSelector
                assignableWards={assignableWards}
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
                  {createMutation.isPending ? "Creating..." : "Create Ward User"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Ward User Modal */}
      {editingUser && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
          onClick={() => setEditingUser(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="edit-ward-user-title"
            onClick={(e) => e.stopPropagation()}
            className="max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-slate-200 bg-white shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50/80 px-6 py-4">
              <div>
                <h2
                  id="edit-ward-user-title"
                  className="text-base font-bold text-slate-900"
                >
                  Edit Ward User ({editingUser.employeeId})
                </h2>
                <p className="text-xs text-slate-500">
                  Update user name, assigned ward(s), password, or status.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditingUser(null)}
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
                  User Name *
                </label>
                <input
                  required
                  type="text"
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-slate-900 focus:border-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
                />
              </div>

              <WardSelector
                assignableWards={assignableWards}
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
                <span>User account is Active</span>
              </label>

              <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
                <button
                  type="button"
                  onClick={() => setEditingUser(null)}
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

      {/* Confirm Delete Ward User Modal */}
      {deletingUser && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
          onClick={() => setDeletingUser(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="delete-ward-user-title"
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl"
          >
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-rose-50 text-rose-700">
                <Trash2 className="h-5 w-5" aria-hidden="true" />
              </div>
              <div>
                <h2
                  id="delete-ward-user-title"
                  className="text-base font-bold text-slate-900"
                >
                  Delete Ward User
                </h2>
                <p className="mt-1 text-xs leading-relaxed text-slate-600">
                  Are you sure you want to delete{" "}
                  <strong className="text-slate-900">
                    {deletingUser.name}
                  </strong>{" "}
                  (<span className="font-mono">{deletingUser.employeeId}</span>)?
                  Historical payments and invoices will remain intact.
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
                onClick={() => setDeletingUser(null)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deleteMutation.isPending}
                onClick={() => {
                  if (deleteMutation.isPending) return;
                  deleteMutation.mutate(deletingUser.id);
                }}
                className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-4 py-2 text-xs font-bold text-white shadow-xs transition hover:bg-rose-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {deleteMutation.isPending && (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                )}
                {deleteMutation.isPending ? "Deleting..." : "Delete User"}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
