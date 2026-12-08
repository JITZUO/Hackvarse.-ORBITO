"use client";

import React from "react";
import { motion } from "framer-motion";
import {
  Armchair,
  ArrowRight,
  BookOpen,
  Clock,
  MapPin,
  Monitor,
  Presentation,
  Sparkles,
  Users,
  Wind,
  Wrench,
} from "lucide-react";
import type { RadarRecommendation } from "@/data/campusMockData";

interface OrbitoBentoGridProps {
  geminiPick: RadarRecommendation;
  openSeats: number;
  notesCount: number;
  peerCount: number;
  isHubExpanded: boolean;
  onExpandHub: () => void;
  onOpenReportIssue: () => void;
  onOpenRoute: () => void;
}

const VIBE_AVATARS = [
  { initials: "AS", bg: "bg-[#86EFAC] text-slate-950" },
  { initials: "DN", bg: "bg-[#FEF08A] text-slate-950" },
  { initials: "RV", bg: "bg-[#DDD6FE] text-slate-950" },
  { initials: "KM", bg: "bg-[#FF4D2D] text-white" },
];

const OrbitoBentoGrid = React.memo(function OrbitoBentoGrid({
  geminiPick,
  openSeats,
  notesCount,
  peerCount,
  onExpandHub,
  onOpenReportIssue,
  onOpenRoute,
}: Omit<OrbitoBentoGridProps, "isHubExpanded"> & { isHubExpanded?: boolean }) {
  return (
    <div className="mt-6 space-y-4">
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {/* ============================================================ */}
        {/* 1. LEFT WHITE CARD ("✨ GEMINI PICK")                       */}
        {/* ============================================================ */}
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="relative flex flex-col justify-between rounded-[28px] bg-white p-5 text-slate-900 shadow-2xl shadow-purple-950/30 sm:p-6"
        >
          {/* Top-Right Stepped Notch holding "Empty Room" pill */}
          <div className="absolute right-0 top-0 z-10 flex items-center rounded-bl-[22px] rounded-tr-[28px] bg-[#7C3AED] pb-2.5 pl-4 pr-2.5 pt-2">
            <span className="rounded-full bg-white/15 px-3 py-1 text-[11px] font-extrabold text-[#FEF08A] ring-1 ring-white/30 backdrop-blur-sm">
              {geminiPick.crowdLevel || "Empty Room"}
            </span>
          </div>

          <div className="pr-32">
            <span className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-[#6D28D9]">
              <Sparkles className="h-4 w-4 text-[#7C3AED]" />
              ✨ GEMINI PICK
            </span>
          </div>

          {/* Inner Coral-Orange (#FF4D2D) Ticket Card with Semicircular Side Notches & Radial Radar Lines */}
          <div className="relative mt-4 overflow-hidden rounded-2xl bg-[#FF4D2D] p-5 text-white shadow-lg shadow-orange-600/25">
            {/* Subtle Radial Radar Lines SVG */}
            <svg
              viewBox="0 0 240 240"
              fill="none"
              className="pointer-events-none absolute -right-10 -top-10 h-52 w-52 opacity-20"
            >
              <circle cx="120" cy="120" r="35" stroke="#FFFFFF" strokeWidth="1.5" />
              <circle cx="120" cy="120" r="65" stroke="#FFFFFF" strokeWidth="1.5" strokeDasharray="4 4" />
              <circle cx="120" cy="120" r="95" stroke="#FFFFFF" strokeWidth="1.5" />
              <line x1="120" y1="15" x2="120" y2="225" stroke="#FFFFFF" strokeWidth="1" />
              <line x1="15" y1="120" x2="225" y2="120" stroke="#FFFFFF" strokeWidth="1" />
              <path d="M120 120 L195 55" stroke="#FEF08A" strokeWidth="2.5" strokeLinecap="round" />
            </svg>

            {/* Semicircular Left & Right Ticket Cutout Notches */}
            <span className="pointer-events-none absolute -left-3 top-1/2 h-6 w-6 -translate-y-1/2 rounded-full bg-white" />
            <span className="pointer-events-none absolute -right-3 top-1/2 h-6 w-6 -translate-y-1/2 rounded-full bg-white" />

            <div className="relative z-10 px-1">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1 text-[10px] font-extrabold uppercase tracking-widest text-[#FEF08A]">
                  <MapPin className="h-3.5 w-3.5" />
                  📍 RECOMMENDED CAMPUS SPOT
                </span>
                <span className="rounded-full bg-[#FEF08A] px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-slate-950 shadow-[0_0_16px_rgba(254,240,138,0.75)]">
                  ✨ 98% AI MATCH
                </span>
              </div>

              <h3 className="font-display mt-2 text-2xl font-bold uppercase leading-tight tracking-tight text-white sm:text-3xl">
                {geminiPick.recommendedSpot}
              </h3>

              <p className="mt-2 text-xs font-medium leading-relaxed text-white/95">
                {geminiPick.bestAction}
              </p>
            </div>
          </div>

          {/* Bottom Row: Time Saved Pill + Icon Chips + Route Button */}
          <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="inline-flex items-center gap-1 rounded-full bg-[#86EFAC] px-3 py-1 text-[11px] font-extrabold text-slate-950">
                <Clock className="h-3.5 w-3.5" />
                {geminiPick.estimatedTimeSaved}
              </span>
              <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-bold text-slate-700">
                <Monitor className="h-3 w-3 text-[#7C3AED]" />
                Projector
              </span>
              <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-bold text-slate-700">
                <Wind className="h-3 w-3 text-[#7C3AED]" />
                AC
              </span>
              <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-bold text-slate-700">
                <Presentation className="h-3 w-3 text-[#7C3AED]" />
                Smart Podium
              </span>
            </div>

            <button
              type="button"
              onClick={onOpenRoute}
              className="inline-flex items-center gap-1 rounded-full bg-slate-950 px-3.5 py-1.5 text-[11px] font-extrabold uppercase tracking-wider text-white transition hover:bg-[#7C3AED] active:scale-95"
            >
              Route →
            </button>
          </div>
        </motion.div>

        {/* ============================================================ */}
        {/* 2. RIGHT WHITE CARD ("CAMPUS STATS")                         */}
        {/* ============================================================ */}
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.16 }}
          onClick={onExpandHub}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              onExpandHub();
            }
          }}
          className="group relative flex cursor-pointer flex-col justify-between rounded-[28px] bg-white p-5 text-left text-slate-900 shadow-2xl shadow-purple-950/30 transition hover:-translate-y-0.5 sm:p-6"
        >
          {/* Matching Top-Right Stepped Notch with Black "TAP TO EXPAND →" Pill */}
          <div className="absolute right-0 top-0 z-10 flex items-center rounded-bl-[22px] rounded-tr-[28px] bg-[#7C3AED] pb-2.5 pl-4 pr-2.5 pt-2">
            <span className="rounded-full bg-slate-950 px-3 py-1 text-[10px] font-extrabold uppercase tracking-wider text-white transition group-hover:bg-[#FF4D2D]">
              TAP TO EXPAND →
            </span>
          </div>

          <div className="pr-36">
            <span className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-slate-900">
              <Armchair className="h-4 w-4 text-[#7C3AED]" />
              CAMPUS STATS
            </span>
          </div>

          {/* Upper Strip ("LIVE CAMPUS VIBE") */}
          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-slate-50 px-3.5 py-2.5 ring-1 ring-slate-200/80">
            <div className="flex items-center gap-2.5">
              <div className="flex -space-x-2">
                {VIBE_AVATARS.map((av) => (
                  <span
                    key={av.initials}
                    className={`flex h-7 w-7 items-center justify-center rounded-full text-[10px] font-extrabold ring-2 ring-white ${av.bg}`}
                  >
                    {av.initials}
                  </span>
                ))}
              </div>
              <div>
                <p className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
                  LIVE CAMPUS VIBE
                </p>
                <p className="text-xs font-extrabold text-slate-900">
                  🟢 48 Active Now
                </p>
              </div>
            </div>

            <span className="rounded-full bg-[#FEF08A] px-3 py-1 text-[11px] font-extrabold text-slate-950">
              Peak Status: Chill 🌤️
            </span>
          </div>

          {/* 3 Distinct Geometric Stat Tiles */}
          <div className="mt-4 grid grid-cols-3 gap-3 pt-1">
            {/* 1) Lavender Dome-Arch */}
            <motion.div
              whileHover={{ y: -5, scale: 1.03 }}
              transition={{ type: "spring", stiffness: 360, damping: 18 }}
              className="relative flex flex-col items-center justify-center rounded-t-full rounded-b-2xl bg-[#DDD6FE] px-2 pb-4 pt-6 text-center shadow-sm"
            >
              <span className="absolute right-2 top-2 rounded-full bg-white px-2 py-0.5 text-[10px] font-extrabold text-[#6D28D9] shadow-sm">
                +12
              </span>
              <Armchair className="h-5 w-5 text-[#6D28D9]" />
              <span className="font-display mt-1.5 text-3xl font-bold leading-none text-slate-950 sm:text-4xl">
                {openSeats}
              </span>
              <span className="mt-1 text-[10px] font-extrabold uppercase tracking-wider text-slate-700">
                FREE SEATS
              </span>
            </motion.div>

            {/* 2) Mint-Green Capsule */}
            <motion.div
              whileHover={{ y: -5, scale: 1.03 }}
              transition={{ type: "spring", stiffness: 360, damping: 18 }}
              className="relative flex flex-col items-center justify-center rounded-[32px] bg-[#86EFAC] px-2 pb-4 pt-6 text-center shadow-sm"
            >
              <span className="absolute right-2 top-2 rounded-full bg-white px-2 py-0.5 text-[10px] font-extrabold text-emerald-700 shadow-sm">
                +3
              </span>
              <BookOpen className="h-5 w-5 text-emerald-900" />
              <span className="font-display mt-1.5 text-3xl font-bold leading-none text-slate-950 sm:text-4xl">
                {notesCount}
              </span>
              <span className="mt-1 text-[10px] font-extrabold uppercase tracking-wider text-slate-800">
                NOTES
              </span>
            </motion.div>

            {/* 3) Yellow Leaf-Squircle */}
            <motion.div
              whileHover={{ y: -5, scale: 1.03 }}
              transition={{ type: "spring", stiffness: 360, damping: 18 }}
              className="relative flex flex-col items-center justify-center rounded-tl-[42px] rounded-br-[42px] rounded-tr-xl rounded-bl-xl bg-[#FEF08A] px-2 pb-4 pt-6 text-center shadow-sm"
            >
              <span className="absolute right-2 top-2 rounded-full bg-white px-2 py-0.5 text-[10px] font-extrabold text-amber-700 shadow-sm">
                +3
              </span>
              <Users className="h-5 w-5 text-amber-900" />
              <span className="font-display mt-1.5 text-3xl font-bold leading-none text-slate-950 sm:text-4xl">
                {peerCount}
              </span>
              <span className="mt-1 text-[10px] font-extrabold uppercase tracking-wider text-slate-800">
                PEERS
              </span>
            </motion.div>
          </div>
        </motion.div>
      </div>

      {/* ================================================================= */}
      {/* 3. BOTTOM INTERLOCKING CTA BARS (Slanted Diagonal Slash Cut)      */}
      {/* ================================================================= */}
      <div className="flex flex-col gap-3 md:flex-row md:gap-0">
        {/* Left Bar: Coral-Orange (#FF4D2D) */}
        <motion.button
          type="button"
          onClick={onExpandHub}
          whileHover={{ scale: 1.01 }}
          whileTap={{ scale: 0.99 }}
          style={{
            clipPath:
              "polygon(0 0, 100% 0, calc(100% - 28px) 100%, 0 100%)",
          }}
          className="flex flex-1 items-center justify-between rounded-[24px] bg-[#FF4D2D] px-6 py-4 pr-10 text-left text-white shadow-2xl shadow-red-950/30 transition hover:brightness-105 md:rounded-r-none"
        >
          <div>
            <p className="text-[11px] font-extrabold uppercase tracking-widest text-[#FEF08A]">
              NOTES • PEERS • SKILL SWAP
            </p>
            <p className="font-display text-2xl font-bold uppercase tracking-tight sm:text-3xl">
              EXPLORE NOTES &amp; PEER HUB
            </p>
          </div>
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white text-[#FF4D2D] shadow-md">
            <ArrowRight className="h-5 w-5" />
          </div>
        </motion.button>

        {/* Right Bar: Mint-Green (#86EFAC) */}
        <motion.button
          type="button"
          onClick={onOpenReportIssue}
          whileHover={{ scale: 1.01 }}
          whileTap={{ scale: 0.99 }}
          style={{
            clipPath: "polygon(28px 0, 100% 0, 100% 100%, 0 100%)",
          }}
          className="flex items-center justify-between gap-4 rounded-[24px] bg-[#86EFAC] px-6 py-4 pl-10 text-left text-slate-950 shadow-2xl shadow-purple-950/30 transition hover:brightness-105 md:-ml-3 md:w-[370px] md:rounded-l-none"
        >
          <div>
            <p className="inline-flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-widest text-slate-800">
              <Wrench className="h-3 w-3" />
              MULTIMODAL AI TICKET
            </p>
            <p className="font-display text-2xl font-bold uppercase tracking-tight">
              REPORT ISSUE
            </p>
          </div>
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-slate-950 text-[#86EFAC] shadow-md">
            <Wrench className="h-4 w-4" />
          </div>
        </motion.button>
      </div>
    </div>
  );
});

export default OrbitoBentoGrid;
