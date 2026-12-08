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
    <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
      <h3 className="text-sm font-bold text-slate-900">{title}</h3>
      {subtitle && <p className="mt-0.5 text-xs text-slate-500">{subtitle}</p>}

      <div className="mt-5 flex flex-col items-center gap-6 sm:flex-row">
        {/* SVG Donut / Pie Diagram */}
        <div className="relative flex h-44 w-44 shrink-0 items-center justify-center">
          <svg
            viewBox="0 0 180 180"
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
                <span className="max-w-[95px] truncate text-[10px] font-semibold text-slate-500">
                  {nonZero[hoveredIdx].label}
                </span>
                <span className="text-sm font-extrabold text-slate-900">
                  {Math.round((nonZero[hoveredIdx].value / total) * 100)}%
                </span>
              </>
            ) : (
              <>
                <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                  {centerLabel || "Total"}
                </span>
                <span className="text-sm font-extrabold text-slate-900">
                  {centerValue || `₹${total.toLocaleString("en-IN")}`}
                </span>
              </>
            )}
          </div>
        </div>

        {/* Legend */}
        <div className="w-full flex-1 space-y-2.5 text-xs">
          {slices.map((slice) => {
            const pct = total > 0 ? Math.round((slice.value / total) * 100) : 0;
            const activeIdx = nonZero.findIndex((s) => s.label === slice.label);
            return (
              <div
                key={slice.label}
                onMouseEnter={() =>
                  activeIdx >= 0 ? setHoveredIdx(activeIdx) : null
                }
                onMouseLeave={() => setHoveredIdx(null)}
                className="flex cursor-pointer items-center justify-between rounded-lg px-2 py-1 transition hover:bg-slate-50"
              >
                <div className="flex items-center gap-2">
                  <span
                    className="h-2.5 w-2.5 shrink-0 rounded-full"
                    style={{ backgroundColor: slice.color }}
                  />
                  <span className="font-medium text-slate-700">
                    {slice.label}
                  </span>
                </div>
                <div className="font-mono text-slate-900">
                  <span className="font-bold">
                    ₹{slice.value.toLocaleString("en-IN")}
                  </span>{" "}
                  <span className="text-slate-400">({pct}%)</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
