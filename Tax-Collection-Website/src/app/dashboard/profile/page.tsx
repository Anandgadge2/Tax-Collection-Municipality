"use client";

import { useState } from "react";
import Link from "next/link";
import { ProfilePageSkeleton } from "@/components/Skeleton";
import DashboardSidebarShell from "@/components/DashboardSidebarShell";
import { useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import {
  BadgeCheck,
  Building2,
  KeyRound,
  LogOut,
  Mail,
  MapPin,
  ShieldCheck,
  UserCheck,
  Loader2,
} from "lucide-react";
import { OfficerProfile } from "../types";

type OfficerMeProfile = OfficerProfile & { isActive?: boolean };

const ROLE_DESCRIPTION: Record<string, string> = {
  ADMIN: "Full municipal ledger, ward oversight, officer & vault administration",
  TAX_COLLECTOR: "Counter tax collection, assessment updates & receipt issuance",
  WARD_USER: "Ward-level tax collection & assessment viewing for assigned ward(s)",
};

export default function OfficerProfilePage() {
  const router = useRouter();
  const [loggingOut, setLoggingOut] = useState(false);

  const meQuery = useQuery({
    queryKey: ["officer-me"],
    queryFn: async () => {
      const res = await fetch("/api/auth/me", { cache: "no-store" });
      if (res.status === 401) {
        router.push("/");
        return null;
      }
      if (!res.ok) throw new Error("Failed to load officer profile");
      const data = await res.json();
      return (data.officer ?? null) as OfficerMeProfile | null;
    },
  });

  const handleLogout = async () => {
    if (loggingOut) return;
    setLoggingOut(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      router.push("/");
    } finally {
      setLoggingOut(false);
    }
  };

  const rawMe = meQuery.data as
    | OfficerMeProfile
    | { officer?: OfficerMeProfile | null }
    | null
    | undefined;
  const officer =
    rawMe && typeof rawMe === "object" && "officer" in rawMe
      ? rawMe.officer ?? null
      : (rawMe as OfficerMeProfile | null | undefined) ?? null;

  return (
    <DashboardSidebarShell
      officer={officer}
      activeRoute="profile"
      headerTitle="Municipality Officer Profile"
      headerRight={
        <button
          type="button"
          onClick={handleLogout}
          disabled={loggingOut}
          className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-3 text-xs font-semibold text-rose-800 transition hover:bg-rose-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-600 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {loggingOut ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
          ) : (
            <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
          )}
          <span className="hidden sm:inline">
            {loggingOut ? "Signing out..." : "Sign Out"}
          </span>
        </button>
      }
    >
      {meQuery.isLoading ? (
          <ProfilePageSkeleton />
        ) : !officer ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-xs">
            <p className="text-sm font-semibold text-slate-800">
              Officer session unavailable.
            </p>
            <Link
              href="/"
              className="mt-4 inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-4 py-2 text-xs font-bold text-white transition hover:bg-emerald-800"
            >
              Return to Sign In
            </Link>
          </div>
        ) : (
          <>
            {/* Profile Hero Card */}
            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-4">
                  <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-emerald-700 text-xl font-bold text-white shadow-xs sm:h-16 sm:w-16">
                    {officer.name.charAt(0)}
                  </div>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-lg font-bold tracking-tight text-slate-950 sm:text-xl">
                        {officer.name}
                      </h2>
                      <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-emerald-800">
                        <BadgeCheck className="h-3.5 w-3.5" aria-hidden="true" />
                        Active Officer
                      </span>
                    </div>
                    <p className="mt-1 font-mono text-xs font-semibold text-slate-600">
                      {officer.employeeId} • {officer.role}
                    </p>
                    <p className="mt-0.5 text-xs font-semibold text-emerald-800">
                      Assigned Ward: {officer.wardAssigned || "ALL"}
                    </p>
                  </div>
                </div>

                <Link
                  href="/dashboard"
                  className="inline-flex h-9 items-center justify-center gap-2 rounded-xl bg-emerald-700 px-4 text-xs font-bold text-white shadow-2xs transition hover:bg-emerald-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600"
                >
                  Open Command Center
                </Link>
              </div>
            </section>

            {/* Details Grid */}
            <div className="grid gap-4 md:grid-cols-2">
              {/* Account & Jurisdiction */}
              <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
                <div className="mb-4 flex items-center gap-2 border-b border-slate-100 pb-3">
                  <UserCheck
                    className="h-4 w-4 text-emerald-700"
                    aria-hidden="true"
                  />
                  <h3 className="text-sm font-bold text-slate-950">
                    Account &amp; Jurisdiction
                  </h3>
                </div>

                <dl className="space-y-3 text-xs">
                  <div className="flex items-center justify-between gap-3 rounded-xl bg-slate-50 px-3 py-2.5">
                    <dt className="font-semibold text-slate-600">Employee ID</dt>
                    <dd className="font-mono font-bold text-slate-950">
                      {officer.employeeId}
                    </dd>
                  </div>

                  <div className="flex items-center justify-between gap-3 rounded-xl bg-slate-50 px-3 py-2.5">
                    <dt className="inline-flex items-center gap-1.5 font-semibold text-slate-600">
                      <Mail className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                      Official Email
                    </dt>
                    <dd className="truncate font-mono font-semibold text-slate-900">
                      {officer.email}
                    </dd>
                  </div>

                  <div className="flex items-center justify-between gap-3 rounded-xl bg-slate-50 px-3 py-2.5">
                    <dt className="inline-flex items-center gap-1.5 font-semibold text-slate-600">
                      <MapPin className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                      Ward Jurisdiction
                    </dt>
                    <dd className="font-mono font-bold text-emerald-800">
                      {officer.wardAssigned || "ALL"}
                    </dd>
                  </div>

                  <div className="flex items-center justify-between gap-3 rounded-xl bg-slate-50 px-3 py-2.5">
                    <dt className="inline-flex items-center gap-1.5 font-semibold text-slate-600">
                      <Building2 className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                      Portal Role
                    </dt>
                    <dd className="rounded-full border border-blue-200 bg-blue-50 px-2.5 py-0.5 font-mono text-[11px] font-bold text-blue-800">
                      {officer.role}
                    </dd>
                  </div>
                </dl>
              </section>

              {/* Access & Security */}
              <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
                <div className="mb-4 flex items-center gap-2 border-b border-slate-100 pb-3">
                  <ShieldCheck
                    className="h-4 w-4 text-emerald-700"
                    aria-hidden="true"
                  />
                  <h3 className="text-sm font-bold text-slate-950">
                    Role Permissions &amp; Security
                  </h3>
                </div>

                <div className="space-y-3 text-xs">
                  <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-3.5">
                    <div className="font-bold text-emerald-950">
                      {officer.role} Access Scope
                    </div>
                    <p className="mt-1 leading-relaxed text-emerald-900">
                      {ROLE_DESCRIPTION[officer.role] ??
                        "Authorized Municipal Command Center access."}
                    </p>
                  </div>

                  <div className="flex items-start gap-2.5 rounded-xl border border-slate-200 bg-slate-50 p-3.5">
                    <KeyRound
                      className="mt-0.5 h-4 w-4 shrink-0 text-slate-600"
                      aria-hidden="true"
                    />
                    <div>
                      <div className="font-bold text-slate-900">
                        HTTP-Only JWT Session Active
                      </div>
                      <p className="mt-0.5 text-slate-600">
                        Protected by role-based access control and municipal
                        audit logging.
                      </p>
                    </div>
                  </div>
                </div>
              </section>
            </div>
          </>
        )}
    </DashboardSidebarShell>
  );
}
