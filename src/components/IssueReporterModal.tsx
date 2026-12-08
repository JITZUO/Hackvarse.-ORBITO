"use client";

import React, { useState, useSyncExternalStore } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  AlertTriangle,
  Camera,
  CheckCircle2,
  MapPin,
  Sparkles,
  Wrench,
  X,
} from "lucide-react";
import {
  DEMO_ISSUE_PRESETS,
  INITIAL_CAMPUS_TICKETS,
  type CampusTicket,
  type TicketPriority,
} from "@/data/campusMockData";
import { callGeminiAI } from "@/lib/campusAiClient";
import { getActiveIdentity, getProfileSnapshot } from "@/lib/profileStore";

const TICKETS_STORAGE_KEY = "orbito_tickets_v1";
const TICKETS_SYNC_EVENT = "orbito-tickets-sync";

const SERVER_TICKETS: CampusTicket[] = INITIAL_CAMPUS_TICKETS;
let cachedTicketsRaw: string | null = null;
let cachedTickets: CampusTicket[] = SERVER_TICKETS;

function subscribeTickets(cb: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  window.addEventListener("storage", cb);
  window.addEventListener(TICKETS_SYNC_EVENT, cb);
  return () => {
    window.removeEventListener("storage", cb);
    window.removeEventListener(TICKETS_SYNC_EVENT, cb);
  };
}

function getTicketsSnapshot(): CampusTicket[] {
  if (typeof window === "undefined") return SERVER_TICKETS;
  try {
    const raw = window.localStorage.getItem(TICKETS_STORAGE_KEY);
    if (!raw) {
      cachedTicketsRaw = null;
      cachedTickets = SERVER_TICKETS;
      return cachedTickets;
    }
    if (raw === cachedTicketsRaw) return cachedTickets;
    const parsed = JSON.parse(raw) as CampusTicket[];
    if (Array.isArray(parsed)) {
      cachedTicketsRaw = raw;
      cachedTickets = [...parsed, ...INITIAL_CAMPUS_TICKETS];
      return cachedTickets;
    }
    return SERVER_TICKETS;
  } catch {
    return SERVER_TICKETS;
  }
}

function saveNewTicket(ticket: CampusTicket) {
  if (typeof window === "undefined") return;
  try {
    const current = getTicketsSnapshot();
    const userCreated = [
      ticket,
      ...current.filter(
        (t) =>
          !INITIAL_CAMPUS_TICKETS.some((seed) => seed.ticketId === t.ticketId)
      ),
    ];
    const serialized = JSON.stringify(userCreated);
    window.localStorage.setItem(TICKETS_STORAGE_KEY, serialized);
    cachedTicketsRaw = serialized;
    cachedTickets = [ticket, ...current];
    window.dispatchEvent(new Event(TICKETS_SYNC_EVENT));
  } catch {
    // Ignore quota errors
  }
}

const PRIORITY_STYLES: Record<TicketPriority, string> = {
  Urgent: "bg-[#FF4D2D] text-white",
  High: "bg-amber-400 text-slate-950",
  Medium: "bg-[#FEF08A] text-slate-950",
  Low: "bg-[#86EFAC] text-slate-950",
};

interface IssueReporterModalProps {
  isOpen: boolean;
  onClose: () => void;
  onToast: (msg: string) => void;
  onAwardXp: (amount: number, reason: string) => void;
}

export default function IssueReporterModal({
  isOpen,
  onClose,
  onToast,
  onAwardXp,
}: IssueReporterModalProps) {
  const tickets = useSyncExternalStore(
    subscribeTickets,
    getTicketsSnapshot,
    () => SERVER_TICKETS
  );

  const [description, setDescription] = useState("");
  const [imageDataUrl, setImageDataUrl] = useState<string | undefined>(
    undefined
  );
  const [imageName, setImageName] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setImageName(file.name);
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setImageDataUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!description.trim()) return;
    setIsSubmitting(true);

    const identity = getActiveIdentity(getProfileSnapshot());
    const ticket = await callGeminiAI("report_issue", {
      description: `${description.trim()} (Reported by ${identity.name} • ${identity.roleLabel}, ${identity.departmentOrBranch})`,
      image: imageDataUrl,
    });

    saveNewTicket(ticket);
    onAwardXp(20, `Ticket ${ticket.ticketId} Logged`);
    onToast(`🛠️ Created Ticket ${ticket.ticketId} (${ticket.priority})`);

    setDescription("");
    setImageDataUrl(undefined);
    setImageName(null);
    setIsSubmitting(false);
  }

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm"
          onClick={onClose}
        >
          <motion.div
            initial={{ scale: 0.93, y: 20 }}
            animate={{ scale: 1, y: 0 }}
            exit={{ scale: 0.93, y: 20 }}
            className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-[28px] bg-white p-6 text-slate-900 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#FF4D2D] text-white">
                  <Wrench className="h-4 w-4" />
                </span>
                <div>
                  <span className="rounded-full bg-[#FEF08A] px-2.5 py-0.5 text-[10px] font-extrabold uppercase text-slate-950">
                    MULTIMODAL GEMINI TICKET GENERATOR
                  </span>
                  <h3 className="font-display text-2xl font-bold uppercase text-slate-950">
                    🛠️ REPORT CAMPUS ISSUE
                  </h3>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="rounded-full bg-slate-100 p-2 text-slate-500 hover:bg-slate-200"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* 3 One-Click Demo Sample Presets */}
            <div className="mt-4">
              <p className="mb-1.5 text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
                1-Click Demo Presets:
              </p>
              <div className="flex flex-wrap gap-1.5">
                {DEMO_ISSUE_PRESETS.map((preset) => (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => setDescription(preset.description)}
                    className="rounded-full bg-[#EDE9FE] px-3 py-1.5 text-xs font-extrabold text-[#6D28D9] transition hover:bg-[#86EFAC] hover:text-slate-950 active:scale-95"
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            </div>

            <form onSubmit={handleSubmit} className="mt-4 space-y-3">
              <div className="flex flex-wrap items-center gap-3">
                <label className="inline-flex cursor-pointer items-center gap-2 rounded-2xl bg-slate-100 px-4 py-2.5 text-xs font-extrabold text-slate-700 ring-1 ring-slate-200 transition hover:bg-slate-200">
                  <Camera className="h-4 w-4 text-[#8347E5]" />
                  {imageName ? `Photo: ${imageName}` : "Upload Issue Photo (Optional)"}
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleFileChange}
                    className="hidden"
                  />
                </label>
                {imageDataUrl && (
                  <button
                    type="button"
                    onClick={() => {
                      setImageDataUrl(undefined);
                      setImageName(null);
                    }}
                    className="text-xs font-bold text-[#FF4D2D] underline"
                  >
                    Remove photo
                  </button>
                )}
              </div>

              <input
                type="text"
                required
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="1-line description (e.g., Broken AC in CS-204 leaking near podium)"
                className="w-full rounded-2xl bg-slate-100 px-4 py-3 text-sm font-medium text-slate-900 ring-1 ring-slate-200 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#8347E5]"
              />

              <button
                type="submit"
                disabled={isSubmitting}
                className="flex w-full items-center justify-center gap-2 rounded-full bg-[#FF4D2D] py-3 text-xs font-extrabold uppercase tracking-wider text-white shadow-lg transition hover:brightness-110 active:scale-[0.99] disabled:opacity-60"
              >
                <Sparkles className="h-4 w-4 text-[#FEF08A]" />
                {isSubmitting
                  ? "Generating Gemini Ticket..."
                  : "Generate AI Support Ticket (+20 XP)"}
              </button>
            </form>

            {/* Recent Campus Tickets Feed */}
            <div className="mt-6">
              <div className="mb-2.5 flex items-center justify-between">
                <h4 className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
                  Recent Campus Tickets ({tickets.length})
                </h4>
                <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Synced Locally
                </span>
              </div>

              <div className="max-h-64 space-y-2.5 overflow-y-auto pr-1">
                {tickets.map((t) => (
                  <div
                    key={t.ticketId}
                    className="rounded-2xl bg-slate-50 p-3.5 ring-1 ring-slate-200"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="rounded-full bg-slate-950 px-2.5 py-0.5 font-mono text-[11px] font-extrabold text-white">
                          {t.ticketId}
                        </span>
                        <span className="rounded-full bg-[#DDD6FE] px-2.5 py-0.5 text-[10px] font-extrabold text-slate-950">
                          {t.category}
                        </span>
                        <span
                          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-extrabold ${PRIORITY_STYLES[t.priority]}`}
                        >
                          <AlertTriangle className="h-3 w-3" />
                          {t.priority}
                        </span>
                      </div>
                      <span className="text-[10px] font-semibold text-slate-400">
                        {t.createdAt}
                      </span>
                    </div>

                    <p className="mt-2 inline-flex items-center gap-1 text-xs font-extrabold text-[#6D28D9]">
                      <MapPin className="h-3.5 w-3.5" />
                      {t.location}
                    </p>
                    <p className="mt-1 text-xs font-medium text-slate-700">
                      {t.actionSummary}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
