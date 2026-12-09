"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import LoginThreeBackground from "@/components/LoginThreeBackground";
import { motion } from "framer-motion";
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
} from "lucide-react";

export default function OfficerLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("officer.vikram@municipality.gov");
  const [password, setPassword] = useState("Officer@123");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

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

  const handleCardMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty("--mouse-x", `${e.clientX - rect.left}px`);
    e.currentTarget.style.setProperty("--mouse-y", `${e.clientY - rect.top}px`);
  };

  return (
    <main className="relative min-h-screen overflow-hidden bg-slate-50/90 text-slate-900">
      <LoginThreeBackground />
      {/* Subtle Swiss Architectural Grid Accent */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 z-0 h-72 bg-gradient-to-b from-emerald-50/70 via-slate-50/40 to-transparent"
      />

      <div className="relative z-10 mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8 lg:py-10">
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

            {/* 3 Capability Cards */}
            <div className="grid grid-cols-1 gap-3 text-xs sm:grid-cols-3">
              <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-2xs">
                <div className="mb-2 inline-flex h-8 w-8 items-center justify-center rounded-lg bg-blue-50 text-blue-700">
                  <Building2 className="h-4 w-4" aria-hidden="true" />
                </div>
                <div className="font-bold text-slate-900">
                  Property &amp; Shop Ledger
                </div>
                <div className="mt-0.5 text-slate-600">
                  Update assessments, penalties &amp; ward status
                </div>
              </div>

              <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-2xs">
                <div className="mb-2 inline-flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700">
                  <MessageCircle className="h-4 w-4" aria-hidden="true" />
                </div>
                <div className="font-bold text-slate-900">
                  WhatsApp Citizen Pay
                </div>
                <div className="mt-0.5 text-slate-600">
                  Instant View &amp; Pay sync with official receipts
                </div>
              </div>

              <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-2xs">
                <div className="mb-2 inline-flex h-8 w-8 items-center justify-center rounded-lg bg-amber-50 text-amber-700">
                  <Store className="h-4 w-4" aria-hidden="true" />
                </div>
                <div className="font-bold text-slate-900">
                  Receipts &amp; Cloudinary
                </div>
                <div className="mt-0.5 text-slate-600">
                  Immutable INV/RCP/ACK &amp; deed vault
                </div>
              </div>
            </div>
          </motion.div>

          {/* Right Column: Officer Login Card */}
          <motion.div
            initial={{ opacity: 0, x: 12 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.3, delay: 0.06 }}
            className="lg:col-span-5"
          >
            <div
              onMouseMove={handleCardMouseMove}
              className="rounded-2xl border border-white/80 bg-white/85 p-6 shadow-xl shadow-slate-900/5 backdrop-blur-xl transition-shadow duration-200 hover:shadow-2xl hover:shadow-emerald-950/10 sm:p-8"
              style={{
                backgroundImage:
                  "radial-gradient(420px circle at var(--mouse-x, -200px) var(--mouse-y, -200px), rgba(5, 150, 105, 0.06), transparent 60%)",
              }}
            >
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
                    className={`rounded-lg border px-3 py-2 text-left transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 ${
                      email === "officer.vikram@municipality.gov"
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
                    className={`rounded-lg border px-3 py-2 text-left transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 ${
                      email === "collector.meera@municipality.gov"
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
