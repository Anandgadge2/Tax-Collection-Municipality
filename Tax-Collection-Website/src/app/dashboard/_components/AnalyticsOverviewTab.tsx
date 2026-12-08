"use client";

import {
  ArrowRight,
  Landmark,
  MessageCircle,
  TrendingUp,
  CheckCircle2,
  Clock,
  AlertTriangle,
} from "lucide-react";
import AnalyticsPieChart from "@/components/AnalyticsPieChart";
import CivicScene3D from "@/components/CivicScene3D";
import { AnalyticsData, TaxRecordItem } from "../types";

interface AnalyticsOverviewTabProps {
  analytics: AnalyticsData | undefined;
  taxes: TaxRecordItem[];
  onOpenTaxes: () => void;
  onOpenWhatsAppInbox: () => void;
  onCollect: (taxRecordId: string) => void;
  collectPending: boolean;
}

const LABEL_MAP: Record<string, string> = {
  PROPERTY_TAX: "Property Tax",
  SHOP_RENT_TAX: "Shop Rent Tax",
  WATER_TAX: "Water & Sanitation Tax",
  TRADE_LICENSE: "Trade License Fee",
};

export default function AnalyticsOverviewTab({
  analytics,
  taxes,
  onOpenTaxes,
  onOpenWhatsAppInbox,
  onCollect,
  collectPending,
}: AnalyticsOverviewTabProps) {
  if (!analytics) {
    return (
      <div className="grid gap-5 lg:grid-cols-2">
        <div className="h-64 animate-pulse rounded-2xl bg-slate-200" />
        <div className="h-64 animate-pulse rounded-2xl bg-slate-200" />
      </div>
    );
  }

  const propCat = analytics.categories.find(
    (c) => c.category === "PROPERTY_TAX"
  );
  const shopCat = analytics.categories.find(
    (c) => c.category === "SHOP_RENT_TAX"
  );
  const waterCat = analytics.categories.find((c) => c.category === "WATER_TAX");
  const tradeCat = analytics.categories.find(
    (c) => c.category === "TRADE_LICENSE"
  );

  const sceneBlocks = analytics.categories.map((cat) => {
    const hasOverdue = taxes.some(
      (t) => t.category === cat.category && t.status === "OVERDUE"
    );
    const status =
      cat.due === 0 && cat.collected > 0
        ? "PAID"
        : hasOverdue
        ? "OVERDUE"
        : "PENDING";
    return { category: cat.category, status };
  });

  return (
    <div className="space-y-6">
      {/* Header Row */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-bold text-slate-900">
            Revenue Analytics &amp; Collector Review
          </h2>
          <p className="text-xs text-slate-600">
            Real-time breakdown across Citizen WhatsApp settlements, Officer
            Counter collections, ward performance, and active enquiries.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onOpenWhatsAppInbox}
            className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs font-semibold text-emerald-800 transition hover:bg-emerald-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600"
          >
            <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
            <span>
              WhatsApp Inbox ({analytics.overview.openEnquiriesCount} open)
            </span>
          </button>

          <button
            type="button"
            onClick={onOpenTaxes}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 shadow-2xs transition hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600"
          >
            <span>Open Tax Assessments</span>
            <ArrowRight
              className="h-3.5 w-3.5 text-emerald-700"
              aria-hidden="true"
            />
          </button>
        </div>
      </div>

      {/* Collection Rate & Category Breakdown */}
      <div className="grid gap-5 lg:grid-cols-12">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs lg:col-span-5">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Overall Collection Rate
              </p>
              <h3 className="mt-1 text-3xl font-bold text-slate-900 tabular-nums">
                {analytics.overview.collectionRate}%
              </h3>
            </div>
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-700">
              <TrendingUp className="h-6 w-6" aria-hidden="true" />
            </div>
          </div>

          <div
            role="progressbar"
            aria-valuenow={analytics.overview.collectionRate}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label="Overall municipal tax collection rate"
            className="mt-4 h-3 w-full overflow-hidden rounded-full bg-slate-100"
          >
            <div
              className="h-full rounded-full bg-emerald-600 transition-all duration-500"
              style={{
                width: `${analytics.overview.collectionRate}%`,
              }}
            />
          </div>

          <div className="mt-5 grid grid-cols-2 gap-3 text-xs">
            <div className="rounded-xl border border-slate-200/80 bg-slate-50 p-3">
              <div className="text-slate-600">Total Billed</div>
              <div className="mt-0.5 font-mono text-sm font-bold text-slate-900 tabular-nums">
                ₹{analytics.overview.totalBilled.toLocaleString("en-IN")}
              </div>
            </div>
            <div className="rounded-xl border border-amber-200/80 bg-amber-50/70 p-3">
              <div className="text-amber-800">Overdue Arrears</div>
              <div className="mt-0.5 font-mono text-sm font-bold text-amber-900 tabular-nums">
                ₹{analytics.overview.totalOverdue.toLocaleString("en-IN")}
              </div>
            </div>
          </div>

          {/* Channel Split */}
          <div className="mt-5 space-y-2.5 border-t border-slate-100 pt-4 text-xs">
            <p className="font-semibold text-slate-800">
              Channel Split (Citizen WhatsApp vs. Officer Counter)
            </p>
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 font-medium text-emerald-800">
                <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
                WhatsApp Citizen Pay ({analytics.channels.whatsapp.count} txns)
              </span>
              <span className="font-mono font-bold text-slate-900 tabular-nums">
                ₹{analytics.channels.whatsapp.amount.toLocaleString("en-IN")}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 font-medium text-blue-800">
                <Landmark className="h-3.5 w-3.5" aria-hidden="true" />
                Officer Counter ({analytics.channels.counter.count} txns)
              </span>
              <span className="font-mono font-bold text-slate-900 tabular-nums">
                ₹{analytics.channels.counter.amount.toLocaleString("en-IN")}
              </span>
            </div>
          </div>
        </div>

        {/* Revenue by Tax Category */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs lg:col-span-7">
          <h3 className="text-sm font-bold text-slate-900">
            Revenue by Tax Category (Collected vs. Due)
          </h3>
          <p className="mt-0.5 text-xs text-slate-600">
            Recovery progress across Property Tax, Shop Rent Tax, Water, and
            Trade Licenses.
          </p>

          <div className="mt-5 space-y-4">
            {analytics.categories.map((cat) => {
              const total = cat.collected + cat.due;
              const pct =
                total > 0 ? Math.round((cat.collected / total) * 100) : 0;
              return (
                <div key={cat.category} className="space-y-1.5">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="font-semibold text-slate-800">
                      {LABEL_MAP[cat.category] || cat.category}{" "}
                      <span className="font-normal text-slate-500">
                        ({cat.count} bills)
                      </span>
                    </span>
                    <span className="font-mono text-slate-600 tabular-nums">
                      <strong className="text-emerald-700">
                        ₹{cat.collected.toLocaleString("en-IN")}
                      </strong>{" "}
                      / ₹{total.toLocaleString("en-IN")} ({pct}%)
                    </span>
                  </div>
                  <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full bg-emerald-600 transition-all duration-500"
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
          title="Tax Distribution by Category"
          subtitle="Total billed share across Property, Shop Rent, Water & Trade License"
          centerLabel="Total Billed"
          centerValue={`₹${analytics.overview.totalBilled.toLocaleString(
            "en-IN"
          )}`}
          slices={[
            {
              label: "Property Tax",
              value: (propCat?.collected ?? 0) + (propCat?.due ?? 0),
              color: "#1d4ed8",
            },
            {
              label: "Shop Rent Tax",
              value: (shopCat?.collected ?? 0) + (shopCat?.due ?? 0),
              color: "#d97706",
            },
            {
              label: "Water & Sanitation",
              value: (waterCat?.collected ?? 0) + (waterCat?.due ?? 0),
              color: "#0891b2",
            },
            {
              label: "Trade License",
              value: (tradeCat?.collected ?? 0) + (tradeCat?.due ?? 0),
              color: "#047857",
            },
          ]}
        />

        <AnalyticsPieChart
          title="Collection Status & Channel Split"
          subtitle="WhatsApp Citizen Pay vs. Officer Counter against Pending & Overdue dues"
          centerLabel="Collected"
          centerValue={`${analytics.overview.collectionRate}%`}
          slices={[
            {
              label: "Paid via WhatsApp",
              value: analytics.channels.whatsapp.amount,
              color: "#059669",
            },
            {
              label: "Paid at Counter",
              value: analytics.channels.counter.amount,
              color: "#1d4ed8",
            },
            {
              label: "Pending Dues",
              value: analytics.overview.totalPending,
              color: "#38bdf8",
            },
            {
              label: "Overdue Arrears",
              value: analytics.overview.totalOverdue,
              color: "#d97706",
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
                <th className="px-3 py-2.5 font-semibold">Collected</th>
                <th className="px-3 py-2.5 font-semibold">Due</th>
                <th className="px-3 py-2.5 font-semibold">Rate</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {analytics.wards.map((w) => {
                const wTotal = w.collected + w.due;
                const wPct =
                  wTotal > 0 ? Math.round((w.collected / wTotal) * 100) : 0;
                return (
                  <tr key={w.wardNo} className="hover:bg-slate-50">
                    <td className="px-3 py-2.5 font-semibold text-slate-900">
                      {w.wardNo}
                    </td>
                    <td className="px-3 py-2.5 text-slate-600 tabular-nums">
                      {w.propertiesCount}
                    </td>
                    <td className="px-3 py-2.5 font-mono font-semibold text-emerald-700 tabular-nums">
                      ₹{w.collected.toLocaleString("en-IN")}
                    </td>
                    <td className="px-3 py-2.5 font-mono font-semibold text-amber-800 tabular-nums">
                      ₹{w.due.toLocaleString("en-IN")}
                    </td>
                    <td className="px-3 py-2.5 font-mono font-bold text-slate-800 tabular-nums">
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
            Priority Follow-Up Accounts (Overdue &amp; High Value)
          </h3>
          {analytics.priorityFollowUps.length === 0 ? (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-6 text-center text-xs font-medium text-emerald-800">
              All municipal tax assessments are settled!
            </div>
          ) : (
            <div className="space-y-2.5">
              {analytics.priorityFollowUps.map((item) => (
                <div
                  key={item.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200/80 bg-slate-50/70 p-3 text-xs"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-slate-900">
                        {item.citizenName}
                      </span>
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                          item.status === "OVERDUE"
                            ? "border border-amber-200 bg-amber-50 text-amber-800"
                            : "border border-sky-200 bg-sky-50 text-sky-800"
                        }`}
                      >
                        {item.status === "OVERDUE" ? (
                          <AlertTriangle
                            className="h-2.5 w-2.5"
                            aria-hidden="true"
                          />
                        ) : (
                          <Clock className="h-2.5 w-2.5" aria-hidden="true" />
                        )}
                        {item.status}
                      </span>
                    </div>
                    <div className="mt-0.5 font-mono text-[11px] text-slate-600">
                      {item.parcelOrShopNo} ({item.wardNo}) •{" "}
                      {item.citizenPhone}
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <span className="font-mono font-bold text-slate-900 tabular-nums">
                      ₹{item.totalAmount.toLocaleString("en-IN")}
                    </span>
                    <button
                      type="button"
                      onClick={() => onCollect(item.id)}
                      disabled={collectPending}
                      className="rounded-lg bg-slate-900 px-2.5 py-1.5 text-[11px] font-semibold text-white transition hover:bg-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 disabled:opacity-50"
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

      {/* 3D District Status Card */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-bold text-slate-900">
              3D Tax Category Settlement Overview
            </h3>
            <p className="text-xs text-slate-600">
              Live Three.js district blocks colored by real-time PostgreSQL
              settlement state
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold">
            <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-emerald-800">
              <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
              Settled
            </span>
            <span className="inline-flex items-center gap-1 rounded-full border border-sky-200 bg-sky-50 px-2.5 py-0.5 text-sky-800">
              <Clock className="h-3 w-3" aria-hidden="true" />
              Pending
            </span>
            <span className="inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-amber-800">
              <AlertTriangle className="h-3 w-3" aria-hidden="true" />
              Overdue
            </span>
          </div>
        </div>
        <CivicScene3D taxes={sceneBlocks} compact />
      </div>
    </div>
  );
}
