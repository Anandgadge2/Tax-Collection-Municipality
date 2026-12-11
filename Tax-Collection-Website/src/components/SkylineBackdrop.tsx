"use client";

import React from "react";
import { motion } from "framer-motion";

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
const TILE_COPIES = [0, 1, 2] as const;

const FOREGROUND_BUILDINGS: ForegroundBuilding[] = [
  // Left wing
  { id: "l1", x: 18, y: 238, w: 54, h: 102, windowStyle: "horizontal", rows: 7, tone: "mint" },
  { id: "l2", x: 78, y: 254, w: 72, h: 86, roof: "gable", windowStyle: "grid", cols: 6, rows: 5, tone: "emerald" },
  { id: "l3", x: 156, y: 138, w: 56, h: 202, roof: "stepped", spireHeight: 26, windowStyle: "grid", cols: 4, rows: 12, tone: "teal" },
  { id: "l4", x: 220, y: 196, w: 68, h: 144, windowStyle: "grid", cols: 5, rows: 9, tone: "emerald" },
  { id: "l5", x: 294, y: 240, w: 48, h: 100, roof: "slant-right", windowStyle: "grid", cols: 3, rows: 6, tone: "mint" },
  { id: "l6", x: 348, y: 206, w: 56, h: 134, windowStyle: "grid", cols: 4, rows: 9, tone: "teal" },

  // Center cluster
  { id: "c1", x: 412, y: 236, w: 48, h: 104, windowStyle: "grid", cols: 3, rows: 6, tone: "mint" },
  { id: "c2", x: 468, y: 168, w: 68, h: 172, roof: "stepped", spireHeight: 20, windowStyle: "grid", cols: 5, rows: 10, tone: "teal" },
  { id: "c3", x: 542, y: 232, w: 58, h: 108, windowStyle: "horizontal", rows: 7, tone: "emerald" },
  { id: "c4", x: 608, y: 194, w: 74, h: 146, windowStyle: "grid", cols: 5, rows: 9, tone: "teal" },
  { id: "c5", x: 690, y: 244, w: 54, h: 96, roof: "slant-right", windowStyle: "vertical", cols: 4, tone: "mint" },
  { id: "c6", x: 752, y: 134, w: 60, h: 206, roof: "stepped", spireHeight: 28, windowStyle: "grid", cols: 4, rows: 12, tone: "teal" },
  { id: "c7", x: 820, y: 236, w: 54, h: 104, roof: "slant-left", windowStyle: "grid", cols: 4, rows: 6, tone: "emerald" },
  { id: "c8", x: 882, y: 250, w: 46, h: 90, windowStyle: "grid", cols: 3, rows: 5, tone: "mint" },
  { id: "c9", x: 936, y: 204, w: 54, h: 136, windowStyle: "grid", cols: 4, rows: 9, tone: "teal" },

  // Right wing
  { id: "r1", x: 998, y: 252, w: 72, h: 88, roof: "gable", windowStyle: "grid", cols: 6, rows: 5, tone: "emerald" },
  { id: "r2", x: 1078, y: 222, w: 66, h: 118, windowStyle: "grid", cols: 5, rows: 8, tone: "mint" },
  { id: "r3", x: 1152, y: 168, w: 70, h: 172, roof: "stepped", spireHeight: 22, windowStyle: "grid", cols: 5, rows: 10, tone: "teal" },
  { id: "r4", x: 1230, y: 218, w: 58, h: 122, windowStyle: "horizontal", rows: 8, tone: "emerald" },
  { id: "r5", x: 1296, y: 186, w: 64, h: 154, roof: "stepped", windowStyle: "grid", cols: 5, rows: 9, tone: "mint" },
  { id: "r6", x: 1368, y: 228, w: 56, h: 112, windowStyle: "vertical", cols: 4, tone: "teal" },
];

const FILL_BY_TONE: Record<ForegroundBuilding["tone"], string> = {
  emerald: "url(#sky-fg-emerald)",
  mint: "url(#sky-fg-mint)",
  teal: "url(#sky-fg-teal)",
};

function renderWindows(b: ForegroundBuilding, prefix: string) {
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
        key={`${prefix}-${b.id}-h-${r}`}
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
        key={`${prefix}-${b.id}-v-${c}`}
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
          key={`${prefix}-${b.id}-g-${r}-${c}`}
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
 * Architectural municipal skyline backdrop with smooth horizontal parallax scrolling
 * and crisp windowed towers in the CivicTax emerald & slate light palette.
 */
export default function SkylineBackdrop() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-x-0 top-0 z-0 h-[32vh] min-h-[175px] overflow-hidden select-none sm:h-[32vh] lg:h-[32vh]"
    >
      {/* Static sky-to-horizon wash */}
      <div className="absolute inset-0 bg-gradient-to-b from-slate-50/90 via-emerald-50/35 to-transparent" />

      {/* Shared SVG gradient defs */}
      <svg className="absolute h-0 w-0" aria-hidden="true">
        <defs>
          <linearGradient id="sky-far" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#cbd5e1" stopOpacity="0.34" />
            <stop offset="100%" stopColor="#d1fae5" stopOpacity="0.24" />
          </linearGradient>

          <linearGradient id="sky-fg-emerald" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#059669" stopOpacity="0.35" />
            <stop offset="100%" stopColor="#34d399" stopOpacity="0.25" />
          </linearGradient>

          <linearGradient id="sky-fg-mint" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#10b981" stopOpacity="0.31" />
            <stop offset="100%" stopColor="#6ee7b7" stopOpacity="0.23" />
          </linearGradient>

          <linearGradient id="sky-fg-teal" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#047857" stopOpacity="0.37" />
            <stop offset="100%" stopColor="#10b981" stopOpacity="0.26" />
          </linearGradient>
        </defs>
      </svg>

      {/* Layer 1: Slow parallax far skyline silhouettes */}
      <motion.div
        className="absolute inset-x-0 bottom-0 top-[6vh] flex w-max"
        style={{ willChange: "transform" }}
        initial={{ x: "0%" }}
        animate={{ x: "-33.333333%" }}
        transition={{ duration: 70, ease: "linear", repeat: Infinity }}
      >
        {TILE_COPIES.map((copy) => (
          <svg
            key={`far-${copy}`}
            viewBox="0 0 1440 340"
            className="h-full w-auto shrink-0"
            xmlns="http://www.w3.org/2000/svg"
          >
            <g fill="url(#sky-far)">
              <rect x="44" y="92" width="110" height="248" />
              <polygon points="40,185 78,158 116,185 116,340 40,340" />
              <rect x="196" y="38" width="94" height="302" />
              <rect x="218" y="16" width="50" height="22" />
              <rect x="318" y="132" width="136" height="208" />
              <rect x="488" y="102" width="142" height="238" />
              <line
                x1="559"
                y1="62"
                x2="559"
                y2="102"
                stroke="#94a3b8"
                strokeOpacity="0.32"
                strokeWidth="2.5"
              />
              <polygon points="698,64 764,96 764,340 698,340" />
              <rect x="822" y="114" width="104" height="226" />
              <rect x="938" y="48" width="108" height="292" />
              <rect x="962" y="24" width="60" height="24" />
              <rect x="1080" y="142" width="96" height="198" />
              <rect x="1194" y="64" width="104" height="276" />
              <rect x="1220" y="38" width="52" height="26" />
            </g>
          </svg>
        ))}
      </motion.div>

      {/* Layer 2: Smooth foreground windowed buildings */}
      <motion.div
        className="absolute inset-x-0 bottom-0 top-[6vh] flex w-max"
        style={{ willChange: "transform" }}
        initial={{ x: "0%" }}
        animate={{ x: "-33.333333%" }}
        transition={{ duration: 42, ease: "linear", repeat: Infinity }}
      >
        {TILE_COPIES.map((copy) => (
          <svg
            key={`fg-${copy}`}
            viewBox="0 0 1440 340"
            className="h-full w-auto shrink-0"
            xmlns="http://www.w3.org/2000/svg"
          >
            <g>
              {FOREGROUND_BUILDINGS.map((b) => {
                const fill = FILL_BY_TONE[b.tone];
                const bottomY = b.y + b.h;
                return (
                  <g key={`${copy}-${b.id}`}>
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
                      <rect
                        x={b.x}
                        y={b.y}
                        width={b.w}
                        height={b.h}
                        fill={fill}
                      />
                    )}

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

                    {b.roof === "gable" && (
                      <polygon
                        points={`${b.x + b.w * 0.2},${b.y} ${b.x + b.w * 0.5},${b.y - 16} ${b.x + b.w * 0.8},${b.y}`}
                        fill={fill}
                      />
                    )}

                    {renderWindows({ ...b, h: bottomY - b.y }, String(copy))}
                  </g>
                );
              })}
            </g>
          </svg>
        ))}
      </motion.div>

      {/* Ground baseline flush with 3D tile horizon */}
      <div className="absolute inset-x-0 bottom-0 h-[3px] bg-emerald-600/20" />
    </div>
  );
}
