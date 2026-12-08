"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  Clock,
  MapPin,
  Send,
  Sparkles,
  Users,
  X,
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
  answer: RadarRecommendation | null;
  isNew?: boolean;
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

const THINKING_STATUSES = [
  "Scanning campus radar...",
  "Checking live spots...",
  "Drafting answer...",
];

const chipContainerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.06,
      delayChildren: 0.05,
    },
  },
};

const chipItemVariants = {
  hidden: { opacity: 0, y: 8, scale: 0.94 },
  visible: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: { type: "spring" as const, stiffness: 380, damping: 24 },
  },
};

function OrbiReplyBubble({
  answer,
  isNew,
  onShowOnMap,
}: {
  answer: RadarRecommendation;
  isNew?: boolean;
  onShowOnMap: () => void;
}) {
  const words = useMemo(() => answer.bestAction.split(" "), [answer.bestAction]);
  const [visibleCount, setVisibleCount] = useState<number>(
    isNew ? 1 : words.length
  );

  useEffect(() => {
    if (!isNew) return;
    const interval = window.setInterval(() => {
      setVisibleCount((prev) => {
        if (prev >= words.length) {
          window.clearInterval(interval);
          return prev;
        }
        return prev + 1;
      });
    }, 26);

    return () => window.clearInterval(interval);
  }, [isNew, words.length]);

  const isStreaming = isNew && visibleCount < words.length;
  const displayedText = isStreaming
    ? words.slice(0, visibleCount).join(" ")
    : answer.bestAction;

  return (
    <motion.div
      initial={{ opacity: 0, x: -24, y: 12, scale: 0.94 }}
      animate={{ opacity: 1, x: 0, y: 0, scale: 1 }}
      transition={{ type: "spring", stiffness: 360, damping: 24 }}
      className="flex items-start gap-2 transform-gpu"
    >
      {/* Mini ORBI avatar badge with arrival bounce */}
      <motion.div
        initial={isNew ? { y: 0, scale: 0.8 } : false}
        animate={
          isNew
            ? { y: [0, -6, 0], scale: [0.9, 1.15, 1] }
            : { y: 0, scale: 1 }
        }
        transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
        className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#86EFAC] to-cyan-300 text-slate-950 shadow-sm ring-2 ring-white transform-gpu"
      >
        <Sparkles className="h-3.5 w-3.5" />
      </motion.div>

      <div className="min-w-0 flex-1 rounded-2xl rounded-tl-sm bg-white p-3.5 shadow-sm ring-1 ring-slate-200">
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1 text-[11px] font-extrabold uppercase text-[#FF4D2D]">
            <MapPin className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate">{answer.recommendedSpot}</span>
          </span>
          <span className="shrink-0 rounded-full bg-[#86EFAC] px-2 py-0.5 text-[10px] font-extrabold text-slate-950">
            {answer.estimatedTimeSaved}
          </span>
        </div>

        <p className="mt-1.5 text-xs leading-relaxed text-slate-700">
          {displayedText}
          {isStreaming && (
            <motion.span
              animate={{ opacity: [1, 0.15, 1] }}
              transition={{ duration: 0.55, repeat: Infinity }}
              className="ml-1 inline-block h-2 w-2 rounded-full bg-cyan-400 align-middle"
              aria-hidden="true"
            />
          )}
        </p>

        <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2 text-[10px] font-bold text-slate-500">
            <span className="inline-flex items-center gap-1 rounded-full bg-[#FEF08A] px-2 py-0.5 text-slate-950">
              <Users className="h-3 w-3" />
              {answer.crowdLevel}
            </span>
            <span className="inline-flex items-center gap-1">
              <Clock className="h-3 w-3 text-[#8347E5]" />
              {answer.proTip}
            </span>
          </div>

          {!isStreaming && (
            <motion.button
              type="button"
              initial={{ opacity: 0, scale: 0.88, y: 6 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              transition={{
                type: "spring",
                stiffness: 420,
                damping: 22,
                delay: 0.08,
              }}
              whileHover={{ scale: 1.04 }}
              whileTap={{ scale: 0.95 }}
              onClick={onShowOnMap}
              className="inline-flex items-center gap-1 rounded-full bg-[#EDE9FE] px-2.5 py-1 text-[10px] font-extrabold text-[#6D28D9] transition-colors hover:bg-[#7C3AED] hover:text-white transform-gpu"
            >
              Show on Map →
            </motion.button>
          )}
        </div>
      </div>
    </motion.div>
  );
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
  const [isInputFocused, setIsInputFocused] = useState(false);
  const [sendLaunchKey, setSendLaunchKey] = useState(0);
  const [thinkingIdx, setThinkingIdx] = useState(0);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const turnCounterRef = useRef(0);

  const [turns, setTurns] = useState<ChatTurn[]>([
    {
      id: "welcome-turn",
      query: "Hey Orbi, what's the fastest spot on campus right now?",
      isNew: false,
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

  // Cycle thinking micro-status text while ORBI is working
  useEffect(() => {
    if (!isSending) return;
    const timer = window.setInterval(() => {
      setThinkingIdx((prev) => (prev + 1) % THINKING_STATUSES.length);
    }, 1350);
    return () => window.clearInterval(timer);
  }, [isSending]);

  // Smooth auto-scroll whenever messages or thinking state update
  useEffect(() => {
    if (!isOpen) return;
    const raf = window.requestAnimationFrame(() => {
      messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    });
    return () => window.cancelAnimationFrame(raf);
  }, [isOpen, turns, isSending]);

  async function askOrbi(customText?: string) {
    const q = (customText ?? input).trim();
    if (!q || isSending) return;
    if (!customText) {
      setInput("");
      setSendLaunchKey((k) => k + 1);
    }

    turnCounterRef.current += 1;
    const turnId = `orbi-${turnCounterRef.current}`;
    setThinkingIdx(0);
    setTurns((prev) => [
      ...prev,
      { id: turnId, query: q, answer: null, isNew: true },
    ]);
    setIsSending(true);
    onThinkingChange?.(true);

    const rec = await callGeminiAI("radar", {
      query: q,
      libraryZones,
      canteenStalls,
    });

    setTurns((prev) =>
      prev.map((t) => (t.id === turnId ? { ...t, answer: rec } : t))
    );
    onRecommendation?.(rec);
    onAwardXp(10, "Asked ORBI AI");
    setIsSending(false);
    onThinkingChange?.(false);
  }

  useEffect(() => {
    if (!externalQuery?.text) return;
    let cancelled = false;
    const turnId = `orbi-ext-${externalQuery.id}`;
    const run = async () => {
      setThinkingIdx(0);
      setTurns((prev) => [
        ...prev,
        { id: turnId, query: externalQuery.text, answer: null, isNew: true },
      ]);
      setIsSending(true);
      onThinkingChange?.(true);
      const rec = await callGeminiAI("radar", {
        query: externalQuery.text,
        libraryZones,
        canteenStalls,
      });
      if (cancelled) return;
      setTurns((prev) =>
        prev.map((t) => (t.id === turnId ? { ...t, answer: rec } : t))
      );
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

  const hasText = input.trim().length > 0;

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="fixed inset-0 z-50 flex justify-end bg-slate-950/55"
          onClick={onClose}
        >
          <motion.aside
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "spring", stiffness: 320, damping: 30 }}
            className="flex h-full w-full max-w-md flex-col bg-white text-slate-900 shadow-2xl transform-gpu will-change-transform"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="bg-gradient-to-r from-[#8347E5] via-[#7535DF] to-[#6D28D9] p-5 text-white">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="relative flex h-10 w-10 items-center justify-center">
                    {isSending && (
                      <motion.span
                        animate={{
                          scale: [1, 1.36, 1],
                          opacity: [0.85, 0.1, 0.85],
                        }}
                        transition={{
                          duration: 1.35,
                          repeat: Infinity,
                          ease: "easeInOut",
                        }}
                        className="absolute inset-0 rounded-full ring-2 ring-cyan-300 transform-gpu"
                      />
                    )}
                    <div
                      className={`relative flex h-10 w-10 items-center justify-center rounded-full bg-[#86EFAC] text-slate-950 shadow-md transition-shadow ${
                        isSending ? "ring-2 ring-cyan-300" : ""
                      }`}
                    >
                      <Sparkles className="h-5 w-5" />
                    </div>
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
                  className="rounded-full bg-white/15 p-2 text-white transition hover:bg-white/25 active:scale-95"
                  aria-label="Close ORBI"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Chat History */}
            <div className="flex-1 space-y-4 overflow-y-auto bg-slate-50 p-4">
              <AnimatePresence initial={false}>
                {turns.map((turn) => (
                  <div key={turn.id} className="space-y-2.5">
                    {/* User Message Bubble */}
                    <motion.div
                      initial={{ opacity: 0, x: 24, y: 12, scale: 0.92 }}
                      animate={{ opacity: 1, x: 0, y: 0, scale: 1 }}
                      transition={{
                        type: "spring",
                        stiffness: 380,
                        damping: 24,
                      }}
                      className="flex justify-end transform-gpu"
                    >
                      <div className="max-w-[85%] rounded-2xl rounded-tr-sm bg-[#8347E5] px-3.5 py-2.5 text-xs font-semibold text-white shadow-sm">
                        {turn.query}
                      </div>
                    </motion.div>

                    {/* ORBI Reply Bubble */}
                    {turn.answer && (
                      <OrbiReplyBubble
                        answer={turn.answer}
                        isNew={turn.isNew}
                        onShowOnMap={() => {
                          onRecommendation?.(turn.answer!);
                          onClose();
                        }}
                      />
                    )}
                  </div>
                ))}

                {/* Animated "ORBI IS THINKING" Wave & Shimmer Bubble */}
                {isSending && (
                  <motion.div
                    key="orbi-thinking-bubble"
                    initial={{ opacity: 0, x: -18, y: 10, scale: 0.94 }}
                    animate={{ opacity: 1, x: 0, y: 0, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.94 }}
                    transition={{ type: "spring", stiffness: 360, damping: 26 }}
                    className="flex items-start gap-2 transform-gpu"
                  >
                    <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-cyan-300 to-[#86EFAC] text-slate-950 shadow-sm ring-2 ring-white">
                      <Sparkles className="h-3.5 w-3.5" />
                    </div>

                    <motion.div
                      animate={{ opacity: [0.85, 1, 0.85] }}
                      transition={{
                        duration: 1.6,
                        repeat: Infinity,
                        ease: "easeInOut",
                      }}
                      className="rounded-2xl rounded-tl-sm bg-gradient-to-r from-cyan-400 via-[#8347E5] to-cyan-400 p-[1.5px] shadow-sm transform-gpu"
                    >
                      <div className="flex items-center gap-3 rounded-[14px] bg-white px-3.5 py-2.5">
                        {/* 3 Staggered Audio-Wave Bars */}
                        <div
                          className="flex h-4 items-center gap-1"
                          aria-hidden="true"
                        >
                          {[0, 1, 2].map((bar) => (
                            <motion.span
                              key={bar}
                              animate={{ scaleY: [0.35, 1, 0.35] }}
                              transition={{
                                duration: 0.72,
                                repeat: Infinity,
                                delay: bar * 0.14,
                                ease: "easeInOut",
                              }}
                              className="h-4 w-1 origin-center rounded-full bg-gradient-to-t from-[#7C3AED] to-cyan-400 transform-gpu"
                            />
                          ))}
                        </div>

                        {/* Cycling Micro-Status Text */}
                        <div className="min-w-[148px] overflow-hidden">
                          <AnimatePresence mode="popLayout" initial={false}>
                            <motion.span
                              key={THINKING_STATUSES[thinkingIdx]}
                              initial={{ opacity: 0, y: 5 }}
                              animate={{ opacity: 1, y: 0 }}
                              exit={{ opacity: 0, y: -5 }}
                              transition={{ duration: 0.2 }}
                              className="block text-xs font-bold text-[#6D28D9]"
                            >
                              {THINKING_STATUSES[thinkingIdx]}
                            </motion.span>
                          </AnimatePresence>
                        </div>
                      </div>
                    </motion.div>
                  </motion.div>
                )}
              </AnimatePresence>

              <div ref={messagesEndRef} />
            </div>

            {/* 3 Sample Prompt Chips + Tactile Input Bar */}
            <div className="border-t border-slate-200 bg-white p-4">
              <p className="mb-2 text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
                Try asking ORBI:
              </p>

              <motion.div
                variants={chipContainerVariants}
                initial="hidden"
                animate="visible"
                className="mb-3 flex flex-wrap gap-1.5"
              >
                {ORBI_PROMPT_CHIPS.map((chip) => (
                  <motion.button
                    key={chip}
                    type="button"
                    variants={chipItemVariants}
                    whileHover={{ y: -2, scale: 1.03 }}
                    whileTap={{ scale: 0.95 }}
                    disabled={isSending}
                    onClick={() => void askOrbi(chip)}
                    className="rounded-full bg-[#EDE9FE] px-3 py-1 text-left text-[11px] font-bold text-[#6D28D9] transition-colors hover:bg-[#86EFAC] hover:text-slate-950 disabled:opacity-60 transform-gpu"
                  >
                    {chip}
                  </motion.button>
                ))}
              </motion.div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void askOrbi();
                }}
                className="flex items-center gap-2"
              >
                {/* Animated glowing purple/cyan focus ring */}
                <div className="relative flex-1">
                  <motion.div
                    animate={{
                      opacity: isInputFocused || hasText ? 1 : 0,
                      scale: isInputFocused ? 1 : 0.985,
                    }}
                    transition={{ duration: 0.18 }}
                    className="pointer-events-none absolute -inset-[2px] rounded-full bg-gradient-to-r from-[#7C3AED] via-cyan-400 to-[#7C3AED] opacity-0 transform-gpu"
                    aria-hidden="true"
                  />
                  <input
                    type="text"
                    value={input}
                    onFocus={() => setIsInputFocused(true)}
                    onBlur={() => setIsInputFocused(false)}
                    onChange={(e) => setInput(e.target.value)}
                    placeholder="Ask anything about JNCT campus..."
                    className="relative w-full rounded-full bg-slate-100 px-4 py-2.5 text-xs font-semibold text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none"
                  />
                </div>

                {/* Tactile Send Button with Electric Purple Pop & Paper-Plane Launch */}
                <motion.button
                  type="submit"
                  disabled={isSending}
                  whileHover={{ scale: 1.04 }}
                  whileTap={{ scale: 0.93 }}
                  animate={
                    hasText && !isSending
                      ? { scale: [1, 1.04, 1] }
                      : { scale: 1 }
                  }
                  transition={
                    hasText && !isSending
                      ? { duration: 1.4, repeat: Infinity, ease: "easeInOut" }
                      : { duration: 0.15 }
                  }
                  className={`inline-flex items-center gap-1.5 overflow-hidden rounded-full px-4 py-2.5 text-xs font-extrabold text-white shadow-md transition-colors disabled:opacity-60 transform-gpu ${
                    hasText
                      ? "bg-[#7C3AED] hover:bg-[#6D28D9]"
                      : "bg-[#FF4D2D] hover:brightness-110"
                  }`}
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  <motion.span
                    key={sendLaunchKey}
                    initial={
                      sendLaunchKey > 0
                        ? { x: 0, y: 0, opacity: 1 }
                        : false
                    }
                    animate={
                      sendLaunchKey > 0
                        ? { x: [0, 14, -10, 0], y: [0, -14, 10, 0], opacity: [1, 0, 0, 1] }
                        : { x: 0, y: 0, opacity: 1 }
                    }
                    transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1] }}
                    className="inline-flex transform-gpu"
                  >
                    <Send className="h-3.5 w-3.5" />
                  </motion.span>
                </motion.button>
              </form>
            </div>
          </motion.aside>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
