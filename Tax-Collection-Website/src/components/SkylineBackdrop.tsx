"use client";

import React from "react";

type WindowStyle = "grid" | "horizontal" | "vertical";

interface ForegroundBuilding {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  roof?: "flat" | "stepped" | "gable" | "slant-left" | "slant-right";
  spireHeight?: number;
  windowStyle: WindowStyle;
  cols?: number;
  rows?: number;
  tone: "emerald" | "mint" | "teal";
}

const HORIZON_Y = 340;

/**
 * Foreground buildings distributed symmetrically so mobile (center crop),
 * tablet, and desktop/laptop (full width) all frame a balanced skyline.
 */
const FOREGROUND_BUILDINGS: ForegroundBuilding[] = [
  // Left wing (visible on tablet & laptop)
  { id: "l1", x: 18, y: 230, w: 54, h: 110, windowStyle: "horizontal", rows: 8, tone: "mint" },
  { id: "l2", x: 78, y: 248, w: 72, h: 92, roof: "gable", windowStyle: "grid", cols: 6, rows: 6, tone: "emerald" },
  { id: "l3", x: 156, y: 120, w: 56, h: 220, roof: "stepped", spireHeight: 28, windowStyle: "grid", cols: 4, rows: 13, tone: "teal" },
  { id: "l4", x: 220, y: 185, w: 68, h: 155, windowStyle: "grid", cols: 5, rows: 10, tone: "emerald" },
  { id: "l5", x: 294, y: 232, w: 48, h: 108, roof: "slant-right", windowStyle: "grid", cols: 3, rows: 6, tone: "mint" },
  { id: "l6", x: 348, y: 196, w: 56, h: 144, windowStyle: "grid", cols: 4, rows: 10, tone: "teal" },

  // Center cluster (always visible on mobile, tablet & laptop)
  { id: "c1", x: 412, y: 228, w: 48, h: 112, windowStyle: "grid", cols: 3, rows: 7, tone: "mint" },
  { id: "c2", x: 468, y: 156, w: 68, h: 184, roof: "stepped", spireHeight: 20, windowStyle: "grid", cols: 5, rows: 11, tone: "teal" },
  { id: "c3", x: 542, y: 224, w: 58, h: 116, windowStyle: "horizontal", rows: 8, tone: "emerald" },
  { id: "c4", x: 608, y: 184, w: 74, h: 156, windowStyle: "grid", cols: 5, rows: 9, tone: "teal" },
  { id: "c5", x: 690, y: 236, w: 54, h: 104, roof: "slant-right", windowStyle: "vertical", cols: 4, tone: "mint" },
  { id: "c6", x: 752, y: 118, w: 60, h: 222, roof: "stepped", spireHeight: 30, windowStyle: "grid", cols: 4, rows: 13, tone: "teal" },
  { id: "c7", x: 820, y: 228, w: 54, h: 112, roof: "slant-left", windowStyle: "grid", cols: 4, rows: 7, tone: "emerald" },
  { id: "c8", x: 882, y: 244, w: 46, h: 96, windowStyle: "grid", cols: 3, rows: 6, tone: "mint" },
  { id: "c9", x: 936, y: 194, w: 54, h: 146, windowStyle: "grid", cols: 4, rows: 10, tone: "teal" },

  // Right wing (visible on tablet & laptop)
  { id: "r1", x: 998, y: 246, w: 72, h: 94, roof: "gable", windowStyle: "grid", cols: 6, rows: 6, tone: "emerald" },
  { id: "r2", x: 1078, y: 214, w: 66, h: 126, windowStyle: "grid", cols: 5, rows: 8, tone: "mint" },
  { id: "r3", x: 1152, y: 154, w: 70, h: 186, roof: "stepped", spireHeight: 22, windowStyle: "grid", cols: 5, rows: 11, tone: "teal" },
  { id: "r4", x: 1230, y: 210, w: 58, h: 130, windowStyle: "horizontal", rows: 9, tone: "emerald" },
  { id: "r5", x: 1296, y: 176, w: 64, h: 164, roof: "stepped", windowStyle: "grid", cols: 5, rows: 10, tone: "mint" },
  { id: "r6", x: 1368, y: 222, w: 56, h: 118, windowStyle: "vertical", cols: 4, tone: "teal" },
];

const FILL_BY_TONE: Record<ForegroundBuilding["tone"], string> = {
  emerald: "url(#sky-fg-emerald)",
  mint: "url(#sky-fg-mint)",
  teal: "url(#sky-fg-teal)",
};

function renderWindows(b: ForegroundBuilding) {
  const padX = 7;
  const topOffset = b.roof === "slant-left" || b.roof === "slant-right" ? 18 : 10;
  const usableW = b.w - padX * 2;
  const usableH = b.h - topOffset - 8;

  if (b.windowStyle === "horizontal") {
    const rows = b.rows ?? 8;
    const step = usableH / rows;
    const bandH = Math.max(3, step * 0.48);
    return Array.from({ length: rows }, (_, r) => (
      <rect
        key={`${b.id}-h-${r}`}
        x={b.x + padX}
        y={b.y + topOffset + r * step}
        width={usableW}
        height={bandH}
        rx="0.8"
        fill="#ffffff"
        fillOpacity="0.82"
      />
    ));
  }

  if (b.windowStyle === "vertical") {
    const cols = b.cols ?? 4;
    const step = usableW / cols;
    const slitW = Math.max(3, step * 0.44);
    return Array.from({ length: cols }, (_, c) => (
      <rect
        key={`${b.id}-v-${c}`}
        x={b.x + padX + c * step + (step - slitW) / 2}
        y={b.y + topOffset}
        width={slitW}
        height={usableH}
        rx="0.8"
        fill="#ffffff"
        fillOpacity="0.8"
      />
    ));
  }

  const cols = b.cols ?? 4;
  const rows = b.rows ?? 8;
  const cellW = usableW / cols;
  const cellH = usableH / rows;
  const winW = Math.max(3, cellW * 0.56);
  const winH = Math.max(4, cellH * 0.54);

  const rects: React.ReactNode[] = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      rects.push(
        <rect
          key={`${b.id}-g-${r}-${c}`}
          x={b.x + padX + c * cellW + (cellW - winW) / 2}
          y={b.y + topOffset + r * cellH + (cellH - winH) / 2}
          width={winW}
          height={winH}
          rx="0.8"
          fill="#ffffff"
          fillOpacity="0.84"
        />
      );
    }
  }
  return rects;
}

/**
 * Architectural municipal skyline backdrop with crisp windowed towers,
 * styled in the CivicTax emerald & slate light palette and aligned cleanly
 * above the 3D ledger tile horizon across mobile, tablet, and desktop.
 */
export default function SkylineBackdrop() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-x-0 top-0 z-0 h-[25.5vh] min-h-[135px] overflow-hidden select-none sm:h-[25.5vh] lg:h-[25.5vh]"
    >
      {/* Soft sky-to-horizon wash */}
      <div className="absolute inset-0 bg-gradient-to-b from-slate-50/90 via-emerald-50/35 to-transparent" />

      <svg
        viewBox="0 0 1440 340"
        preserveAspectRatio="xMidYMax slice"
        className="relative h-full w-full"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <radialGradient id="sky-sun" cx="50%" cy="46%" r="32%">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.95" />
            <stop offset="60%" stopColor="#ecfdf5" stopOpacity="0.45" />
            <stop offset="100%" stopColor="#ecfdf5" stopOpacity="0" />
          </radialGradient>

          <linearGradient id="sky-far" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#cbd5e1" stopOpacity="0.34" />
            <stop offset="100%" stopColor="#d1fae5" stopOpacity="0.22" />
          </linearGradient>

          <linearGradient id="sky-fg-emerald" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#059669" stopOpacity="0.34" />
            <stop offset="100%" stopColor="#34d399" stopOpacity="0.24" />
          </linearGradient>

          <linearGradient id="sky-fg-mint" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#10b981" stopOpacity="0.3" />
            <stop offset="100%" stopColor="#6ee7b7" stopOpacity="0.22" />
          </linearGradient>

          <linearGradient id="sky-fg-teal" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#047857" stopOpacity="0.36" />
            <stop offset="100%" stopColor="#10b981" stopOpacity="0.25" />
          </linearGradient>
        </defs>

        {/* Subtle atmospheric sun glow behind central skyline */}
        <circle cx="720" cy="145" r="220" fill="url(#sky-sun)" />

        {/* Layer 1: Soft far skyline silhouettes */}
        <g fill="url(#sky-far)">
          <rect x="44" y="92" width="110" height="248" />
          <polygon points="40,185 78,158 116,185 116,340 40,340" />
          <rect x="196" y="38" width="94" height="302" />
          <rect x="218" y="16" width="50" height="22" />
          <rect x="318" y="132" width="136" height="208" />
          <rect x="488" y="102" width="142" height="238" />
          <line x1="559" y1="62" x2="559" y2="102" stroke="#94a3b8" strokeOpacity="0.32" strokeWidth="2.5" />
          <polygon points="698,64 764,96 764,340 698,340" />
          <rect x="822" y="114" width="104" height="226" />
          <rect x="938" y="48" width="108" height="292" />
          <rect x="962" y="24" width="60" height="24" />
          <rect x="1080" y="142" width="96" height="198" />
          <rect x="1194" y="64" width="104" height="276" />
          <rect x="1220" y="38" width="52" height="26" />
        </g>

        {/* Layer 2: Crisp foreground architectural buildings with windows */}
        <g>
          {FOREGROUND_BUILDINGS.map((b) => {
            const fill = FILL_BY_TONE[b.tone];
            const bottomY = b.y + b.h;
            return (
              <g key={b.id}>
                {/* Main building body */}
                {b.roof === "slant-right" ? (
                  <polygon
                    points={`${b.x},${b.y} ${b.x + b.w},${b.y + 14} ${b.x + b.w},${HORIZON_Y} ${b.x},${HORIZON_Y}`}
                    fill={fill}
                  />
                ) : b.roof === "slant-left" ? (
                  <polygon
                    points={`${b.x},${b.y + 14} ${b.x + b.w},${b.y} ${b.x + b.w},${HORIZON_Y} ${b.x},${HORIZON_Y}`}
                    fill={fill}
                  />
                ) : (
                  <rect x={b.x} y={b.y} width={b.w} height={b.h} fill={fill} />
                )}

                {/* Stepped crown + spire */}
                {b.roof === "stepped" && (
                  <>
                    <rect
                      x={b.x + b.w * 0.18}
                      y={b.y - 18}
                      width={b.w * 0.64}
                      height={18}
                      fill={fill}
                    />
                    <rect
                      x={b.x + b.w * 0.34}
                      y={b.y - 32}
                      width={b.w * 0.32}
                      height={14}
                      fill={fill}
                    />
                    {b.spireHeight && (
                      <line
                        x1={b.x + b.w / 2}
                        y1={b.y - 32 - b.spireHeight}
                        x2={b.x + b.w / 2}
                        y2={b.y - 32}
                        stroke="#047857"
                        strokeOpacity="0.38"
                        strokeWidth="2"
                      />
                    )}
                  </>
                )}

                {/* Gable roof */}
                {b.roof === "gable" && (
                  <polygon
                    points={`${b.x + b.w * 0.2},${b.y} ${b.x + b.w * 0.5},${b.y - 16} ${b.x + b.w * 0.8},${b.y}`}
                    fill={fill}
                  />
                )}

                {/* Windows */}
                {renderWindows({ ...b, h: bottomY - b.y })}
              </g>
            );
          })}
        </g>

        {/* Ground baseline flush with 3D tile horizon */}
        <rect x="0" y="334" width="1440" height="6" fill="#059669" fillOpacity="0.22" />
      </svg>
    </div>
  );
}
