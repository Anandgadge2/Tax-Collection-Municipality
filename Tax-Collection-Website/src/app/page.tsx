"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import {
  ShieldCheck,
  ArrowRight,
  Lock,
  Eye,
  EyeOff,
  AlertCircle,
  Loader2,
} from "lucide-react";
import SkylineBackdrop from "@/components/SkylineBackdrop";

const LoginMatrixScene = dynamic(
  () => import("@/components/LoginMatrixScene"),
  {
    ssr: false,
    loading: () => (
      <div className="h-full w-full bg-gradient-to-br from-emerald-50/80 via-white/90 to-slate-50/80" />
    ),
  }
);

const DEMO_COLLECTORS = [
  {
    name: "Meera Kulkarni",
    email: "collector.meera@municipality.gov",
    wards: "Ward-07",
  },
  {
    name: "Rahul Verma",
    email: "collector.rahul@municipality.gov",
    wards: "Ward-01, Ward-02, Ward-04, Ward-05",
  },
];

const DEMO_WARD_USERS = [
  {
    name: "Rohan Sahoo",
    email: "user.rohan@municipality.gov",
    wards: "Ward-01, Ward-02",
  },
  {
    name: "Neha Mishra",
    email: "user.neha@municipality.gov",
    wards: "Ward-04, Ward-05",
  },
  {
    name: "Suman Jena",
    email: "user.suman@municipality.gov",
    wards: "Ward-07",
  },
];

export default function OfficerLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("officer.vikram@municipality.gov");
  const [password, setPassword] = useState("Officer@123");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loading) return;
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
    <main className="relative flex min-h-screen items-center overflow-x-clip bg-gradient-to-br from-emerald-50/60 via-slate-50 to-white text-slate-900">
      {/* Architectural Municipal Skyline Backdrop (rises above the 3D tile horizon) */}
      <SkylineBackdrop />

      {/* Full-Page Interactive 3D Ledger Matrix Background */}
      <div className="fixed inset-0 z-[1]">
        <LoginMatrixScene />
      </div>

      {/* Soft Light Readability Scrim (passes pointer events through to 3D canvas) */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-10 bg-gradient-to-br from-white/55 via-white/30 to-emerald-50/20"
      />

      <div className="pointer-events-none relative z-20 mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 sm:py-12 lg:px-8">
        <div className="grid items-center gap-8 lg:grid-cols-12 lg:gap-12">
          {/* Left Column: Clean Hero Copy over Full-Page 3D Background */}
          <motion.div
            initial={{ opacity: 0, x: -12 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.3 }}
            className="space-y-4 lg:col-span-7"
          >
            <h1 className="text-3xl font-bold tracking-tight text-slate-900 drop-shadow-[0_1px_1px_rgba(255,255,255,0.9)] sm:text-4xl lg:text-[46px] lg:leading-[1.12]">
              Municipal Revenue &amp;{" "}
              <span className="text-emerald-700">WhatsApp Citizen Sync</span>
            </h1>

            <p className="max-w-xl rounded-2xl bg-white/60 p-4 text-sm leading-relaxed text-slate-700 shadow-2xs backdrop-blur-xs sm:p-5 sm:text-base">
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
          </motion.div>

          {/* Right Column: Officer Login Card */}
          <motion.div
            initial={{ opacity: 0, x: 12 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.3, delay: 0.06 }}
            className="pointer-events-auto lg:col-span-5"
          >
            <div className="rounded-2xl border border-slate-200/90 bg-white/95 p-6 shadow-xl shadow-slate-900/10 backdrop-blur-md sm:p-8">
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
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-700 py-3 text-sm font-bold text-white shadow-xs transition hover:bg-emerald-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {loading && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
                  {loading
                    ? "Verifying Officer Credentials..."
                    : "Sign In to Officer Portal"}
                  {!loading && <ArrowRight className="h-4 w-4" aria-hidden="true" />}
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
                <div className="mt-3 space-y-2.5">
                  <button
                    type="button"
                    disabled={loading}
                    onClick={() =>
                      applyDemoAccount("officer.vikram@municipality.gov")
                    }
                    className={`w-full rounded-lg border px-3 py-2 text-left transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 disabled:cursor-not-allowed disabled:opacity-50 ${
                      email === "officer.vikram@municipality.gov"
                        ? "border-emerald-300 bg-emerald-50 text-emerald-900"
                        : "border-slate-200 bg-white text-slate-700 hover:bg-slate-100"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold">Vikram Deshmukh</span>
                      <span className="font-mono text-[10px] text-slate-600">
                        ADMIN • All Wards
                      </span>
                    </div>
                  </button>

                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    <div>
                      <label
                        htmlFor="demo-collector-select"
                        className="mb-1 block text-[10px] font-bold uppercase tracking-wider text-slate-600"
                      >
                        Tax Collectors
                      </label>
                      <select
                        id="demo-collector-select"
                        aria-label="Select demo tax collector account"
                        disabled={loading}
                        value={
                          DEMO_COLLECTORS.some((c) => c.email === email)
                            ? email
                            : ""
                        }
                        onChange={(e) => {
                          if (e.target.value) applyDemoAccount(e.target.value);
                        }}
                        className={`w-full rounded-lg border px-2.5 py-2 text-xs font-medium transition focus:border-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-600/20 disabled:cursor-not-allowed disabled:opacity-50 ${
                          DEMO_COLLECTORS.some((c) => c.email === email)
                            ? "border-emerald-300 bg-emerald-50 text-emerald-900"
                            : "border-slate-200 bg-white text-slate-700"
                        }`}
                      >
                        <option value="" disabled>
                          Select Tax Collector...
                        </option>
                        {DEMO_COLLECTORS.map((c) => (
                          <option key={c.email} value={c.email}>
                            {c.name} ({c.wards})
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label
                        htmlFor="demo-ward-user-select"
                        className="mb-1 block text-[10px] font-bold uppercase tracking-wider text-slate-600"
                      >
                        Ward Users
                      </label>
                      <select
                        id="demo-ward-user-select"
                        aria-label="Select demo ward user account"
                        disabled={loading}
                        value={
                          DEMO_WARD_USERS.some((u) => u.email === email)
                            ? email
                            : ""
                        }
                        onChange={(e) => {
                          if (e.target.value) applyDemoAccount(e.target.value);
                        }}
                        className={`w-full rounded-lg border px-2.5 py-2 text-xs font-medium transition focus:border-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-600/20 disabled:cursor-not-allowed disabled:opacity-50 ${
                          DEMO_WARD_USERS.some((u) => u.email === email)
                            ? "border-emerald-300 bg-emerald-50 text-emerald-900"
                            : "border-slate-200 bg-white text-slate-700"
                        }`}
                      >
                        <option value="" disabled>
                          Select Ward User...
                        </option>
                        {DEMO_WARD_USERS.map((u) => (
                          <option key={u.email} value={u.email}>
                            {u.name} ({u.wards})
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </main>
  );
}
