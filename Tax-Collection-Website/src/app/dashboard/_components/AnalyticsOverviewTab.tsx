"use client";

import {
  ArrowRight,
  ArrowUpRight,
  Landmark,
  MessageCircle,
  TrendingUp,
  Clock,
  AlertTriangle,
  BellRing,
} from "lucide-react";
import AnalyticsPieChart from "@/components/AnalyticsPieChart";
import { AnalyticsData, TaxRecordItem } from "../types";
import { DASHBOARD_TEXT, DashboardLang } from "@/lib/dashboard-i18n";
import { localizedCategoryLabel } from "@/lib/whatsapp-i18n";
import { AnalyticsSkeleton } from "@/components/Skeleton";

export interface TaxDrillDownFilters {
  category?: string;
  status?: string;
  search?: string;
}

interface AnalyticsOverviewTabProps {
  analytics: AnalyticsData | undefined;
  taxes: TaxRecordItem[];
  lang?: DashboardLang;
  onOpenTaxes: () => void;
  onDrillDownTaxes?: (filters: TaxDrillDownFilters) => void;
  onCollect: (taxRecordId: string) => void;
  collectPending: boolean;
  onSendReminder?: (taxRecordId: string, citizenPhone: string) => void;
  onBroadcastOverdue?: () => void;
  reminderPendingId?: string | null;
  broadcastPending?: boolean;
}

const LABEL_MAP: Record<string, string> = {
  PROPERTY_TAX: "Property Tax",
  SHOP_RENT_TAX: "Shop Rent Tax",
  WATER_TAX: "Water & Sanitation Tax",
  TRADE_LICENSE: "Trade License Fee",
};

export default function AnalyticsOverviewTab({
  analytics,
  lang = "en",
  onOpenTaxes,
  onDrillDownTaxes,
  onCollect,
  collectPending,
  onSendReminder,
  onBroadcastOverdue,
  reminderPendingId,
  broadcastPending,
}: AnalyticsOverviewTabProps) {
  const a = DASHBOARD_TEXT[lang].analytics;
  if (!analytics) {
    return <AnalyticsSkeleton />;
  }

  const drillDown = (filters: TaxDrillDownFilters) => {
    if (onDrillDownTaxes) {
      onDrillDownTaxes(filters);
    } else {
      onOpenTaxes();
    }
  };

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

  return (
    <div className="space-y-5">
      {/* Header Row */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-base font-bold tracking-tight text-slate-950">
            {a.title}
          </h2>
          <p className="hidden text-xs text-slate-600 md:block">
            {a.subtitle}
          </p>
        </div>

        <button
          type="button"
          onClick={onOpenTaxes}
          className="inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 text-xs font-semibold text-slate-900 shadow-2xs transition hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 sm:w-auto"
        >
          <span className="truncate">{a.openTaxAssessments}</span>
          <ArrowRight
            className="h-3.5 w-3.5 shrink-0 text-emerald-700"
            aria-hidden="true"
          />
        </button>
      </div>

      {/* Row 1: High-Contrast Collection Rate & Category Recovery Grid */}
      <div className="grid gap-4 lg:grid-cols-12">
        {/* Left: Collection Rate + Exact Ledger Split + Channel Split */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs lg:col-span-5">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-600">
                {a.overallCollectionRate}
              </p>
              <h3 className="mt-1 font-mono text-3xl font-bold text-slate-950 tabular-nums">
                {analytics.overview.collectionRate}%
              </h3>
            </div>
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-emerald-200 bg-emerald-50 text-emerald-700">
              <TrendingUp className="h-5 w-5" aria-hidden="true" />
            </div>
          </div>

          <div
            role="progressbar"
            aria-valuenow={analytics.overview.collectionRate}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label="Overall municipal tax collection rate"
            className="mt-3.5 h-2.5 w-full overflow-hidden rounded-full bg-slate-200"
          >
            <div
              className="h-full rounded-full bg-emerald-700 transition-all duration-500"
              style={{
                width: `${analytics.overview.collectionRate}%`,
              }}
            />
          </div>

          {/* 2x2 Exact Ledger Grid with Fast Status Drill-Downs */}
          <div className="mt-4 grid grid-cols-2 gap-2.5 text-xs">
            <button
              type="button"
              onClick={onOpenTaxes}
              className="group rounded-xl border border-slate-200 bg-slate-50 p-3 text-left transition hover:border-slate-300 hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600"
            >
              <div className="flex items-center justify-between text-[11px] font-semibold text-slate-600">
                <span>{a.totalBilled}</span>
                <ArrowUpRight className="h-3.5 w-3.5 text-slate-400 transition group-hover:text-slate-700" aria-hidden="true" />
              </div>
              <div className="mt-1 font-mono text-sm font-bold text-slate-950 tabular-nums">
                ₹{analytics.overview.totalBilled.toLocaleString("en-IN")}
              </div>
            </button>

            <button
              type="button"
              onClick={() => drillDown({ status: "PAID" })}
              className="group rounded-xl border border-emerald-200 bg-emerald-50/70 p-3 text-left transition hover:border-emerald-300 hover:bg-emerald-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600"
            >
              <div className="flex items-center justify-between text-[11px] font-semibold text-emerald-900">
                <span>{a.collected}</span>
                <ArrowUpRight className="h-3.5 w-3.5 text-emerald-700" aria-hidden="true" />
              </div>
              <div className="mt-1 font-mono text-sm font-bold text-emerald-900 tabular-nums">
                ₹{analytics.overview.totalCollected.toLocaleString("en-IN")}
              </div>
            </button>

            <button
              type="button"
              onClick={() => drillDown({ status: "PENDING" })}
              className="group rounded-xl border border-sky-200 bg-sky-50/70 p-3 text-left transition hover:border-sky-300 hover:bg-sky-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600"
            >
              <div className="flex items-center justify-between text-[11px] font-semibold text-sky-900">
                <span>{a.pendingDues}</span>
                <ArrowUpRight className="h-3.5 w-3.5 text-sky-700" aria-hidden="true" />
              </div>
              <div className="mt-1 font-mono text-sm font-bold text-sky-950 tabular-nums">
                ₹{analytics.overview.totalPending.toLocaleString("en-IN")}
              </div>
            </button>

            <button
              type="button"
              onClick={() => drillDown({ status: "OVERDUE" })}
              className="group rounded-xl border border-amber-300 bg-amber-50 p-3 text-left transition hover:border-amber-400 hover:bg-amber-100/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600"
            >
              <div className="flex items-center justify-between text-[11px] font-semibold text-amber-900">
                <span>{a.overdueArrears}</span>
                <ArrowUpRight className="h-3.5 w-3.5 text-amber-800" aria-hidden="true" />
              </div>
              <div className="mt-1 font-mono text-sm font-bold text-amber-950 tabular-nums">
                ₹{analytics.overview.totalOverdue.toLocaleString("en-IN")}
              </div>
            </button>
          </div>

          {/* Channel Split */}
          <div className="mt-4 space-y-2 border-t border-slate-200 pt-3.5 text-xs">
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-600">
              {a.channelSplit}
            </p>
            <div className="flex items-center justify-between rounded-lg bg-slate-50 px-2.5 py-1.5">
              <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-900">
                <MessageCircle className="h-3.5 w-3.5 text-emerald-700" aria-hidden="true" />
                {a.whatsappCitizenPay} ({analytics.channels.whatsapp.count} {a.txnsWord})
              </span>
              <span className="font-mono font-bold text-slate-950 tabular-nums">
                ₹{analytics.channels.whatsapp.amount.toLocaleString("en-IN")}
              </span>
            </div>
            <div className="flex items-center justify-between rounded-lg bg-slate-50 px-2.5 py-1.5">
              <span className="inline-flex items-center gap-1.5 font-semibold text-blue-900">
                <Landmark className="h-3.5 w-3.5 text-blue-700" aria-hidden="true" />
                {a.officerCounter} ({analytics.channels.counter.count} {a.txnsWord})
              </span>
              <span className="font-mono font-bold text-slate-950 tabular-nums">
                ₹{analytics.channels.counter.amount.toLocaleString("en-IN")}
              </span>
            </div>
          </div>
        </div>

        {/* Right: Revenue by Tax Category with Fast Category Drill-Down */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs lg:col-span-7">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold text-slate-950">
                {a.revenueByCategory}
              </h3>
              <p className="mt-0.5 text-xs text-slate-600">
                {a.revenueByCategorySub}
              </p>
            </div>
            <span className="rounded-full border border-slate-200 bg-slate-100 px-2.5 py-0.5 font-mono text-[10px] font-bold text-slate-700 tabular-nums">
              {analytics.overview.totalAssessments} {a.billsWord}
            </span>
          </div>

          <div className="mt-4 space-y-2.5">
            {analytics.categories.map((cat) => {
              const total = cat.collected + cat.due;
              const pct =
                total > 0 ? Math.round((cat.collected / total) * 100) : 0;
              return (
                <button
                  key={cat.category}
                  type="button"
                  onClick={() => drillDown({ category: cat.category })}
                  className="group block w-full rounded-xl border border-slate-200/80 bg-slate-50/70 p-3 text-left transition hover:border-emerald-300 hover:bg-emerald-50/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="inline-flex items-center gap-1.5 font-bold text-slate-900">
                      <span>{localizedCategoryLabel(cat.category, lang)}</span>
                      <span className="font-mono text-[11px] font-medium text-slate-600">
                        ({cat.count})
                      </span>
                      <ArrowUpRight
                        className="h-3.5 w-3.5 text-slate-400 transition group-hover:text-emerald-700"
                        aria-hidden="true"
                      />
                    </span>
                    <span className="font-mono text-slate-700 tabular-nums">
                      <strong className="text-emerald-800">
                        ₹{cat.collected.toLocaleString("en-IN")}
                      </strong>{" "}
                      / ₹{total.toLocaleString("en-IN")}{" "}
                      <span className="ml-1 rounded bg-white px-1.5 py-0.5 text-[11px] font-bold text-slate-900 ring-1 ring-slate-200">
                        {pct}%
                      </span>
                    </span>
                  </div>
                  <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-200">
                    <div
                      className="h-full rounded-full bg-emerald-700 transition-all duration-500"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Row 2: Pie Diagrams */}
      <div className="grid gap-4 lg:grid-cols-2">
        <AnalyticsPieChart
          title={a.taxDistByCategory}
          subtitle={a.taxDistByCategorySub}
          centerLabel={a.totalBilled}
          centerValue={`₹${analytics.overview.totalBilled.toLocaleString(
            "en-IN"
          )}`}
          slices={[
            {
              label: localizedCategoryLabel("PROPERTY_TAX", lang),
              value: (propCat?.collected ?? 0) + (propCat?.due ?? 0),
              color: "#1d4ed8",
            },
            {
              label: localizedCategoryLabel("SHOP_RENT_TAX", lang),
              value: (shopCat?.collected ?? 0) + (shopCat?.due ?? 0),
              color: "#d97706",
            },
            {
              label: localizedCategoryLabel("WATER_TAX", lang),
              value: (waterCat?.collected ?? 0) + (waterCat?.due ?? 0),
              color: "#0891b2",
            },
            {
              label: localizedCategoryLabel("TRADE_LICENSE", lang),
              value: (tradeCat?.collected ?? 0) + (tradeCat?.due ?? 0),
              color: "#047857",
            },
          ]}
        />

        <AnalyticsPieChart
          title={a.statusChannelSplit}
          subtitle={a.statusChannelSplitSub}
          centerLabel={a.collected}
          centerValue={`${analytics.overview.collectionRate}%`}
          slices={[
            {
              label: a.paidViaWhatsapp,
              value: analytics.channels.whatsapp.amount,
              color: "#059669",
            },
            {
              label: a.paidAtCounter,
              value: analytics.channels.counter.amount,
              color: "#1d4ed8",
            },
            {
              label: a.pendingDues,
              value: analytics.overview.totalPending,
              color: "#0284c7",
            },
            {
              label: a.overdueArrears,
              value: analytics.overview.totalOverdue,
              color: "#d97706",
            },
          ]}
        />
      </div>

      {/* Row 3: Ward Performance & Priority Overdue Follow-Ups */}
      <div className="grid gap-4 lg:grid-cols-12">
        {/* Ward-Wise Breakdown with Fast Ward Drill-Down */}
        <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white p-5 shadow-xs lg:col-span-6">
          <div className="mb-3 flex items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold text-slate-950">
                {a.wardSummary}
              </h3>
              <p className="text-[11px] text-slate-600">
                {a.wardSummarySub}
              </p>
            </div>
            <span className="rounded-full border border-slate-200 bg-slate-100 px-2.5 py-0.5 font-mono text-[10px] font-bold text-slate-700 tabular-nums">
              {analytics.wards.length} {a.wardCol.toLowerCase()}
            </span>
          </div>
          <table className="w-full text-left text-xs">
            <thead className="border-y border-slate-200 bg-slate-100/80 text-slate-700">
              <tr>
                <th className="px-3 py-2.5 font-bold">{a.wardCol}</th>
                <th className="px-3 py-2.5 font-bold">{a.unitsCol}</th>
                <th className="px-3 py-2.5 font-bold">{a.collectedCol}</th>
                <th className="px-3 py-2.5 font-bold">{a.dueCol}</th>
                <th className="px-3 py-2.5 text-right font-bold">{a.rateCol}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200/70">
              {analytics.wards.map((w) => {
                const wTotal = w.collected + w.due;
                const wPct =
                  wTotal > 0 ? Math.round((w.collected / wTotal) * 100) : 0;
                return (
                  <tr
                    key={w.wardNo}
                    onClick={() => drillDown({ search: w.wardNo })}
                    className="cursor-pointer transition hover:bg-emerald-50/50"
                  >
                    <td className="px-3 py-2.5 font-bold text-slate-950">
                      <span className="inline-flex items-center gap-1.5">
                        <span>{w.wardNo}</span>
                        {w.overdueCount > 0 && (
                          <span className="rounded bg-amber-100 px-1.5 py-0.5 font-mono text-[10px] font-bold text-amber-900">
                            {w.overdueCount} {a.overdueTag}
                          </span>
                        )}
                      </span>
                    </td>
                    <td className="px-3 py-2.5 font-mono text-slate-700 tabular-nums">
                      {w.propertiesCount}
                    </td>
                    <td className="px-3 py-2.5 font-mono font-bold text-emerald-800 tabular-nums">
                      ₹{w.collected.toLocaleString("en-IN")}
                    </td>
                    <td className="px-3 py-2.5 font-mono font-bold text-amber-900 tabular-nums">
                      ₹{w.due.toLocaleString("en-IN")}
                    </td>
                    <td className="px-3 py-2.5 text-right font-mono font-bold text-slate-950 tabular-nums">
                      {wPct}%
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Priority Overdue & Pending Follow-up with Drill-Down + Quick Collect */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs lg:col-span-6">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold text-slate-950">
                {a.priorityTitle}
              </h3>
              <p className="text-[11px] text-slate-600">
                {a.prioritySub}
              </p>
            </div>
            <div className="flex items-center gap-2">
              {onBroadcastOverdue &&
                analytics.priorityFollowUps.some(
                  (f) => f.status === "OVERDUE"
                ) && (
                  <button
                    type="button"
                    onClick={onBroadcastOverdue}
                    disabled={broadcastPending}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-amber-300 bg-amber-50 px-2.5 py-1 text-[11px] font-bold text-amber-900 transition hover:bg-amber-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 disabled:opacity-50"
                  >
                    <BellRing className="h-3 w-3 shrink-0" aria-hidden="true" />
                    <span>
                      {broadcastPending
                        ? a.broadcasting
                        : a.broadcastOverdue}
                    </span>
                  </button>
                )}
              <span className="rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 font-mono text-[10px] font-bold text-amber-900 tabular-nums">
                {analytics.priorityFollowUps.length} {a.priorityWord}
              </span>
            </div>
          </div>

          {analytics.priorityFollowUps.length === 0 ? (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-6 text-center text-xs font-semibold text-emerald-900">
              {a.allSettled}
            </div>
          ) : (
            <div className="space-y-2.5">
              {analytics.priorityFollowUps.map((item) => (
                <div
                  key={item.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-bold text-slate-950">
                        {item.citizenName}
                      </span>
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                          item.status === "OVERDUE"
                            ? "border border-amber-300 bg-amber-100 text-amber-950"
                            : "border border-sky-300 bg-sky-100 text-sky-950"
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
                    <div className="mt-0.5 font-mono text-[11px] text-slate-700">
                      {item.parcelOrShopNo} ({item.wardNo}) •{" "}
                      {item.citizenPhone}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-sm font-bold text-slate-950 tabular-nums">
                      ₹{item.totalAmount.toLocaleString("en-IN")}
                    </span>
                    {onSendReminder && (
                      <button
                        type="button"
                        onClick={() =>
                          onSendReminder(item.id, item.citizenPhone)
                        }
                        disabled={reminderPendingId === item.id}
                        title="Push official reminder to citizen's WhatsApp chat"
                        className="inline-flex items-center gap-1 rounded-lg border border-emerald-300 bg-emerald-50 px-2.5 py-1.5 text-[11px] font-semibold text-emerald-800 transition hover:bg-emerald-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 disabled:opacity-50"
                      >
                        <BellRing
                          className="h-3 w-3 shrink-0"
                          aria-hidden="true"
                        />
                        <span>
                          {reminderPendingId === item.id
                            ? a.sending
                            : a.sendReminder}
                        </span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => drillDown({ search: item.assessmentId })}
                      title="Inspect in Tax Assessments"
                      className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-slate-800 transition hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600"
                    >
                      {a.inspect}
                    </button>
                    <button
                      type="button"
                      onClick={() => onCollect(item.id)}
                      disabled={collectPending}
                      className="rounded-lg bg-slate-950 px-2.5 py-1.5 text-[11px] font-semibold text-white transition hover:bg-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 disabled:opacity-50"
                    >
                      {a.collect}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
