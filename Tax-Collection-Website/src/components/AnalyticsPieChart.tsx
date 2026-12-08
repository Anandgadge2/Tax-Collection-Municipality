"use client";

import { useState } from "react";

export interface PieSlice {
  label: string;
  value: number;
  color: string;
}

interface AnalyticsPieChartProps {
  title: string;
  subtitle?: string;
  slices: PieSlice[];
  centerLabel?: string;
  centerValue?: string;
}

export default function AnalyticsPieChart({
  title,
  subtitle,
  slices,
  centerLabel,
  centerValue,
}: AnalyticsPieChartProps) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const nonZero = slices.filter((s) => s.value > 0);
  const total = nonZero.reduce((acc, s) => acc + s.value, 0);

  const radius = 72;
  const circumference = 2 * Math.PI * radius;

  let cumulativePercent = 0;

  return (
    <section
      aria-label={title}
      className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs transition-shadow hover:shadow-sm"
    >
      <div className="flex items-start justify-between gap-2">
        <div>
          <h3 className="text-sm font-bold text-slate-900">{title}</h3>
          {subtitle && (
            <p className="mt-0.5 text-xs text-slate-600">{subtitle}</p>
          )}
        </div>
        <span className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 font-mono text-[10px] font-semibold text-slate-600 tabular-nums">
          {slices.length} segments
        </span>
      </div>

      <div className="mt-5 flex flex-col items-center gap-6 sm:flex-row">
        {/* SVG Donut Diagram */}
        <div className="relative flex h-44 w-44 shrink-0 items-center justify-center">
          <svg
            viewBox="0 0 180 180"
            role="img"
            aria-label={`${title} breakdown chart`}
            className="h-full w-full -rotate-90 overflow-visible"
          >
            {total === 0 ? (
              <circle
                cx="90"
                cy="90"
                r={radius}
                fill="transparent"
                stroke="#e2e8f0"
                strokeWidth="26"
              />
            ) : (
              nonZero.map((slice, idx) => {
                const percent = slice.value / total;
                const strokeDasharray = `${
                  percent * circumference
                } ${circumference}`;
                const strokeDashoffset = -cumulativePercent * circumference;
                cumulativePercent += percent;
                const isHovered = hoveredIdx === idx;

                return (
                  <circle
                    key={slice.label}
                    cx="90"
                    cy="90"
                    r={radius}
                    fill="transparent"
                    stroke={slice.color}
                    strokeWidth={isHovered ? 30 : 26}
                    strokeDasharray={strokeDasharray}
                    strokeDashoffset={strokeDashoffset}
                    onMouseEnter={() => setHoveredIdx(idx)}
                    onMouseLeave={() => setHoveredIdx(null)}
                    className="cursor-pointer transition-all duration-200"
                  />
                );
              })
            )}
          </svg>

          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
            {hoveredIdx !== null && nonZero[hoveredIdx] ? (
              <>
                <span className="max-w-[96px] truncate text-[10px] font-semibold text-slate-600">
                  {nonZero[hoveredIdx].label}
                </span>
                <span className="text-sm font-bold text-slate-900 tabular-nums">
                  {Math.round((nonZero[hoveredIdx].value / total) * 100)}%
                </span>
              </>
            ) : (
              <>
                <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                  {centerLabel || "Total"}
                </span>
                <span className="text-sm font-bold text-slate-900 tabular-nums">
                  {centerValue || `₹${total.toLocaleString("en-IN")}`}
                </span>
              </>
            )}
          </div>
        </div>

        {/* Accessible Keyboard-Focusable Legend / Data Fallback */}
        <div className="w-full flex-1 space-y-1.5 text-xs">
          {slices.map((slice) => {
            const pct = total > 0 ? Math.round((slice.value / total) * 100) : 0;
            const activeIdx = nonZero.findIndex((s) => s.label === slice.label);
            const isHighlighted = activeIdx >= 0 && hoveredIdx === activeIdx;

            return (
              <button
                key={slice.label}
                type="button"
                onMouseEnter={() =>
                  activeIdx >= 0 ? setHoveredIdx(activeIdx) : null
                }
                onMouseLeave={() => setHoveredIdx(null)}
                onFocus={() =>
                  activeIdx >= 0 ? setHoveredIdx(activeIdx) : null
                }
                onBlur={() => setHoveredIdx(null)}
                className={`flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 ${
                  isHighlighted ? "bg-slate-100" : "hover:bg-slate-50"
                }`}
              >
                <div className="flex min-w-0 items-center gap-2">
                  <span
                    aria-hidden="true"
                    className="h-2.5 w-2.5 shrink-0 rounded-full"
                    style={{ backgroundColor: slice.color }}
                  />
                  <span className="truncate font-medium text-slate-700">
                    {slice.label}
                  </span>
                </div>
                <div className="ml-2 shrink-0 font-mono text-slate-900 tabular-nums">
                  <span className="font-semibold">
                    ₹{slice.value.toLocaleString("en-IN")}
                  </span>{" "}
                  <span className="text-slate-500">({pct}%)</span>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
