"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import {
  Building2,
  Store,
  MessageCircle,
  ShieldCheck,
  ArrowRight,
  Lock,
  Landmark,
} from "lucide-react";

export default function OfficerLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("officer.vikram@municipality.gov");
  const [password, setPassword] = useState("Officer@123");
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

  return (
    <main className="relative min-h-screen overflow-hidden bg-slate-50 text-slate-900">
      <div className="pointer-events-none absolute -left-32 -top-32 h-96 w-96 rounded-full bg-emerald-200/40 blur-3xl" />
      <div className="pointer-events-none absolute -right-32 top-1/3 h-96 w-96 rounded-full bg-sky-200/40 blur-3xl" />

      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <motion.header
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex flex-wrap items-center justify-between gap-4 pb-10"
        >
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-600 font-black text-white shadow-sm">
              CT
            </div>
            <div>
              <span className="text-lg font-bold tracking-tight text-slate-900">
                CivicTax — Municipal Command Center
              </span>
              <p className="text-xs text-slate-500">
                Authorized Municipality Officers Only • Citizen Pay via WhatsApp
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 rounded-full border border-amber-200 bg-amber-50 px-3.5 py-1.5 text-xs font-semibold text-amber-700">
            <Lock className="h-3.5 w-3.5" />
            Officers Only Portal
          </div>
        </motion.header>

        <div className="grid items-center gap-10 lg:grid-cols-12">
          {/* Left Hero + 3D Scene */}
          <motion.div
            initial={{ opacity: 0, x: -16 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.45 }}
            className="space-y-6 lg:col-span-7"
          >
            <div className="inline-flex items-center gap-2 rounded-full border border-sky-200 bg-sky-50 px-3 py-1 text-xs font-semibold text-sky-700">
              <Landmark className="h-3.5 w-3.5" />
              PostgreSQL ACID Ledger • React Query • JWT RBAC
            </div>

            <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl lg:text-5xl">
              Municipal Revenue &{" "}
              <span className="text-emerald-600">WhatsApp Tax Sync</span>
            </h1>

            <p className="max-w-2xl text-base text-slate-600">
              <strong>Citizens interact exclusively via WhatsApp</strong> to
              check Property Tax, Shop Rent Tax, Water, and Trade License dues
              and pay using <strong>View & Pay</strong>.{" "}
              <strong>Municipality Officers</strong> monitor every property
              detail, tax status, receipt, invoice, and acknowledgement here in
              real time.
            </p>

            <div className="grid grid-cols-1 gap-3 text-xs sm:grid-cols-3">
              <div className="rounded-xl border border-slate-200 bg-white p-3.5 shadow-xs">
                <Building2 className="mb-1.5 h-4 w-4 text-sky-600" />
                <div className="font-semibold text-slate-900">
                  Property Registry
                </div>
                <div className="text-slate-500">Parcel, Ward, Area & Owner</div>
              </div>
              <div className="rounded-xl border border-slate-200 bg-white p-3.5 shadow-xs">
                <Store className="mb-1.5 h-4 w-4 text-amber-600" />
                <div className="font-semibold text-slate-900">
                  Shop Rent & Taxes
                </div>
                <div className="text-slate-500">Status, Penalty & Arrears</div>
              </div>
              <div className="rounded-xl border border-slate-200 bg-white p-3.5 shadow-xs">
                <MessageCircle className="mb-1.5 h-4 w-4 text-emerald-600" />
                <div className="font-semibold text-slate-900">
                  WhatsApp Sync
                </div>
                <div className="text-slate-500">Live Invoices & Receipts</div>
              </div>
            </div>
          </motion.div>

          {/* Right Officer Login Card */}
          <motion.div
            initial={{ opacity: 0, x: 16 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.45, delay: 0.1 }}
            className="lg:col-span-5"
          >
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xl shadow-slate-200/60 sm:p-8">
              <div className="mb-6 flex items-center gap-3 border-b border-slate-100 pb-4">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                  <Lock className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="text-lg font-bold text-slate-900">
                    Municipality Officer Login
                  </h2>
                  <p className="text-xs text-slate-500">
                    Restricted to authorized municipal staff
                  </p>
                </div>
              </div>

              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Official Municipal Email
                  </label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Password
                  </label>
                  <input
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                  />
                </div>

                {error && (
                  <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-medium text-rose-700">
                    {error}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={loading}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-emerald-700 disabled:opacity-50"
                >
                  {loading
                    ? "Verifying Officer JWT..."
                    : "Sign In to Officer Portal"}
                  <ArrowRight className="h-4 w-4" />
                </button>
              </form>

              <div className="mt-5 rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-xs text-slate-600">
                <div className="flex items-center gap-1.5 font-semibold text-emerald-700">
                  <ShieldCheck className="h-4 w-4" />
                  Demo Officer Credentials
                </div>
                <p className="mt-1 leading-relaxed">
                  Admin Officer:{" "}
                  <code className="rounded bg-white px-1 py-0.5 text-slate-900">
                    officer.vikram@municipality.gov
                  </code>
                  <br />
                  Collector:{" "}
                  <code className="rounded bg-white px-1 py-0.5 text-slate-900">
                    collector.meera@municipality.gov
                  </code>
                  <br />
                  Password:{" "}
                  <code className="rounded bg-white px-1 py-0.5 text-slate-900">
                    Officer@123
                  </code>
                </p>
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </main>
  );
}
