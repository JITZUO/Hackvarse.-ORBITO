"use client";

import React, { useState, useSyncExternalStore } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Check, Send, Sparkles, X } from "lucide-react";
import type { CampusRequest } from "@/data/campusMockData";
import {
  addQuickReplyToRequest,
  addSentRequest,
  getRequestsServerSnapshot,
  getRequestsSnapshot,
  subscribeRequests,
  updateRequestStatus,
} from "@/lib/requestsStore";

interface RequestsDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  onToast: (msg: string) => void;
  onAwardXp: (amount: number, reason: string) => void;
}

const ENVELOPE_PALETTES = [
  {
    bg: "bg-[#7C3AED]",
    flapColor: "#6D28D9",
    foldColor: "rgba(255,255,255,0.22)",
    textColor: "text-white",
    subColor: "text-purple-100",
    tilt: "-rotate-1",
  },
  {
    bg: "bg-[#F43F5E]",
    flapColor: "#E11D48",
    foldColor: "rgba(255,255,255,0.25)",
    textColor: "text-white",
    subColor: "text-rose-100",
    tilt: "rotate-1",
  },
  {
    bg: "bg-[#FACC15]",
    flapColor: "#EAB308",
    foldColor: "rgba(15,23,42,0.16)",
    textColor: "text-slate-950",
    subColor: "text-slate-800",
    tilt: "-rotate-1",
  },
];

const SUGGESTED_PEERS = [
  {
    id: "sp-1",
    name: "Ananya Verma",
    initials: "AV",
    avatarBg: "bg-[#7C3AED] text-white",
    branchSem: "CSE • 5th Sem",
    tags: ["DSA", "Notes", "Python"],
  },
  {
    id: "sp-2",
    name: "Rohan Mehta",
    initials: "RM",
    avatarBg: "bg-[#F43F5E] text-white",
    branchSem: "CSE • 3rd Sem",
    tags: ["Hackathon", "Unity 3D"],
  },
  {
    id: "sp-3",
    name: "Zoya Khan",
    initials: "ZK",
    avatarBg: "bg-[#FACC15] text-slate-950",
    branchSem: "AI & DS • 5th Sem",
    tags: ["Python", "DSA", "Notes"],
  },
  {
    id: "sp-4",
    name: "Karthik Nair",
    initials: "KN",
    avatarBg: "bg-[#86EFAC] text-slate-950",
    branchSem: "ECE • 7th Sem",
    tags: ["Unity 3D", "Hackathon"],
  },
];

const TAG_PILL_COLORS = [
  "bg-[#EDE9FE] text-[#6D28D9]",
  "bg-[#FFE4E6] text-[#BE123C]",
  "bg-[#FEF9C3] text-amber-900",
  "bg-[#DCFCE7] text-emerald-800",
];

export default function RequestsDrawer({
  isOpen,
  onClose,
  onToast,
  onAwardXp,
}: RequestsDrawerProps) {
  const requests = useSyncExternalStore(
    subscribeRequests,
    getRequestsSnapshot,
    getRequestsServerSnapshot
  );

  const [filterTab, setFilterTab] = useState<"new" | "incoming" | "sent">(
    "new"
  );
  const [openingId, setOpeningId] = useState<string | null>(null);
  const [openLetter, setOpenLetter] = useState<CampusRequest | null>(null);
  const [showReplyBox, setShowReplyBox] = useState(false);
  const [replyText, setReplyText] = useState("");
  const [showAllPeers, setShowAllPeers] = useState(false);
  const [sentPeerIds, setSentPeerIds] = useState<string[]>([]);

  const incoming = requests.filter((r) => r.direction === "incoming");
  const newLetters = incoming.filter((r) => r.status === "Pending");
  const sentMail = requests.filter((r) => r.direction === "sent");

  const visibleEnvelopes =
    filterTab === "new" ? newLetters : filterTab === "incoming" ? incoming : [];

  function handleOpenEnvelope(req: CampusRequest) {
    if (openingId) return;
    setOpeningId(req.id);
    window.setTimeout(() => {
      setOpenLetter(req);
      setShowReplyBox(false);
      setReplyText("");
      setOpeningId(null);
    }, 420);
  }

  function handleDeclineLetter(req: CampusRequest) {
    updateRequestStatus(req.id, "Declined", "Maybe next time!");
    onToast(`Declined letter from ${req.personName}.`);
    setOpenLetter(null);
  }

  function handleAcceptAndReply(req: CampusRequest) {
    if (!showReplyBox) {
      updateRequestStatus(
        req.id,
        "Accepted",
        "Accepted! Let's meet near Central Library."
      );
      onAwardXp(15, `Accepted ${req.personName}`);
      onToast(`✅ Accepted! Type a quick note back to ${req.personName}.`);
      setShowReplyBox(true);
      setOpenLetter((curr) =>
        curr
          ? {
              ...curr,
              status: "Accepted",
              replyNote: "Accepted! Let's meet near Central Library.",
            }
          : null
      );
      return;
    }

    const msg = replyText.trim();
    if (!msg) {
      setOpenLetter(null);
      return;
    }
    addQuickReplyToRequest(req.id, msg);
    onToast(`✉️ Reply sent to ${req.personName}!`);
    setReplyText("");
    setShowReplyBox(false);
    setOpenLetter(null);
  }

  function handleSendPeerLetter(peer: (typeof SUGGESTED_PEERS)[number]) {
    if (sentPeerIds.includes(peer.id)) return;
    addSentRequest({
      kind: "Peer",
      personName: peer.name,
      summary: `Letter to ${peer.name} (${peer.branchSem})`,
      detail: `Hey ${peer.name.split(" ")[0]}! Saw your ${peer.tags.join(", ")} interests on ORBITO — let's connect!`,
    });
    setSentPeerIds((prev) => [...prev, peer.id]);
    onAwardXp(10, `Sent letter to ${peer.name}`);
    onToast(`Letter sent to ${peer.name}! ✉️`);
  }

  const displayedPeers = showAllPeers
    ? SUGGESTED_PEERS
    : SUGGESTED_PEERS.slice(0, 2);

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
            transition={{ type: "spring", stiffness: 300, damping: 29 }}
            className="relative flex h-full w-full max-w-lg flex-col bg-[#FAFAFC] text-slate-900 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            {/* 1. HEADER (Handwritten "Campus Mail" + Underline + Avatar + Filter Bar) */}
            <div className="border-b border-slate-200/80 bg-[#FAFAFC] px-6 pb-4 pt-5">
              <div className="flex items-center justify-between gap-3">
                <div className="relative">
                  <h2 className="font-handwritten text-4xl font-bold leading-none text-slate-950">
                    Campus Mail
                  </h2>
                  {/* Hand-drawn Underline Accent */}
                  <svg
                    viewBox="0 0 180 14"
                    fill="none"
                    className="mt-0.5 h-3 w-40"
                  >
                    <path
                      d="M3 9 C 45 2, 115 12, 176 4"
                      stroke="#7C3AED"
                      strokeWidth="3.5"
                      strokeLinecap="round"
                    />
                  </svg>
                </div>

                <div className="flex items-center gap-2.5">
                  <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#7C3AED] text-xs font-extrabold text-white ring-2 ring-[#FEF08A] shadow-md">
                    AS
                  </div>
                  <button
                    type="button"
                    onClick={onClose}
                    className="flex h-9 w-9 items-center justify-center rounded-full bg-slate-200/80 text-slate-700 transition hover:bg-slate-300"
                    aria-label="Close Campus Mail"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </div>

              {/* Subtle Filter Bar */}
              <div className="mt-4 flex flex-wrap gap-2">
                {(
                  [
                    { id: "new", label: `New Letters (${newLetters.length})` },
                    {
                      id: "incoming",
                      label: `Incoming Requests (${incoming.length})`,
                    },
                    { id: "sent", label: `Sent (${sentMail.length})` },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setFilterTab(tab.id)}
                    className={`rounded-full px-3.5 py-1.5 text-xs font-extrabold transition ${
                      filterTab === tab.id
                        ? "bg-slate-950 text-white shadow-sm"
                        : "bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-100"
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Scrollable Body */}
            <div className="flex-1 space-y-6 overflow-y-auto px-6 py-5">
              {/* 2. STACKED COLORFUL ENVELOPES (Electric Purple, Hot Coral-Pink, Warm Yellow) */}
              {filterTab !== "sent" ? (
                visibleEnvelopes.length === 0 ? (
                  <div className="rounded-3xl bg-white p-8 text-center ring-1 ring-slate-200">
                    <p className="font-handwritten text-2xl font-bold text-slate-800">
                      All envelopes opened! ✉️
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                      Switch to Incoming Requests or send a letter to a peer
                      below.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {visibleEnvelopes.map((req, idx) => {
                      const palette =
                        ENVELOPE_PALETTES[idx % ENVELOPE_PALETTES.length];
                      const isOpening = openingId === req.id;

                      return (
                        <motion.div
                          key={req.id}
                          initial={{ opacity: 0, y: 18 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ delay: idx * 0.06 }}
                          whileHover={{ y: -5, rotate: 0, scale: 1.01 }}
                          onClick={() => handleOpenEnvelope(req)}
                          className={`group relative cursor-pointer overflow-hidden rounded-3xl p-5 shadow-xl transition-shadow hover:shadow-2xl ${palette.bg} ${palette.textColor} ${palette.tilt}`}
                          style={{ minHeight: "152px" }}
                        >
                          {/* Animated Sliding White Lined Letter Card peeking out on open */}
                          <motion.div
                            initial={{ y: 40, opacity: 0 }}
                            animate={
                              isOpening
                                ? { y: -22, opacity: 1 }
                                : { y: 40, opacity: 0 }
                            }
                            transition={{
                              type: "spring",
                              stiffness: 280,
                              damping: 22,
                            }}
                            className="pointer-events-none absolute inset-x-6 top-3 h-24 rounded-t-xl bg-white p-3 text-slate-800 shadow-lg"
                          >
                            <p className="font-handwritten text-base font-bold">
                              Dear Aarav, {req.summary}
                            </p>
                          </motion.div>

                          {/* Geometric Folded Envelope Flap Lines */}
                          <motion.div
                            animate={
                              isOpening
                                ? { scaleY: -0.7, y: -12 }
                                : { scaleY: 1, y: 0 }
                            }
                            transition={{ duration: 0.32 }}
                            style={{ transformOrigin: "top center" }}
                            className="pointer-events-none absolute inset-x-0 top-0"
                          >
                            <svg
                              viewBox="0 0 400 90"
                              fill="none"
                              className="h-20 w-full"
                              preserveAspectRatio="none"
                            >
                              <path
                                d="M0 0 L200 78 L400 0 Z"
                                fill={palette.flapColor}
                              />
                              <path
                                d="M0 0 L200 78 L400 0"
                                stroke={palette.foldColor}
                                strokeWidth="2.5"
                              />
                            </svg>
                          </motion.div>

                          {/* Bottom Diagonal Envelope Fold Lines */}
                          <svg
                            viewBox="0 0 400 150"
                            fill="none"
                            className="pointer-events-none absolute inset-0 h-full w-full"
                            preserveAspectRatio="none"
                          >
                            <line
                              x1="0"
                              y1="150"
                              x2="155"
                              y2="70"
                              stroke={palette.foldColor}
                              strokeWidth="2"
                            />
                            <line
                              x1="400"
                              y1="150"
                              x2="245"
                              y2="70"
                              stroke={palette.foldColor}
                              strokeWidth="2"
                            />
                          </svg>

                          {/* Top-Left Kind + Status Pill */}
                          <div className="relative z-10 flex items-center justify-between">
                            <span className="rounded-full bg-white/25 px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider backdrop-blur-sm">
                              {req.kind}
                            </span>
                            <span className="rounded-full bg-slate-950/20 px-2.5 py-0.5 text-[10px] font-extrabold">
                              {req.status === "Pending"
                                ? "Tap to Open ✉️"
                                : req.status}
                            </span>
                          </div>

                          {/* Envelope Subject Preview */}
                          <div className="relative z-10 mt-6 pr-36">
                            <p className="font-handwritten text-2xl font-bold leading-tight">
                              {req.summary}
                            </p>
                            <p
                              className={`mt-1 line-clamp-1 text-[11px] font-medium ${palette.subColor}`}
                            >
                              {req.detail}
                            </p>
                          </div>

                          {/* White Perforated Postage-Stamp Sticker on Bottom-Right */}
                          <div className="relative z-10 ml-auto mt-3 flex w-fit items-center gap-2 rounded-lg border-2 border-dashed border-slate-300 bg-white px-2.5 py-1.5 text-slate-900 shadow-md sm:absolute sm:bottom-3.5 sm:right-3.5 sm:mt-0">
                            <div className="flex h-7 w-7 items-center justify-center rounded-full border-2 border-dotted border-[#7C3AED] text-[8px] font-extrabold uppercase text-[#7C3AED]">
                              JNCT
                            </div>
                            <div className="leading-tight">
                              <p className="font-handwritten text-sm font-bold text-slate-950">
                                {req.personName.split(" ")[0]} • CSE 3rd Sem
                              </p>
                              <p className="text-[9px] font-bold text-slate-400">
                                {req.createdAt}
                              </p>
                            </div>
                          </div>
                        </motion.div>
                      );
                    })}
                  </div>
                )
              ) : (
                /* Sent Mail List */
                <div className="space-y-3">
                  {sentMail.map((req) => (
                    <div
                      key={req.id}
                      className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="rounded-full bg-[#EDE9FE] px-2.5 py-0.5 text-[10px] font-extrabold text-[#6D28D9]">
                          {req.kind} • To {req.personName}
                        </span>
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[10px] font-extrabold ${
                            req.status === "Accepted"
                              ? "bg-[#86EFAC] text-slate-950"
                              : req.status === "Declined"
                                ? "bg-rose-100 text-rose-700"
                                : "bg-[#FEF08A] text-slate-950"
                          }`}
                        >
                          {req.status}
                        </span>
                      </div>
                      <p className="font-handwritten mt-1.5 text-xl font-bold text-slate-950">
                        {req.summary}
                      </p>
                      <p className="text-xs text-slate-600">{req.detail}</p>
                      {req.replyNote && (
                        <p className="mt-2 rounded-xl bg-emerald-50 px-3 py-1.5 text-[11px] font-semibold text-emerald-800">
                          Reply: &ldquo;{req.replyNote}&rdquo;
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              )}

              {/* 4. "SUGGESTED CAMPUS PEERS" SECTION BELOW ENVELOPES */}
              <section className="pt-2">
                <div className="mb-3 flex items-center justify-between">
                  <div className="flex items-center gap-1.5">
                    <Sparkles className="h-4 w-4 text-[#7C3AED]" />
                    <h3 className="text-sm font-extrabold uppercase tracking-wider text-slate-900">
                      Suggested Campus Peers
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowAllPeers((v) => !v)}
                    className="rounded-full bg-white px-3 py-1 text-[11px] font-extrabold text-[#7C3AED] ring-1 ring-purple-200 transition hover:bg-[#EDE9FE]"
                  >
                    {showAllPeers ? "Show less" : "Show all"}
                  </button>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {displayedPeers.map((peer) => {
                    const isSent = sentPeerIds.includes(peer.id);
                    return (
                      <div
                        key={peer.id}
                        className="flex flex-col justify-between rounded-2xl bg-white p-3.5 shadow-sm ring-1 ring-slate-200/90"
                      >
                        <div>
                          <div className="flex items-center gap-2.5">
                            <div
                              className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-extrabold ${peer.avatarBg}`}
                            >
                              {peer.initials}
                            </div>
                            <div className="min-w-0">
                              <p className="truncate text-xs font-extrabold text-slate-950">
                                {peer.name}
                              </p>
                              <p className="text-[11px] font-semibold text-slate-500">
                                {peer.branchSem}
                              </p>
                            </div>
                          </div>

                          <div className="mt-2.5 flex flex-wrap gap-1">
                            {peer.tags.map((tag, tIdx) => (
                              <span
                                key={tag}
                                className={`rounded-full px-2 py-0.5 text-[10px] font-extrabold ${TAG_PILL_COLORS[tIdx % TAG_PILL_COLORS.length]}`}
                              >
                                {tag}
                              </span>
                            ))}
                          </div>
                        </div>

                        <button
                          type="button"
                          disabled={isSent}
                          onClick={() => handleSendPeerLetter(peer)}
                          className={`mt-3 w-full rounded-full py-1.5 text-[11px] font-extrabold transition active:scale-95 ${
                            isSent
                              ? "bg-[#86EFAC] text-slate-950"
                              : "bg-slate-950 text-white hover:bg-[#7C3AED]"
                          }`}
                        >
                          {isSent ? "Letter Sent ✓" : "Send Letter ✉️"}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </section>
            </div>

            {/* 3. FULL LINED LETTER VIEW (MODAL / EXPANDED CARD) */}
            <AnimatePresence>
              {openLetter && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="absolute inset-0 z-30 flex items-center justify-center bg-slate-950/55 p-4 backdrop-blur-sm"
                  onClick={() => setOpenLetter(null)}
                >
                  <motion.div
                    initial={{ y: 50, scale: 0.94, opacity: 0 }}
                    animate={{ y: 0, scale: 1, opacity: 1 }}
                    exit={{ y: 50, scale: 0.94, opacity: 0 }}
                    transition={{ type: "spring", stiffness: 300, damping: 24 }}
                    className="w-full max-w-md overflow-hidden rounded-3xl bg-[#FFFDF9] p-6 text-slate-900 shadow-2xl ring-1 ring-slate-200"
                    onClick={(e) => e.stopPropagation()}
                  >
                    {/* Top Bar: Handwritten "Letter" Title + Circular "×" Close Button */}
                    <div className="flex items-center justify-between border-b border-slate-200 pb-3">
                      <h3 className="font-handwritten text-3xl font-bold text-slate-950">
                        Letter
                      </h3>
                      <button
                        type="button"
                        onClick={() => setOpenLetter(null)}
                        className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-100 text-slate-700 transition hover:bg-slate-200"
                        aria-label="Close letter"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>

                    {/* Sender Row + Decorative Purple Postage Stamp */}
                    <div className="mt-4 flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <div className="flex h-11 w-11 items-center justify-center rounded-full bg-[#F43F5E] text-xs font-extrabold text-white shadow-sm">
                          {openLetter.personInitials}
                        </div>
                        <div>
                          <p className="text-sm font-extrabold text-slate-950">
                            {openLetter.personName}
                          </p>
                          <p className="text-xs font-semibold text-slate-500">
                            B.Tech CSE • 3rd Sem
                          </p>
                        </div>
                      </div>

                      <div className="flex h-12 w-12 rotate-6 flex-col items-center justify-center rounded-lg border-2 border-dashed border-[#7C3AED] bg-[#EDE9FE] text-center shadow-sm">
                        <span className="text-[8px] font-extrabold uppercase text-[#6D28D9]">
                          ORBITO
                        </span>
                        <span className="text-[10px] font-extrabold text-[#7C3AED]">
                          ✉️
                        </span>
                      </div>
                    </div>

                    {/* Ruled Notebook Lines Body */}
                    <div className="ruled-notebook mt-4 min-h-[168px] rounded-2xl border border-slate-200 bg-white px-4 py-3">
                      <p className="font-handwritten text-2xl font-bold text-[#6D28D9]">
                        Hi Aarav!
                      </p>
                      <p className="font-handwritten mt-1 text-xl font-semibold text-slate-800">
                        {openLetter.summary}. {openLetter.detail}
                      </p>
                      <p className="font-handwritten mt-4 text-xl font-bold text-slate-900">
                        Best regards, {openLetter.personName.split(" ")[0]}
                      </p>
                    </div>

                    {showReplyBox && (
                      <div className="mt-3 flex gap-2">
                        <input
                          type="text"
                          value={replyText}
                          onChange={(e) => setReplyText(e.target.value)}
                          placeholder="Write a quick handwritten reply..."
                          className="flex-1 rounded-full bg-slate-100 px-3.5 py-2 text-xs font-medium ring-1 ring-slate-200 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#7C3AED]"
                        />
                        <button
                          type="button"
                          onClick={() => handleAcceptAndReply(openLetter)}
                          className="inline-flex items-center gap-1 rounded-full bg-[#7C3AED] px-3.5 py-2 text-xs font-extrabold text-white"
                        >
                          <Send className="h-3 w-3" />
                          Send
                        </button>
                      </div>
                    )}

                    {/* Bottom Action Pills */}
                    <div className="mt-5 flex items-center justify-between gap-3">
                      <button
                        type="button"
                        onClick={() => handleDeclineLetter(openLetter)}
                        className="flex-1 rounded-full border-2 border-slate-300 py-2.5 text-xs font-extrabold text-slate-700 transition hover:border-rose-400 hover:text-rose-600 active:scale-95"
                      >
                        Decline
                      </button>
                      <button
                        type="button"
                        onClick={() => handleAcceptAndReply(openLetter)}
                        className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-full bg-[#7C3AED] py-2.5 text-xs font-extrabold text-white shadow-lg shadow-purple-500/30 transition hover:brightness-110 active:scale-95"
                      >
                        <Check className="h-3.5 w-3.5" />
                        {showReplyBox ? "Done" : "Reply / Accept"}
                      </button>
                    </div>
                  </motion.div>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.aside>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
