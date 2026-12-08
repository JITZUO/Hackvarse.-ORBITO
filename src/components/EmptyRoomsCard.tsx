"use client";

import React, { useMemo, useState } from "react";
import { motion } from "framer-motion";
import {
  Building2,
  CheckCircle2,
  Clock,
  Search,
  Sparkles,
} from "lucide-react";
import {
  EMPTY_ROOMS,
  type RoomMatchResult,
} from "@/data/campusMockData";
import { callGeminiAI } from "@/lib/campusAiClient";

const ROOM_FILTER_CHIPS = ["Projector", "AC", "Lab PCs", "Free Now"] as const;

interface EmptyRoomsCardProps {
  onAwardXp: (amount: number, reason: string) => void;
}

export default function EmptyRoomsCard({ onAwardXp }: EmptyRoomsCardProps) {
  const [query, setQuery] = useState("");
  const [activeFilter, setActiveFilter] = useState<string | null>(null);
  const [isSearching, setIsSearching] = useState(false);
  const [aiMatch, setAiMatch] = useState<RoomMatchResult | null>(null);

  async function handleFindRoom(customQuery?: string) {
    const q = (customQuery ?? query).trim();
    if (!q) return;
    if (customQuery) setQuery(customQuery);
    setIsSearching(true);
    const res = await callGeminiAI("find_room", {
      query: q,
      rooms: EMPTY_ROOMS,
    });
    setAiMatch(res);
    setIsSearching(false);
    onAwardXp(10, `Found room: ${res.roomName}`);
  }

  const displayedRooms = useMemo(() => {
    if (!activeFilter) return EMPTY_ROOMS;
    return EMPTY_ROOMS.filter((room) => {
      if (activeFilter === "Free Now") return room.isFreeNow;
      return room.amenities.some((a) =>
        a.toLowerCase().includes(activeFilter.toLowerCase())
      );
    });
  }, [activeFilter]);

  return (
    <motion.section
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      className="rounded-[28px] bg-white p-5 text-slate-900 shadow-2xl shadow-purple-950/30"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <span className="rounded-full bg-[#FEF08A] px-3 py-1 text-[10px] font-extrabold uppercase tracking-wider text-slate-950">
            🏫 EMPTY ROOMS & LABS • LIVE TIMETABLE
          </span>
          <h3 className="font-display mt-1.5 text-2xl font-bold uppercase text-slate-950">
            EMPTY CLASSROOM & LAB FINDER
          </h3>
        </div>
        <span className="rounded-full bg-[#86EFAC] px-3 py-1 text-xs font-extrabold text-slate-950">
          {EMPTY_ROOMS.filter((r) => r.isFreeNow).length} Free Right Now
        </span>
      </div>

      {/* Natural Language Room Search + Quick Filter Chips */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void handleFindRoom();
        }}
        className="mt-3 flex flex-col gap-2 sm:flex-row"
      >
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8347E5]" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Try: 2 baje projector wala khali room?"
            className="w-full rounded-full bg-slate-100 py-2.5 pl-10 pr-4 text-xs font-semibold text-slate-800 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#8347E5]"
          />
        </div>
        <button
          type="submit"
          disabled={isSearching}
          className="inline-flex items-center justify-center gap-1.5 rounded-full bg-[#8347E5] px-5 py-2.5 text-xs font-extrabold uppercase tracking-wider text-white shadow-md transition hover:brightness-110 active:scale-95 disabled:opacity-60"
        >
          <Sparkles className="h-3.5 w-3.5 text-[#86EFAC]" />
          {isSearching ? "Checking..." : "Find Room"}
        </button>
      </form>

      <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
        {ROOM_FILTER_CHIPS.map((chip) => {
          const isSelected = activeFilter === chip;
          return (
            <button
              key={chip}
              type="button"
              onClick={() => {
                setActiveFilter((curr) => (curr === chip ? null : chip));
                void handleFindRoom(chip);
              }}
              className={`rounded-full px-3 py-1 text-[11px] font-extrabold transition active:scale-95 ${
                isSelected
                  ? "bg-slate-950 text-[#86EFAC]"
                  : "bg-slate-100 text-slate-700 hover:bg-[#EDE9FE]"
              }`}
            >
              {chip}
            </button>
          );
        })}
      </div>

      {/* Gemini Matched Room Banner */}
      {aiMatch && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="mt-3 rounded-2xl bg-gradient-to-r from-[#86EFAC] to-[#FEF08A] p-4 text-slate-950 shadow-sm"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase">
              <CheckCircle2 className="h-4 w-4" />
              GEMINI ROOM PICK: {aiMatch.roomName}
            </span>
            <span className="rounded-full bg-slate-950 px-2.5 py-0.5 text-[10px] font-extrabold text-white">
              {aiMatch.availableWindow}
            </span>
          </div>
          <p className="mt-1 text-xs font-bold text-slate-800">
            {aiMatch.floor} • {aiMatch.reason}
          </p>
        </motion.div>
      )}

      {/* 6 Pre-Seeded Rooms Grid */}
      <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {displayedRooms.map((room) => {
          const isMatched = aiMatch?.matchedRoomId === room.id;
          return (
            <div
              key={room.id}
              className={`rounded-2xl p-3.5 transition ${
                isMatched
                  ? "bg-[#86EFAC]/30 ring-2 ring-[#8347E5]"
                  : "bg-slate-50 ring-1 ring-slate-200/80"
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-display text-lg font-bold uppercase text-slate-950">
                  {room.name}
                </span>
                <span
                  className={`rounded-full px-2 py-0.5 text-[10px] font-extrabold ${
                    room.isFreeNow
                      ? "bg-[#86EFAC] text-slate-950"
                      : "bg-[#FEF08A] text-slate-950"
                  }`}
                >
                  {room.freeWindow}
                </span>
              </div>
              <p className="mt-1 flex items-center gap-1 text-[11px] font-semibold text-slate-500">
                <Building2 className="h-3 w-3 text-[#8347E5]" />
                {room.floor} • {room.building} ({room.capacity} seats)
              </p>
              <div className="mt-2 flex flex-wrap gap-1">
                {room.amenities.map((a) => (
                  <span
                    key={a}
                    className="rounded-full bg-white px-2 py-0.5 text-[10px] font-bold text-slate-700 ring-1 ring-slate-200"
                  >
                    {a}
                  </span>
                ))}
              </div>
              <p className="mt-2 flex items-center gap-1 text-[10px] font-semibold text-slate-500">
                <Clock className="h-3 w-3" />
                Next: {room.nextClassAt}
              </p>
            </div>
          );
        })}
      </div>
    </motion.section>
  );
}
