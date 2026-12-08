"use client";

import React, { useState, useSyncExternalStore } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  Check,
  Inbox,
  Send,
  X,
} from "lucide-react";
import {
  addQuickReplyToRequest,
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

  const [activeTab, setActiveTab] = useState<"incoming" | "sent">("incoming");
  const [replyInputs, setReplyInputs] = useState<Record<string, string>>({});
  const [openReplyId, setOpenReplyId] = useState<string | null>(null);

  const incoming = requests.filter((r) => r.direction === "incoming");
  const sent = requests.filter((r) => r.direction === "sent");

  function handleAccept(id: string, personName: string) {
    updateRequestStatus(
      id,
      "Accepted",
      "Accepted! Meet near CSE Block Pod / Central Library."
    );
    onAwardXp(15, `Accepted ${personName}'s request`);
    onToast(`✅ Accepted ${personName}'s request!`);
  }

  function handleDecline(id: string, personName: string) {
    updateRequestStatus(id, "Declined", "Not available right now.");
    onToast(`Declined ${personName}'s request.`);
  }

  function handleQuickReply(id: string, personName: string) {
    const msg = (replyInputs[id] ?? "").trim();
    if (!msg) return;
    addQuickReplyToRequest(id, msg);
    setReplyInputs((prev) => ({ ...prev, [id]: "" }));
    setOpenReplyId(null);
    onToast(`💬 Sent reply to ${personName}!`);
  }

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
            <div className="bg-gradient-to-r from-[#8347E5] to-[#6D28D9] p-5 text-white">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#FEF08A] text-slate-950">
                    <Inbox className="h-4 w-4" />
                  </span>
                  <div>
                    <h2 className="font-display text-2xl font-bold uppercase leading-none">
                      CAMPUS REQUESTS
                    </h2>
                    <p className="mt-1 text-[11px] font-medium text-white/80">
                      Market offers, notes & peer swap invites
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={onClose}
                  className="rounded-full bg-white/15 p-2 text-white transition hover:bg-white/25"
                  aria-label="Close requests drawer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {/* 2 Tabs */}
              <div className="mt-4 grid grid-cols-2 gap-2 rounded-full bg-slate-950/25 p-1">
                <button
                  type="button"
                  onClick={() => setActiveTab("incoming")}
                  className={`rounded-full py-2 text-xs font-extrabold uppercase tracking-wider transition ${
                    activeTab === "incoming"
                      ? "bg-[#FEF08A] text-slate-950 shadow-sm"
                      : "text-white/85 hover:text-white"
                  }`}
                >
                  Incoming ({incoming.length})
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab("sent")}
                  className={`rounded-full py-2 text-xs font-extrabold uppercase tracking-wider transition ${
                    activeTab === "sent"
                      ? "bg-[#86EFAC] text-slate-950 shadow-sm"
                      : "text-white/85 hover:text-white"
                  }`}
                >
                  My Sent ({sent.length})
                </button>
              </div>
            </div>

            {/* Body */}
            <div className="flex-1 space-y-3 overflow-y-auto p-4">
              {activeTab === "incoming" ? (
                incoming.length === 0 ? (
                  <p className="py-10 text-center text-xs font-semibold text-slate-500">
                    No incoming requests yet.
                  </p>
                ) : (
                  incoming.map((req) => (
                    <div
                      key={req.id}
                      className="rounded-2xl bg-slate-50 p-4 ring-1 ring-slate-200"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2.5">
                          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#8347E5] text-xs font-extrabold text-white">
                            {req.personInitials}
                          </div>
                          <div>
                            <div className="flex items-center gap-1.5">
                              <span className="rounded-full bg-[#FEF08A] px-2 py-0.5 text-[10px] font-extrabold text-slate-950">
                                {req.kind}
                              </span>
                              <span className="text-[10px] font-semibold text-slate-400">
                                {req.createdAt}
                              </span>
                            </div>
                            <h4 className="mt-1 text-xs font-extrabold text-slate-950">
                              {req.summary}
                            </h4>
                          </div>
                        </div>

                        <span
                          className={`shrink-0 rounded-full px-2.5 py-0.5 text-[10px] font-extrabold ${
                            req.status === "Accepted"
                              ? "bg-[#86EFAC] text-slate-950"
                              : req.status === "Declined"
                                ? "bg-rose-100 text-rose-700"
                                : "bg-amber-100 text-amber-800"
                          }`}
                        >
                          {req.status}
                        </span>
                      </div>

                      <p className="mt-2 text-xs text-slate-600">{req.detail}</p>

                      {req.replyNote && (
                        <div className="mt-2 rounded-xl bg-white px-3 py-2 text-[11px] font-semibold text-[#6D28D9] ring-1 ring-purple-100">
                          Reply: &ldquo;{req.replyNote}&rdquo;
                        </div>
                      )}

                      <div className="mt-3 flex flex-wrap items-center gap-2">
                        {req.status === "Pending" && (
                          <>
                            <button
                              type="button"
                              onClick={() =>
                                handleAccept(req.id, req.personName)
                              }
                              className="inline-flex items-center gap-1 rounded-full bg-[#86EFAC] px-3 py-1.5 text-[11px] font-extrabold text-slate-950 transition hover:brightness-95 active:scale-95"
                            >
                              <Check className="h-3.5 w-3.5" />
                              Accept
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                handleDecline(req.id, req.personName)
                              }
                              className="rounded-full bg-rose-100 px-3 py-1.5 text-[11px] font-extrabold text-rose-700 transition hover:bg-rose-200 active:scale-95"
                            >
                              Decline
                            </button>
                          </>
                        )}
                        <button
                          type="button"
                          onClick={() =>
                            setOpenReplyId((curr) =>
                              curr === req.id ? null : req.id
                            )
                          }
                          className="rounded-full bg-white px-3 py-1.5 text-[11px] font-extrabold text-slate-700 ring-1 ring-slate-200 transition hover:bg-slate-100"
                        >
                          Quick Reply
                        </button>
                      </div>

                      {openReplyId === req.id && (
                        <form
                          onSubmit={(e) => {
                            e.preventDefault();
                            handleQuickReply(req.id, req.personName);
                          }}
                          className="mt-2.5 flex gap-1.5"
                        >
                          <input
                            type="text"
                            value={replyInputs[req.id] ?? ""}
                            onChange={(e) =>
                              setReplyInputs((prev) => ({
                                ...prev,
                                [req.id]: e.target.value,
                              }))
                            }
                            placeholder="Meet at CSE Pod at 4:30 PM..."
                            className="flex-1 rounded-full bg-white px-3 py-1.5 text-xs ring-1 ring-slate-300 focus:outline-none focus:ring-2 focus:ring-[#8347E5]"
                          />
                          <button
                            type="submit"
                            className="inline-flex items-center gap-1 rounded-full bg-[#FF4D2D] px-3 py-1.5 text-[11px] font-extrabold text-white"
                          >
                            <Send className="h-3 w-3" />
                            Send
                          </button>
                        </form>
                      )}
                    </div>
                  ))
                )
              ) : sent.length === 0 ? (
                <p className="py-10 text-center text-xs font-semibold text-slate-500">
                  Request an item in Market or message a peer to track it here.
                </p>
              ) : (
                sent.map((req) => (
                  <div
                    key={req.id}
                    className="rounded-2xl bg-slate-50 p-4 ring-1 ring-slate-200"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-1.5">
                          <span className="rounded-full bg-[#DDD6FE] px-2 py-0.5 text-[10px] font-extrabold text-slate-950">
                            {req.kind}
                          </span>
                          <span className="text-[10px] font-semibold text-slate-400">
                            To {req.personName} • {req.createdAt}
                          </span>
                        </div>
                        <h4 className="mt-1 text-xs font-extrabold text-slate-950">
                          {req.summary}
                        </h4>
                      </div>
                      <span
                        className={`shrink-0 rounded-full px-2.5 py-0.5 text-[10px] font-extrabold ${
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
                    <p className="mt-1.5 text-xs text-slate-600">{req.detail}</p>
                    {req.replyNote && (
                      <div className="mt-2 rounded-xl bg-white px-3 py-2 text-[11px] font-semibold text-emerald-700 ring-1 ring-emerald-200">
                        {req.personName}: &ldquo;{req.replyNote}&rdquo;
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>
          </motion.aside>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
