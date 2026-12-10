"use client";

import React from "react";

/**
 * Architectural municipal skyline backdrop with tight building spacing,
 * styled in the CivicTax emerald & slate light palette.
 * Anchored to the 3D tile horizon so the 3D tiles begin directly from
 * the ground surface of the buildings across all viewport sizes.
 */
export default function SkylineBackdrop() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-x-0 top-0 z-0 h-[25.5vh] min-h-[135px] overflow-hidden select-none sm:h-[25.5vh] lg:h-[25.5vh]"
    >
      {/* Subtle sky-to-horizon atmospheric wash */}
      <div className="absolute inset-0 bg-gradient-to-b from-slate-50/90 via-emerald-50/35 to-transparent" />

      {/* Architectural Skyline SVG anchored flush to the bottom horizon (y=340) */}
      <svg
        viewBox="0 0 1440 340"
        preserveAspectRatio="xMidYMax slice"
        className="relative h-full w-full"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <linearGradient id="sky-far" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#cbd5e1" stopOpacity="0.34" />
            <stop offset="100%" stopColor="#bbf7d0" stopOpacity="0.3" />
          </linearGradient>

          <linearGradient id="sky-mid" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#6ee7b7" stopOpacity="0.38" />
            <stop offset="70%" stopColor="#a7f3d0" stopOpacity="0.34" />
            <stop offset="100%" stopColor="#d1fae5" stopOpacity="0.32" />
          </linearGradient>

          <linearGradient id="sky-front" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#059669" stopOpacity="0.32" />
            <stop offset="65%" stopColor="#10b981" stopOpacity="0.28" />
            <stop offset="100%" stopColor="#6ee7b7" stopOpacity="0.26" />
          </linearGradient>

          <linearGradient id="sky-civic" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#047857" stopOpacity="0.38" />
            <stop offset="70%" stopColor="#10b981" stopOpacity="0.3" />
            <stop offset="100%" stopColor="#6ee7b7" stopOpacity="0.28" />
          </linearGradient>

          <pattern
            id="win-grid"
            width="10"
            height="14"
            patternUnits="userSpaceOnUse"
          >
            <rect
              x="2"
              y="3"
              width="3"
              height="6"
              rx="0.5"
              fill="#ffffff"
              fillOpacity="0.48"
            />
            <rect
              x="7"
              y="3"
              width="2"
              height="6"
              rx="0.5"
              fill="#ffffff"
              fillOpacity="0.26"
            />
          </pattern>
        </defs>

        {/* Layer 1: Continuous far atmospheric skyline (tight spacing, grounded at y=340) */}
        <g fill="url(#sky-far)">
          <rect x="0" y="175" width="58" height="165" />
          <rect x="52" y="145" width="52" height="195" />
          <rect x="98" y="185" width="60" height="155" />
          <rect x="152" y="128" width="56" height="212" />
          <rect x="202" y="164" width="66" height="176" />
          <rect x="262" y="136" width="54" height="204" />
          <rect x="310" y="172" width="62" height="168" />
          <rect x="366" y="148" width="56" height="192" />
          <rect x="416" y="180" width="64" height="160" />
          <rect x="474" y="138" width="58" height="202" />
          <rect x="526" y="168" width="60" height="172" />
          <rect x="580" y="122" width="64" height="218" />
          <rect x="638" y="160" width="68" height="180" />
          <rect x="700" y="134" width="56" height="206" />
          <rect x="750" y="170" width="62" height="170" />
          <rect x="806" y="128" width="58" height="212" />
          <rect x="858" y="162" width="64" height="178" />
          <rect x="916" y="138" width="56" height="202" />
          <rect x="966" y="168" width="60" height="172" />
          <rect x="1020" y="130" width="58" height="210" />
          <rect x="1072" y="166" width="64" height="174" />
          <rect x="1130" y="140" width="56" height="200" />
          <rect x="1180" y="172" width="62" height="168" />
          <rect x="1236" y="136" width="58" height="204" />
          <rect x="1288" y="164" width="64" height="176" />
          <rect x="1346" y="148" width="94" height="192" />
        </g>

        {/* Layer 2: Mid-ground modern glass towers (minimal gaps, grounded at y=340) */}
        <g>
          <rect x="18" y="192" width="54" height="148" fill="url(#sky-mid)" />
          <rect x="18" y="192" width="54" height="148" fill="url(#win-grid)" opacity="0.5" />

          <polygon points="78,158 128,140 128,340 78,340" fill="url(#sky-mid)" />
          <rect x="134" y="172" width="52" height="168" fill="url(#sky-mid)" />
          <rect x="134" y="172" width="52" height="168" fill="url(#win-grid)" opacity="0.45" />

          <rect x="192" y="150" width="64" height="190" fill="url(#sky-mid)" />
          <rect x="206" y="128" width="36" height="22" fill="url(#sky-mid)" />
          <line x1="224" y1="106" x2="224" y2="128" stroke="#10b981" strokeOpacity="0.34" strokeWidth="2" />

          <rect x="262" y="182" width="66" height="158" fill="url(#sky-mid)" />
          <rect x="262" y="182" width="66" height="158" fill="url(#win-grid)" opacity="0.42" />

          <rect x="334" y="162" width="56" height="178" fill="url(#sky-mid)" />
          <polygon points="396,144 446,162 446,340 396,340" fill="url(#sky-mid)" />

          {/* Center municipal spire & civic dome */}
          <rect x="454" y="156" width="58" height="184" fill="url(#sky-mid)" />
          <rect x="454" y="156" width="58" height="184" fill="url(#win-grid)" opacity="0.4" />
          <path d="M528 202 C528 168 596 168 596 202 Z" fill="url(#sky-mid)" />
          <rect x="520" y="202" width="84" height="138" fill="url(#sky-mid)" />
          <line x1="562" y1="154" x2="562" y2="178" stroke="#059669" strokeOpacity="0.38" strokeWidth="2" />

          <rect x="612" y="166" width="56" height="174" fill="url(#sky-mid)" />
          <rect x="674" y="148" width="62" height="192" fill="url(#sky-mid)" />
          <rect x="674" y="148" width="62" height="192" fill="url(#win-grid)" opacity="0.45" />

          <rect x="742" y="176" width="58" height="164" fill="url(#sky-mid)" />
          <polygon points="806,136 862,154 862,340 806,340" fill="url(#sky-mid)" />
          <rect x="868" y="168" width="62" height="172" fill="url(#sky-mid)" />
          <rect x="868" y="168" width="62" height="172" fill="url(#win-grid)" opacity="0.45" />

          <rect x="936" y="120" width="56" height="220" fill="url(#sky-mid)" />
          <rect x="950" y="98" width="28" height="22" fill="url(#sky-mid)" />
          <line x1="964" y1="76" x2="964" y2="98" stroke="#10b981" strokeOpacity="0.36" strokeWidth="2" />
          <rect x="936" y="120" width="56" height="220" fill="url(#win-grid)" opacity="0.5" />

          <rect x="998" y="172" width="60" height="168" fill="url(#sky-mid)" />
          <rect x="1064" y="144" width="58" height="196" fill="url(#sky-mid)" />
          <rect x="1064" y="144" width="58" height="196" fill="url(#win-grid)" opacity="0.45" />

          <rect x="1128" y="170" width="56" height="170" fill="url(#sky-mid)" />
          <polygon points="1190,158 1246,142 1246,340 1190,340" fill="url(#sky-mid)" />
          <rect x="1252" y="176" width="62" height="164" fill="url(#sky-mid)" />
          <rect x="1320" y="152" width="56" height="188" fill="url(#sky-mid)" />
          <rect x="1382" y="180" width="58" height="160" fill="url(#sky-mid)" />
        </g>

        {/* Layer 3: Foreground crisp emerald architectural accents grounded at y=340 */}
        <g>
          <rect x="48" y="212" width="40" height="128" fill="url(#sky-front)" />
          <rect x="158" y="196" width="46" height="144" fill="url(#sky-civic)" />
          <rect x="294" y="204" width="44" height="136" fill="url(#sky-front)" />
          <rect x="412" y="184" width="48" height="156" fill="url(#sky-civic)" />
          <line x1="436" y1="162" x2="436" y2="184" stroke="#059669" strokeOpacity="0.36" strokeWidth="1.5" />
          <rect x="634" y="192" width="46" height="148" fill="url(#sky-front)" />
          <rect x="768" y="198" width="44" height="142" fill="url(#sky-civic)" />
          <rect x="900" y="204" width="42" height="136" fill="url(#sky-front)" />
          <rect x="1030" y="188" width="48" height="152" fill="url(#sky-civic)" />
          <rect x="1156" y="198" width="44" height="142" fill="url(#sky-front)" />
          <rect x="1284" y="192" width="48" height="148" fill="url(#sky-civic)" />
        </g>

        {/* Ground surface horizon line flush with 3D tile start */}
        <line
          x1="0"
          y1="339"
          x2="1440"
          y2="339"
          stroke="#10b981"
          strokeOpacity="0.24"
          strokeWidth="2"
        />
      </svg>
    </div>
  );
}
