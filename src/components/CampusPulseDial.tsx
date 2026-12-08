"use client";

import React from "react";
import { motion } from "framer-motion";
import {
  BookOpen,
  MapPin,
  MessageSquareText,
  ShoppingBag,
  Utensils,
  Zap,
} from "lucide-react";

export type PulseDialMode =
  | "radar"
  | "map"
  | "library"
  | "canteen"
  | "market"
  | "notes";

interface DialNode {
  id: PulseDialMode;
  shortLabel: string;
  icon: React.ComponentType<{ className?: string }>;
  xPct: number;
  yOffsetPx: number;
}

const DIAL_NODES: DialNode[] = [
  {
    id: "radar",
    shortLabel: "⚡ RADAR AI",
    icon: Zap,
    xPct: 9,
    yOffsetPx: 32,
  },
  {
    id: "map",
    shortLabel: "🗺️ LIVE MAP",
    icon: MapPin,
    xPct: 25.5,
    yOffsetPx: 11,
  },
  {
    id: "library",
    shortLabel: "📚 LIBRARY",
    icon: BookOpen,
    xPct: 42,
    yOffsetPx: 1,
  },
  {
    id: "canteen",
    shortLabel: "🍔 CANTEEN",
    icon: Utensils,
    xPct: 58.5,
    yOffsetPx: 1,
  },
  {
    id: "market",
    shortLabel: "🛒 MARKET",
    icon: ShoppingBag,
    xPct: 75,
    yOffsetPx: 11,
  },
  {
    id: "notes",
    shortLabel: "📝 NOTES",
    icon: MessageSquareText,
    xPct: 91,
    yOffsetPx: 32,
  },
];

interface CampusPulseDialProps {
  activeMode: PulseDialMode;
  onSelectMode: (mode: PulseDialMode) => void;
}

export default function CampusPulseDial({
  activeMode,
  onSelectMode,
}: CampusPulseDialProps) {
  return (
    <div className="relative mx-auto w-full max-w-4xl select-none pt-1 pb-2">
      {/* Curved Semicircular Arc Track */}
      <div className="relative h-28 sm:h-32">
        <svg
          viewBox="0 0 800 120"
          fill="none"
          className="pointer-events-none absolute inset-x-0 top-1 h-24 w-full overflow-visible"
          preserveAspectRatio="none"
        >
          <path
            d="M 45 90 Q 400 -18 755 90"
            stroke="rgba(255,255,255,0.34)"
            strokeWidth="3"
            strokeDasharray="6 6"
            strokeLinecap="round"
          />
          <path
            d="M 45 90 Q 400 -18 755 90"
            stroke="rgba(255,255,255,0.12)"
            strokeWidth="12"
            strokeLinecap="round"
          />
        </svg>

        {/* 6 Interactive Circular Nodes along the Arc */}
        {DIAL_NODES.map((node) => {
          const Icon = node.icon;
          const isActive = activeMode === node.id;

          return (
            <button
              key={node.id}
              type="button"
              onClick={() => onSelectMode(node.id)}
              style={{
                left: `${node.xPct}%`,
                top: `${node.yOffsetPx}px`,
              }}
              className="group absolute -translate-x-1/2 flex flex-col items-center focus:outline-none"
            >
              <div className="relative flex h-11 w-11 items-center justify-center sm:h-13 sm:w-13">
                {isActive && (
                  <motion.div
                    layoutId="dial-active-pill"
                    transition={{ type: "spring", stiffness: 380, damping: 28 }}
                    className="absolute inset-0 rounded-full bg-white shadow-xl shadow-purple-950/35"
                  />
                )}
                <div
                  className={`relative z-10 flex h-9 w-9 items-center justify-center rounded-full transition-transform duration-200 group-hover:scale-105 sm:h-11 sm:w-11 ${
                    isActive
                      ? "text-[#6D28D9]"
                      : "bg-white/15 text-white ring-1 ring-white/30 backdrop-blur-md group-hover:bg-white/25"
                  }`}
                >
                  <Icon className="h-4 w-4 sm:h-5 sm:w-5" />
                </div>
              </div>

              <span
                className={`mt-1.5 whitespace-nowrap rounded-full px-2 py-0.5 text-[9px] font-extrabold tracking-wider uppercase transition sm:text-[10px] ${
                  isActive
                    ? "bg-[#FEF08A] text-slate-950 shadow-sm"
                    : "text-white/85 group-hover:text-white"
                }`}
              >
                {node.shortLabel}
              </span>

              {/* Black Pointer Triangle beneath active node */}
              <div className="mt-1 h-2.5 flex items-center justify-center">
                {isActive && (
                  <motion.div
                    layoutId="dial-pointer-triangle"
                    transition={{ type: "spring", stiffness: 420, damping: 28 }}
                    className="h-0 w-0 border-x-[6px] border-t-[8px] border-x-transparent border-t-slate-950"
                  />
                )}
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
