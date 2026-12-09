"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import {
  Building2,
  Store,
  MessageCircle,
  ShieldCheck,
  ArrowRight,
  Lock,
  Eye,
  EyeOff,
  AlertCircle,
  CheckCircle2,
} from "lucide-react";

const CAPABILITY_MODULES = [
  {
    id: "ledger",
    title: "Property & Shop Ledger",
    summary: "Update assessments, penalties & ward status",
    icon: Building2,
    iconWrap: "bg-blue-50 text-blue-700 ring-1 ring-blue-200/70",
    activeCard: "border-blue-300 bg-blue-50/35 ring-1 ring-blue-200",
    barColor: "bg-blue-700",
    badge: "Ward Registry & Billing",
    points: [
      "Track Property Tax, Shop Rent, Water & Trade License assessments",
      "Adjust base tax, late penalties, and officer rebates with audit trail",
      "Filter by ward, zone, and settlement status in real time",
    ],
  },
  {
    id: "whatsapp",
    title: "WhatsApp Citizen Pay",
    summary: "Instant View & Pay sync with official receipts",
    icon: MessageCircle,
    iconWrap: "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200/70",
    activeCard: "border-emerald-300 bg-emerald-50/40 ring-1 ring-emerald-200",
    barColor: "bg-emerald-700",
    badge: "Citizen Self-Service",
    points: [
      "Citizens check live municipal dues directly from registered WhatsApp",
      "ACID transaction settles bills and updates the Officer Portal instantly",
      "Delivers Invoice, Receipt & Acknowledgement IDs automatically in chat",
    ],
  },
  {
    id: "receipts",
    title: "Receipts & Cloudinary",
    summary: "Immutable INV/RCP/ACK & deed vault",
    icon: Store,
    iconWrap: "bg-amber-50 text-amber-700 ring-1 ring-amber-200/70",
    activeCard: "border-amber-300 bg-amber-50/35 ring-1 ring-amber-200",
    barColor: "bg-amber-600",
    badge: "Audit & Document Vault",
    points: [
      "1-page A4 printable official municipal invoices and receipts",
      "Immutable JSON snapshot of citizen, property & tax breakdown",
      "Cloudinary vault for property deeds, inspection photos & notices",
    ],
  },
] as const;

export default function OfficerLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("officer.vikram@municipality.gov");
  const [password, setPassword] = useState("Officer@123");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [selectedModuleId, setSelectedModuleId] = useState<string>("ledger");

  const activeModule =
    CAPABILITY_MODULES.find((m) => m.id === selectedModuleId) ??
    CAPABILITY_MODULES[0];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Officer authentication failed.");
        return;
      }

      router.push("/dashboard");
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const applyDemoAccount = (demoEmail: string) => {
    setEmail(demoEmail);
    setPassword("Officer@123");
    setError("");
  };

  return (
    <main className="relative min-h-screen bg-slate-50 text-slate-900">
      {/* Subtle Swiss Architectural Grid Accent */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-72 bg-gradient-to-b from-emerald-50/80 via-slate-50 to-transparent"
      />

      <div className="relative mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8 lg:py-10">
        {/* Top Institutional Header */}
        <motion.header
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25 }}
          className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200/80 pb-6"
        >
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-700 text-sm font-bold tracking-tight text-white shadow-xs">
              CT
            </div>
            <div>
              <span className="text-lg font-bold tracking-tight text-slate-900">
                CivicTax Municipal Command Center
              </span>
              <p className="text-xs text-slate-600">
                Revenue Governance Portal • Citizen Channel via WhatsApp
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-800">
              <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
              WhatsApp Citizen Sync
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-800">
              <Lock className="h-3.5 w-3.5" aria-hidden="true" />
              Authorized Officers Only
            </span>
          </div>
        </motion.header>

        <div className="mt-8 grid items-start gap-8 lg:grid-cols-12 lg:gap-10">
          {/* Left Column: Architecture Overview & 3D Ward Telemetry */}
          <motion.div
            initial={{ opacity: 0, x: -12 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.3 }}
            className="space-y-6 lg:col-span-7"
          >
            <div className="space-y-3">
              <h1 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl lg:text-[42px] lg:leading-[1.15]">
                Municipal Revenue &amp;{" "}
                <span className="text-emerald-700">WhatsApp Citizen Sync</span>
              </h1>

              <p className="max-w-2xl text-sm leading-relaxed text-slate-600 sm:text-base">
                <strong className="font-semibold text-slate-900">
                  Citizens interact exclusively via WhatsApp
                </strong>{" "}
                to view dues and settle Property, Shop Rent, Water &amp; Trade
                License bills.{" "}
                <strong className="font-semibold text-slate-900">
                  Municipality Officers
                </strong>{" "}
                manage assessments, status changes, receipts, and Cloudinary
                records in this command center.
              </p>
            </div>

            {/* 3 Interactive Capability Cards */}
            <div className="space-y-3">
              <div className="grid grid-cols-1 gap-3 text-xs sm:grid-cols-3">
                {CAPABILITY_MODULES.map((mod, idx) => {
                  const Icon = mod.icon;
                  const isSelected = mod.id === selectedModuleId;
                  return (
                    <motion.button
                      key={mod.id}
                      type="button"
                      aria-pressed={isSelected}
                      onClick={() => setSelectedModuleId(mod.id)}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.22, delay: 0.06 * idx }}
                      whileHover={{ y: -2 }}
                      whileTap={{ scale: 0.99 }}
                      className={`group relative overflow-hidden rounded-xl border p-4 text-left shadow-2xs transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 ${
                        isSelected
                          ? mod.activeCard
                          : "border-slate-200 bg-white/95 hover:border-slate-300 hover:bg-white hover:shadow-sm"
                      }`}
                    >
                      {isSelected && (
                        <motion.span
                          layoutId="active-capability-bar"
                          transition={{
                            type: "spring",
                            stiffness: 380,
                            damping: 32,
                          }}
                          className={`absolute inset-x-0 top-0 h-0.5 ${mod.barColor}`}
                        />
                      )}
                      <div className="mb-2.5 flex items-center justify-between gap-2">
                        <div
                          className={`inline-flex h-8 w-8 items-center justify-center rounded-lg transition-transform duration-150 group-hover:scale-105 ${mod.iconWrap}`}
                        >
                          <Icon className="h-4 w-4" aria-hidden="true" />
                        </div>
                        <ArrowRight
                          className={`h-3.5 w-3.5 transition-all duration-150 ${
                            isSelected
                              ? "translate-x-0 text-slate-700 opacity-100"
                              : "-translate-x-1 text-slate-400 opacity-0 group-hover:translate-x-0 group-hover:opacity-100"
                          }`}
                          aria-hidden="true"
                        />
                      </div>
                      <div className="font-bold text-slate-900">
                        {mod.title}
                      </div>
                      <div className="mt-0.5 leading-relaxed text-slate-600">
                        {mod.summary}
                      </div>
                    </motion.button>
                  );
                })}
              </div>

              {/* Smoothly Animated Module Detail Panel */}
              <AnimatePresence mode="wait">
                <motion.div
                  key={activeModule.id}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  transition={{ duration: 0.18 }}
                  className="liquid-glass rounded-xl border p-4 text-xs shadow-2xs"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200/70 pb-2.5">
                    <span className="font-bold text-slate-900">
                      {activeModule.title}
                    </span>
                    <span className="rounded-full border border-slate-200 bg-white/80 px-2.5 py-0.5 font-mono text-[10px] font-semibold text-slate-700">
                      {activeModule.badge}
                    </span>
                  </div>
                  <ul className="mt-2.5 space-y-1.5 text-slate-700">
                    {activeModule.points.map((pt) => (
                      <li key={pt} className="flex items-start gap-2">
                        <CheckCircle2
                          className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-700"
                          aria-hidden="true"
                        />
                        <span>{pt}</span>
                      </li>
                    ))}
                  </ul>
                </motion.div>
              </AnimatePresence>
            </div>
          </motion.div>

          {/* Right Column: Officer Login Card */}
          <motion.div
            initial={{ opacity: 0, x: 12 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.3, delay: 0.06 }}
            className="lg:col-span-5"
          >
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-lg shadow-slate-200/60 sm:p-8">
              <div className="mb-6 flex items-center gap-3 border-b border-slate-100 pb-4">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
                  <Lock className="h-5 w-5" aria-hidden="true" />
                </div>
                <div>
                  <h2 className="text-lg font-bold text-slate-900">
                    Municipality Officer Sign In
                  </h2>
                  <p className="text-xs text-slate-600">
                    Authenticated HTTP-only JWT session • RBAC enforced
                  </p>
                </div>
              </div>

              {error && (
                <div
                  role="alert"
                  className="mb-4 flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-800"
                >
                  <AlertCircle
                    className="mt-0.5 h-4 w-4 shrink-0 text-rose-600"
                    aria-hidden="true"
                  />
                  <span>{error}</span>
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label
                    htmlFor="officer-email"
                    className="mb-1.5 block text-xs font-semibold text-slate-800"
                  >
                    Official Municipal Email
                  </label>
                  <input
                    id="officer-email"
                    type="email"
                    autoComplete="username"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 transition focus:border-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
                  />
                </div>

                <div>
                  <label
                    htmlFor="officer-password"
                    className="mb-1.5 block text-xs font-semibold text-slate-800"
                  >
                    Password
                  </label>
                  <div className="relative">
                    <input
                      id="officer-password"
                      type={showPassword ? "text" : "password"}
                      autoComplete="current-password"
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 pr-10 text-sm text-slate-900 transition focus:border-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      aria-label={
                        showPassword ? "Hide password" : "Show password"
                      }
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-lg p-1 text-slate-500 transition hover:bg-slate-100 hover:text-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600"
                    >
                      {showPassword ? (
                        <EyeOff className="h-4 w-4" aria-hidden="true" />
                      ) : (
                        <Eye className="h-4 w-4" aria-hidden="true" />
                      )}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-700 py-3 text-sm font-bold text-white shadow-xs transition hover:bg-emerald-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 focus-visible:ring-offset-2 disabled:opacity-50"
                >
                  {loading
                    ? "Verifying Officer Credentials..."
                    : "Sign In to Officer Portal"}
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
              </form>

              {/* Quick Demo Officer Switcher */}
              <div className="mt-6 rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs">
                <div className="flex items-center gap-1.5 font-bold text-emerald-800">
                  <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                  Demo Municipal Officer Accounts
                </div>
                <p className="mt-1 text-slate-600">
                  Select a role to prefill credentials (Password:{" "}
                  <code className="rounded bg-white px-1.5 py-0.5 font-mono text-slate-900 ring-1 ring-slate-200">
                    Officer@123
                  </code>
                  ):
                </p>
                <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
                  <button
                    type="button"
                    onClick={() =>
                      applyDemoAccount("officer.vikram@municipality.gov")
                    }
                    className={`rounded-lg border px-3 py-2 text-left transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 ${email === "officer.vikram@municipality.gov"
                      ? "border-emerald-300 bg-emerald-50 text-emerald-900"
                      : "border-slate-200 bg-white text-slate-700 hover:bg-slate-100"
                      }`}
                  >
                    <div className="font-bold">Vikram Deshmukh</div>
                    <div className="font-mono text-[10px] text-slate-600">
                      ADMIN • All Wards
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      applyDemoAccount("collector.meera@municipality.gov")
                    }
                    className={`rounded-lg border px-3 py-2 text-left transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 ${email === "collector.meera@municipality.gov"
                      ? "border-emerald-300 bg-emerald-50 text-emerald-900"
                      : "border-slate-200 bg-white text-slate-700 hover:bg-slate-100"
                      }`}
                  >
                    <div className="font-bold">Meera Kulkarni</div>
                    <div className="font-mono text-[10px] text-slate-600">
                      TAX_COLLECTOR • Ward-07
                    </div>
                  </button>
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </main>
  );
}
