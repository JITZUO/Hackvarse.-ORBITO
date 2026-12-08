"use client";

import React, { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  Clock,
  MapPin,
  Send,
  Sparkles,
  Users,
  X,
  Zap,
} from "lucide-react";
import {
  ORBI_PROMPT_CHIPS,
  type CanteenStall,
  type LibraryZone,
  type RadarRecommendation,
} from "@/data/campusMockData";
import { callGeminiAI } from "@/lib/campusAiClient";

interface ChatTurn {
  id: string;
  query: string;
  answer: RadarRecommendation;
}

interface OrbiDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  libraryZones: LibraryZone[];
  canteenStalls: CanteenStall[];
  externalQuery?: { id: number; text: string } | null;
  onRecommendation?: (rec: RadarRecommendation) => void;
  onThinkingChange?: (thinking: boolean) => void;
  onAwardXp: (amount: number, reason: string) => void;
}

export default function OrbiDrawer({
  isOpen,
  onClose,
  libraryZones,
  canteenStalls,
  externalQuery,
  onRecommendation,
  onThinkingChange,
  onAwardXp,
}: OrbiDrawerProps) {
  const [input, setInput] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [turns, setTurns] = useState<ChatTurn[]>([
    {
      id: "welcome-turn",
      query: "Hey Orbi, what's the fastest spot on campus right now?",
      answer: {
        bestAction:
          "CS Block Quiet Reading Pod has 19 open seats with chargers, and Nescafé Kiosk has only a 3-min wait!",
        recommendedSpot: "CS BLOCK POD • 1 MIN WALK",
        estimatedTimeSaved: "~12 mins saved",
        crowdLevel: "Low Crowd",
        proTip: "Tap any prompt chip below or ask in English / Hinglish.",
        fallbackUsed: false,
      },
    },
  ]);

  async function askOrbi(customText?: string) {
    const q = (customText ?? input).trim();
    if (!q || isSending) return;
    if (!customText) setInput("");
    setIsSending(true);
    onThinkingChange?.(true);

    const rec = await callGeminiAI("radar", {
      query: q,
      libraryZones,
      canteenStalls,
    });

    setTurns((prev) => [
      ...prev,
      {
        id: `orbi-${Date.now()}`,
        query: q,
        answer: rec,
      },
    ]);
    onRecommendation?.(rec);
    onAwardXp(10, "Asked ORBI AI");
    setIsSending(false);
    onThinkingChange?.(false);
  }

  useEffect(() => {
    if (!externalQuery?.text) return;
    let cancelled = false;
    const run = async () => {
      setIsSending(true);
      onThinkingChange?.(true);
      const rec = await callGeminiAI("radar", {
        query: externalQuery.text,
        libraryZones,
        canteenStalls,
      });
      if (cancelled) return;
      setTurns((prev) => [
        ...prev,
        {
          id: `orbi-ext-${externalQuery.id}`,
          query: externalQuery.text,
          answer: rec,
        },
      ]);
      onRecommendation?.(rec);
      setIsSending(false);
      onThinkingChange?.(false);
    };
    void run();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [externalQuery?.id]);

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex justify-end bg-slate-950/55 backdrop-blur-sm"
          onClick={onClose}
        >
          <motion.aside
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "spring", stiffness: 310, damping: 30 }}
            className="flex h-full w-full max-w-md flex-col bg-white text-slate-900 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="bg-gradient-to-r from-[#8347E5] via-[#7535DF] to-[#6D28D9] p-5 text-white">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#86EFAC] text-slate-950 shadow-md">
                    <Sparkles className="h-5 w-5" />
                  </div>
                  <div>
                    <h2 className="font-display text-2xl font-bold uppercase leading-none">
                      ORBI AI ASSISTANT
                    </h2>
                    <p className="mt-1 text-[11px] font-medium text-[#FEF08A]">
                      Seats • Canteen • Rooms • Notes • Market
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={onClose}
                  className="rounded-full bg-white/15 p-2 text-white transition hover:bg-white/25"
                  aria-label="Close ORBI"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Chat History */}
            <div className="flex-1 space-y-4 overflow-y-auto bg-slate-50 p-4">
              {turns.map((turn) => (
                <div key={turn.id} className="space-y-2">
                  <div className="flex justify-end">
                    <div className="max-w-[85%] rounded-2xl rounded-tr-sm bg-[#8347E5] px-3.5 py-2.5 text-xs font-semibold text-white shadow-sm">
                      {turn.query}
                    </div>
                  </div>

                  <div className="rounded-2xl rounded-tl-sm bg-white p-3.5 shadow-sm ring-1 ring-slate-200">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1 text-[11px] font-extrabold uppercase text-[#FF4D2D]">
                        <MapPin className="h-3.5 w-3.5" />
                        {turn.answer.recommendedSpot}
                      </span>
                      <span className="rounded-full bg-[#86EFAC] px-2 py-0.5 text-[10px] font-extrabold text-slate-950">
                        {turn.answer.estimatedTimeSaved}
                      </span>
                    </div>
                    <p className="mt-1.5 text-xs leading-relaxed text-slate-700">
                      {turn.answer.bestAction}
                    </p>
                    <div className="mt-2 flex flex-wrap items-center gap-2 text-[10px] font-bold text-slate-500">
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#FEF08A] px-2 py-0.5 text-slate-950">
                        <Users className="h-3 w-3" />
                        {turn.answer.crowdLevel}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Clock className="h-3 w-3 text-[#8347E5]" />
                        {turn.answer.proTip}
                      </span>
                    </div>
                  </div>
                </div>
              ))}

              {isSending && (
                <div className="flex items-center gap-2 rounded-2xl bg-white p-3 text-xs font-bold text-[#6D28D9] ring-1 ring-purple-100">
                  <Sparkles className="h-4 w-4 animate-spin" />
                  ORBI is scanning live campus telemetry...
                </div>
              )}
            </div>

            {/* 3 Sample Prompt Chips + Input */}
            <div className="border-t border-slate-200 bg-white p-4">
              <p className="mb-2 text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
                Try asking ORBI:
              </p>
              <div className="mb-3 flex flex-wrap gap-1.5">
                {ORBI_PROMPT_CHIPS.map((chip) => (
                  <button
                    key={chip}
                    type="button"
                    disabled={isSending}
                    onClick={() => void askOrbi(chip)}
                    className="rounded-full bg-[#EDE9FE] px-3 py-1 text-left text-[11px] font-bold text-[#6D28D9] transition hover:bg-[#86EFAC] hover:text-slate-950 active:scale-95"
                  >
                    {chip}
                  </button>
                ))}
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void askOrbi();
                }}
                className="flex gap-2"
              >
                <input
                  type="text"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder="Ask anything about JNCT campus..."
                  className="flex-1 rounded-full bg-slate-100 px-4 py-2.5 text-xs font-semibold text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#8347E5]"
                />
                <button
                  type="submit"
                  disabled={isSending}
                  className="inline-flex items-center gap-1 rounded-full bg-[#FF4D2D] px-4 py-2.5 text-xs font-extrabold text-white shadow-md transition hover:brightness-110 active:scale-95 disabled:opacity-60"
                >
                  <Zap className="h-3.5 w-3.5" />
                  <Send className="h-3.5 w-3.5" />
                </button>
              </form>
            </div>
          </motion.aside>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
