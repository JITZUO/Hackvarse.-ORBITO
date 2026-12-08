"use client";

import React, { useMemo, useState, useSyncExternalStore } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  ArrowLeft,
  ArrowLeftRight,
  Award,
  BookOpen,
  Calendar,
  Camera,
  CheckCircle2,
  Heart,
  Lock,
  MessageCircle,
  Plus,
  QrCode,
  Search,
  Send,
  Sparkles,
  ThumbsUp,
  Trophy,
  Unlock,
  Wand2,
  X,
  Zap,
} from "lucide-react";
import {
  AVAILABLE_SKILLS,
  CAMPUS_EVENTS,
  createLocalId,
  INITIAL_NOTES,
  INITIAL_PEER_POSTS,
  NOTE_SUBJECTS,
  PEER_CATEGORIES,
  SKILL_PROFILES,
  type CampusEvent,
  type CampusNote,
  type NoteSubject,
  type PeerCategory,
  type PeerMatchResult,
  type PeerPost,
  type SkillSwapMatchResult,
} from "@/data/campusMockData";
import { callGeminiAI } from "@/lib/campusAiClient";
import { getActiveIdentity, getProfileSnapshot } from "@/lib/profileStore";
import { addSentRequest } from "@/lib/requestsStore";

const NOTES_STORAGE_KEY = "smart_campus_notes_v1";
const NOTES_SYNC_EVENT = "smart-campus-notes-sync";
const PEER_STORAGE_KEY = "smart_campus_peer_posts_v1";
const PEER_SYNC_EVENT = "smart-campus-peer-sync";
const EVENTS_STORAGE_KEY = "campusverse_events_clubs_v1";
const EVENTS_SYNC_EVENT = "campusverse-events-sync";

// ---- LocalStorage Stores (SSR-safe via useSyncExternalStore) ----
interface NotesSnapshot {
  notes: CampusNote[];
  upvotedIds: string[];
  unlockedIds: string[];
}
const SERVER_NOTES: NotesSnapshot = {
  notes: INITIAL_NOTES,
  upvotedIds: [],
  unlockedIds: [],
};
let cachedNotesRaw: string | null = null;
let cachedNotes: NotesSnapshot = SERVER_NOTES;

const SUBJECT_DEFAULT_IMAGES: Record<NoteSubject, string> = {
  "Data Structures": "/notes/avl-trees.svg",
  "Discrete Math": "/notes/discrete-graphs.svg",
  "Digital Systems": "/notes/kmap-fsm.svg",
  OOP: "/notes/oop-solid.svg",
};

function subscribeNotes(cb: () => void) {
  if (typeof window === "undefined") return () => {};
  window.addEventListener("storage", cb);
  window.addEventListener(NOTES_SYNC_EVENT, cb);
  return () => {
    window.removeEventListener("storage", cb);
    window.removeEventListener(NOTES_SYNC_EVENT, cb);
  };
}
function getNotesSnap(): NotesSnapshot {
  if (typeof window === "undefined") return SERVER_NOTES;
  try {
    const raw = window.localStorage.getItem(NOTES_STORAGE_KEY);
    if (!raw) {
      cachedNotesRaw = null;
      cachedNotes = SERVER_NOTES;
      return cachedNotes;
    }
    if (raw === cachedNotesRaw) return cachedNotes;
    const parsed = JSON.parse(raw) as {
      addedNotes?: CampusNote[];
      upvotedIds?: string[];
      unlockedIds?: string[];
    };
    const normalizedAdded = (
      Array.isArray(parsed.addedNotes) ? parsed.addedNotes : []
    ).map((n) => ({
      ...n,
      previewImage:
        n.previewImage || SUBJECT_DEFAULT_IMAGES[n.subject] || "/notes/avl-trees.svg",
      isPaid: Boolean(n.isPaid),
      priceINR: typeof n.priceINR === "number" ? n.priceINR : 0,
    }));
    cachedNotesRaw = raw;
    cachedNotes = {
      notes: [...normalizedAdded, ...INITIAL_NOTES],
      upvotedIds: Array.isArray(parsed.upvotedIds) ? parsed.upvotedIds : [],
      unlockedIds: Array.isArray(parsed.unlockedIds) ? parsed.unlockedIds : [],
    };
    return cachedNotes;
  } catch {
    return SERVER_NOTES;
  }
}
function writeNotes(
  nextNotes: CampusNote[],
  nextUpvotes: string[],
  nextUnlocked: string[]
) {
  if (typeof window === "undefined") return;
  try {
    const addedNotes = nextNotes.filter((n) => n.isUserAdded);
    const serialized = JSON.stringify({
      addedNotes,
      upvotedIds: nextUpvotes,
      unlockedIds: nextUnlocked,
    });
    window.localStorage.setItem(NOTES_STORAGE_KEY, serialized);
    cachedNotesRaw = serialized;
    cachedNotes = {
      notes: nextNotes,
      upvotedIds: nextUpvotes,
      unlockedIds: nextUnlocked,
    };
    window.dispatchEvent(new Event(NOTES_SYNC_EVENT));
  } catch {}
}

interface PeerSnapshot {
  posts: PeerPost[];
  likedIds: string[];
}
const SERVER_PEER: PeerSnapshot = { posts: INITIAL_PEER_POSTS, likedIds: [] };
let cachedPeerRaw: string | null = null;
let cachedPeer: PeerSnapshot = SERVER_PEER;

function subscribePeer(cb: () => void) {
  if (typeof window === "undefined") return () => {};
  window.addEventListener("storage", cb);
  window.addEventListener(PEER_SYNC_EVENT, cb);
  return () => {
    window.removeEventListener("storage", cb);
    window.removeEventListener(PEER_SYNC_EVENT, cb);
  };
}
function getPeerSnap(): PeerSnapshot {
  if (typeof window === "undefined") return SERVER_PEER;
  try {
    const raw = window.localStorage.getItem(PEER_STORAGE_KEY);
    if (!raw) {
      cachedPeerRaw = null;
      cachedPeer = SERVER_PEER;
      return cachedPeer;
    }
    if (raw === cachedPeerRaw) return cachedPeer;
    const parsed = JSON.parse(raw) as {
      posts?: PeerPost[];
      likedIds?: string[];
    };
    cachedPeerRaw = raw;
    cachedPeer = {
      posts:
        Array.isArray(parsed.posts) && parsed.posts.length > 0
          ? parsed.posts
          : INITIAL_PEER_POSTS,
      likedIds: Array.isArray(parsed.likedIds) ? parsed.likedIds : [],
    };
    return cachedPeer;
  } catch {
    return SERVER_PEER;
  }
}
function writePeer(nextPosts: PeerPost[], nextLiked: string[]) {
  if (typeof window === "undefined") return;
  try {
    const serialized = JSON.stringify({
      posts: nextPosts,
      likedIds: nextLiked,
    });
    window.localStorage.setItem(PEER_STORAGE_KEY, serialized);
    cachedPeerRaw = serialized;
    cachedPeer = { posts: nextPosts, likedIds: nextLiked };
    window.dispatchEvent(new Event(PEER_SYNC_EVENT));
  } catch {}
}

interface EventsSnapshot {
  registeredEventIds: string[];
}
const SERVER_EVTS: EventsSnapshot = { registeredEventIds: [] };
let cachedEvtsRaw: string | null = null;
let cachedEvts: EventsSnapshot = SERVER_EVTS;

function subscribeEvts(cb: () => void) {
  if (typeof window === "undefined") return () => {};
  window.addEventListener("storage", cb);
  window.addEventListener(EVENTS_SYNC_EVENT, cb);
  return () => {
    window.removeEventListener("storage", cb);
    window.removeEventListener(EVENTS_SYNC_EVENT, cb);
  };
}
function getEvtsSnap(): EventsSnapshot {
  if (typeof window === "undefined") return SERVER_EVTS;
  try {
    const raw = window.localStorage.getItem(EVENTS_STORAGE_KEY);
    if (!raw) {
      cachedEvtsRaw = null;
      cachedEvts = SERVER_EVTS;
      return cachedEvts;
    }
    if (raw === cachedEvtsRaw) return cachedEvts;
    const parsed = JSON.parse(raw) as Partial<EventsSnapshot>;
    cachedEvtsRaw = raw;
    cachedEvts = {
      registeredEventIds: Array.isArray(parsed.registeredEventIds)
        ? parsed.registeredEventIds
        : [],
    };
    return cachedEvts;
  } catch {
    return SERVER_EVTS;
  }
}
function writeEvts(registeredEventIds: string[]) {
  if (typeof window === "undefined") return;
  try {
    const serialized = JSON.stringify({ registeredEventIds });
    window.localStorage.setItem(EVENTS_STORAGE_KEY, serialized);
    cachedEvtsRaw = serialized;
    cachedEvts = { registeredEventIds };
    window.dispatchEvent(new Event(EVENTS_SYNC_EVENT));
  } catch {}
}

interface CoralPulseHubProps {
  openSeats: number;
  capacityPercent: number;
  xp: number;
  onAwardXp: (amount: number, reason: string) => void;
  onClose: () => void;
}

const AVATAR_CLUSTERS = [
  [
    { initials: "AS", bg: "bg-[#86EFAC] text-slate-950" },
    { initials: "DN", bg: "bg-[#FEF08A] text-slate-950" },
    { initials: "RV", bg: "bg-[#8347E5] text-white" },
  ],
  [
    { initials: "MK", bg: "bg-[#FEF08A] text-slate-950" },
    { initials: "KM", bg: "bg-[#86EFAC] text-slate-950" },
    { initials: "AI", bg: "bg-slate-950 text-white" },
  ],
  [
    { initials: "SR", bg: "bg-[#8347E5] text-white" },
    { initials: "PM", bg: "bg-[#86EFAC] text-slate-950" },
    { initials: "ZK", bg: "bg-[#FEF08A] text-slate-950" },
  ],
];

const CoralPulseHub = React.memo(function CoralPulseHub({
  openSeats,
  capacityPercent,
  xp,
  onAwardXp,
  onClose,
}: CoralPulseHubProps) {
  const { notes, upvotedIds, unlockedIds } = useSyncExternalStore(
    subscribeNotes,
    getNotesSnap,
    () => SERVER_NOTES
  );
  const { posts, likedIds } = useSyncExternalStore(
    subscribePeer,
    getPeerSnap,
    () => SERVER_PEER
  );
  const evtsStore = useSyncExternalStore(
    subscribeEvts,
    getEvtsSnap,
    () => SERVER_EVTS
  );

  // Notes state
  const [selectedSubject, setSelectedSubject] = useState<NoteSubject | "All">(
    "All"
  );
  const [pricingFilter, setPricingFilter] = useState<"All" | "Free" | "Paid">(
    "All"
  );
  const [noteSearch, setNoteSearch] = useState("");
  const [activeNote, setActiveNote] = useState<CampusNote | null>(null);
  const [unlockStage, setUnlockStage] = useState<
    "idle" | "verifying" | "verified"
  >("idle");
  const [isDropOpen, setIsDropOpen] = useState(false);
  const [noteTitle, setNoteTitle] = useState("");
  const [noteSubject, setNoteSubject] =
    useState<NoteSubject>("Data Structures");
  const [noteAuthor, setNoteAuthor] = useState("");
  const [noteContent, setNoteContent] = useState("");
  const [noteImageDataUrl, setNoteImageDataUrl] = useState<string>("");
  const [noteIsPaid, setNoteIsPaid] = useState(false);
  const [notePriceInput, setNotePriceInput] = useState("");
  const [isSummarizing, setIsSummarizing] = useState(false);

  // Peer Connect state
  const [peerCategory, setPeerCategory] = useState<PeerCategory | "All">("All");
  const [composeCategory, setComposeCategory] =
    useState<PeerCategory>("Hackathon Partner");
  const [peerDraft, setPeerDraft] = useState("");
  const [isMatchingPeers, setIsMatchingPeers] = useState(false);
  const [peerMatch, setPeerMatch] = useState<PeerMatchResult | null>(null);
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});

  // Skill Swap & Events state
  const [teachSkill, setTeachSkill] = useState("C++ & DSA");
  const [learnSkill, setLearnSkill] = useState("UI/UX & Figma");
  const [swapResult, setSwapResult] = useState<SkillSwapMatchResult | null>(
    null
  );
  const [isMatchingSwap, setIsMatchingSwap] = useState(false);
  const [qrEvent, setQrEvent] = useState<CampusEvent | null>(null);

  const filteredNotes = useMemo(() => {
    const q = noteSearch.trim().toLowerCase();
    return notes.filter((n) => {
      if (selectedSubject !== "All" && n.subject !== selectedSubject) {
        return false;
      }
      if (pricingFilter === "Free" && n.isPaid) {
        return false;
      }
      if (pricingFilter === "Paid" && !n.isPaid) {
        return false;
      }
      if (!q) return true;
      return (
        n.title.toLowerCase().includes(q) ||
        n.subject.toLowerCase().includes(q) ||
        n.tldrSummary.some((b) => b.toLowerCase().includes(q))
      );
    });
  }, [notes, selectedSubject, pricingFilter, noteSearch]);

  const filteredPosts = useMemo(() => {
    if (peerCategory === "All") return posts;
    return posts.filter((p) => p.category === peerCategory);
  }, [posts, peerCategory]);

  function handleNoteImageUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setNoteImageDataUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  }

  async function handleDropNote(e: React.FormEvent) {
    e.preventDefault();
    if (!noteTitle.trim() || (!noteContent.trim() && !noteImageDataUrl)) return;
    setIsSummarizing(true);
    const effectiveContent =
      noteContent.trim() ||
      `Handwritten & diagram notes for ${noteTitle.trim()} (${noteSubject}).`;

    const summary = await callGeminiAI("notes-summarize", {
      title: noteTitle.trim(),
      subject: noteSubject,
      content: effectiveContent,
      image: noteImageDataUrl || undefined,
      isPaid: noteIsPaid,
    });

    const parsedManualPrice = Number(notePriceInput);
    const finalPrice = noteIsPaid
      ? parsedManualPrice > 0
        ? Math.round(parsedManualPrice)
        : summary.suggestedPriceINR || 49
      : 0;

    const identity = getActiveIdentity(getProfileSnapshot());
    const created: CampusNote = {
      id: createLocalId("note-user"),
      title: noteTitle.trim(),
      subject: noteSubject,
      semester: identity.departmentOrBranch,
      author: noteAuthor.trim() || identity.name,
      providerRole: identity.roleLabel,
      providerEmail: identity.email,
      providerResponseTime: "~15m reply",
      createdAt: "Just now",
      upvotes: 1,
      examImportance: summary.examImportance,
      tldrSummary: summary.tldrSummary.slice(0, 3),
      content: effectiveContent,
      previewImage:
        noteImageDataUrl || SUBJECT_DEFAULT_IMAGES[noteSubject],
      isPaid: noteIsPaid,
      priceINR: finalPrice,
      isUserAdded: true,
    };
    writeNotes([created, ...notes], upvotedIds, [
      ...unlockedIds,
      created.id,
    ]);
    onAwardXp(25, `Dropped Note: ${created.title}`);
    setIsSummarizing(false);
    setNoteTitle("");
    setNoteAuthor("");
    setNoteContent("");
    setNoteImageDataUrl("");
    setNoteIsPaid(false);
    setNotePriceInput("");
    setIsDropOpen(false);
    setUnlockStage("idle");
    setActiveNote(created);
  }

  function handleUnlockPaidNote(note: CampusNote) {
    if (unlockStage !== "idle") return;
    setUnlockStage("verifying");
    window.setTimeout(() => {
      setUnlockStage("verified");
      if (!unlockedIds.includes(note.id)) {
        writeNotes(notes, upvotedIds, [...unlockedIds, note.id]);
        onAwardXp(15, `Unlocked ${note.title}`);
      }
      window.setTimeout(() => {
        setUnlockStage("idle");
      }, 650);
    }, 550);
  }

  function toggleUpvote(id: string) {
    const exists = upvotedIds.includes(id);
    const nextUpvotes = exists
      ? upvotedIds.filter((x) => x !== id)
      : [...upvotedIds, id];
    const nextNotes = notes.map((n) =>
      n.id === id ? { ...n, upvotes: Math.max(0, n.upvotes + (exists ? -1 : 1)) } : n
    );
    writeNotes(nextNotes, nextUpvotes, unlockedIds);
  }

  async function handlePeerSmartMatch() {
    if (!peerDraft.trim()) return;
    setIsMatchingPeers(true);
    const res = await callGeminiAI("peer-match", {
      category: composeCategory,
      draftMessage: peerDraft.trim(),
      existingPosts: posts,
    });
    setPeerMatch(res);
    setIsMatchingPeers(false);
  }

  function handlePostShoutout(e: React.FormEvent) {
    e.preventDefault();
    if (!peerDraft.trim()) return;
    const identity = getActiveIdentity(getProfileSnapshot());
    const newPost: PeerPost = {
      id: createLocalId("peer-user"),
      author: `${identity.name} (${identity.roleLabel})`,
      yearBranch: identity.departmentOrBranch,
      avatarGradient: "from-[#8347E5] to-[#FF4D2D]",
      category: composeCategory,
      title:
        peerDraft.trim().length > 48
          ? `${peerDraft.trim().slice(0, 45)}...`
          : peerDraft.trim(),
      message: peerDraft.trim(),
      tags: peerMatch?.suggestedTags ?? [composeCategory, "Live"],
      createdAt: "Just now",
      likes: 1,
      replies: [],
      isUserAdded: true,
    };
    writePeer([newPost, ...posts], likedIds);
    onAwardXp(15, "Posted to Peer Hub");
    setPeerDraft("");
    setPeerMatch(null);
  }

  function handleAddReply(postId: string, preset?: string) {
    const text = (preset ?? replyDrafts[postId] ?? "").trim();
    if (!text) return;
    const identity = getActiveIdentity(getProfileSnapshot());
    const nextPosts = posts.map((p) =>
      p.id === postId
        ? {
            ...p,
            replies: [
              ...p.replies,
              {
                id: createLocalId("rep"),
                author: `${identity.name} (${identity.roleLabel})`,
                message: text,
                createdAt: "Just now",
              },
            ],
          }
        : p
    );
    writePeer(nextPosts, likedIds);
    onAwardXp(10, "Replied to Peer");
    setReplyDrafts((prev) => ({ ...prev, [postId]: "" }));
  }

  function toggleLike(postId: string) {
    const exists = likedIds.includes(postId);
    const nextLiked = exists
      ? likedIds.filter((x) => x !== postId)
      : [...likedIds, postId];
    const nextPosts = posts.map((p) =>
      p.id === postId
        ? { ...p, likes: Math.max(0, p.likes + (exists ? -1 : 1)) }
        : p
    );
    writePeer(nextPosts, nextLiked);
  }

  async function handleSkillSwapMatch() {
    setIsMatchingSwap(true);
    const res = await callGeminiAI("skill-swap", {
      canTeach: [teachSkill],
      wantsToLearn: [learnSkill],
      profiles: SKILL_PROFILES,
    });
    setSwapResult(res);
    onAwardXp(15, "AI Skill Swap Match");
    setIsMatchingSwap(false);
  }

  function handleRegisterEvent(evt: CampusEvent) {
    if (!evtsStore.registeredEventIds.includes(evt.id)) {
      writeEvts([...evtsStore.registeredEventIds, evt.id]);
      onAwardXp(evt.xpReward, `Registered: ${evt.title}`);
    }
    setQrEvent(evt);
  }

  const heroRows = [
    {
      value: String(openSeats),
      label: "LIBRARY",
      outlined: false,
      avatars: AVATAR_CLUSTERS[0],
    },
    {
      value: String(notes.length),
      label: "NOTES",
      outlined: true,
      avatars: AVATAR_CLUSTERS[1],
    },
    {
      value: String(posts.length),
      label: "PEERS",
      outlined: false,
      avatars: AVATAR_CLUSTERS[2],
    },
  ];

  return (
    <motion.div
      initial={{ opacity: 0, y: 24, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: 20, scale: 0.98 }}
      transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
      className="fixed inset-0 z-40 transform-gpu will-change-transform overflow-y-auto bg-[#FF4D2D] text-white"
    >
      <div className="dot-matrix-overlay pointer-events-none fixed inset-0 opacity-40" />

      <div className="relative mx-auto flex min-h-screen max-w-7xl flex-col px-4 py-6 sm:px-6 lg:px-8">
        {/* Top Back & Status Row */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center gap-2 rounded-full bg-white px-5 py-2.5 text-xs font-extrabold uppercase tracking-wider text-slate-950 shadow-lg transition hover:scale-105 active:scale-95"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Radar
          </button>

          <div className="flex items-center gap-2">
            <span className="rounded-full bg-slate-950/25 px-4 py-2 text-xs font-extrabold uppercase tracking-wider text-white">
              NOTES • PEERS • SKILL SWAP
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FEF08A] px-3.5 py-2 text-xs font-extrabold text-slate-950 shadow-sm">
              <Trophy className="h-3.5 w-3.5" />
              {xp} XP
            </span>
          </div>
        </div>

        {/* 3 Giant Stacked White Outlined/Filled Numbers + Floating Spring Avatars */}
        <div className="mt-6 space-y-2 sm:mt-8">
          {heroRows.map((row, idx) => (
            <motion.div
              key={row.label}
              initial={{ opacity: 0, x: -30 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.08 * idx, type: "spring", stiffness: 240, damping: 22 }}
              className="flex flex-wrap items-center gap-4 sm:gap-6"
            >
              <div className="font-display flex items-baseline gap-3 text-5xl font-bold uppercase leading-none tracking-tight sm:text-7xl lg:text-8xl">
                <span className={row.outlined ? "text-outline-white" : "text-white"}>
                  {row.value}
                </span>
                <span
                  className={
                    row.outlined ? "text-outline-white" : "text-white/95"
                  }
                >
                  {row.label}
                </span>
              </div>

              {/* Floating Circular Student Avatars */}
              <div className="flex -space-x-2.5">
                {row.avatars.map((av, aIdx) => (
                  <motion.div
                    key={av.initials}
                    initial={{ scale: 0, y: 16 }}
                    animate={{ scale: 1, y: 0 }}
                    transition={{
                      delay: 0.18 + idx * 0.08 + aIdx * 0.06,
                      type: "spring",
                      stiffness: 360,
                      damping: 16,
                    }}
                    className={`flex h-10 w-10 items-center justify-center rounded-full text-xs font-extrabold ring-2 ring-[#FF4D2D] shadow-md sm:h-12 sm:w-12 ${av.bg}`}
                  >
                    {av.initials}
                  </motion.div>
                ))}
              </div>
            </motion.div>
          ))}
        </div>

        {/* 3-Column Row of Crisp White Rounded Cards with Mint Green & Cream Fills */}
        <motion.div
          initial={{ opacity: 0, y: 40 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.22, type: "spring", stiffness: 220, damping: 24 }}
          className="mt-8 grid grid-cols-1 gap-5 lg:grid-cols-3"
        >
          {/* COLUMN 1: NOTES EXCHANGE (Mint Green #86EFAC Accent) */}
          <section className="flex flex-col rounded-2xl bg-white p-5 text-slate-900 shadow-2xl shadow-red-950/20">
            <div className="flex items-center justify-between gap-2 rounded-xl bg-[#86EFAC] px-4 py-3">
              <div className="flex items-center gap-2">
                <BookOpen className="h-5 w-5 text-slate-950" />
                <h3 className="font-display text-xl font-bold uppercase text-slate-950">
                  Notes Exchange
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setIsDropOpen(true)}
                className="inline-flex items-center gap-1 rounded-full bg-slate-950 px-3 py-1.5 text-xs font-extrabold text-white transition hover:bg-[#8347E5] active:scale-95"
              >
                <Plus className="h-3.5 w-3.5" />
                Drop Note
              </button>
            </div>

            <div className="mt-3 flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => setSelectedSubject("All")}
                className={`rounded-full px-2.5 py-1 text-[11px] font-bold transition ${
                  selectedSubject === "All"
                    ? "bg-slate-950 text-white"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                }`}
              >
                All
              </button>
              {NOTE_SUBJECTS.map((subj) => (
                <button
                  key={subj}
                  type="button"
                  onClick={() => setSelectedSubject(subj)}
                  className={`rounded-full px-2.5 py-1 text-[11px] font-bold transition ${
                    selectedSubject === subj
                      ? "bg-[#8347E5] text-white"
                      : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                  }`}
                >
                  {subj}
                </button>
              ))}
            </div>

            {/* Pricing Filter Pills: All | Free | Paid */}
            <div className="mt-2 flex flex-wrap gap-1.5">
              {(
                [
                  { id: "All", label: "All Notes" },
                  { id: "Free", label: "Free 🆓" },
                  { id: "Paid", label: "Paid 💎" },
                ] as const
              ).map((pf) => (
                <button
                  key={pf.id}
                  type="button"
                  onClick={() => setPricingFilter(pf.id)}
                  className={`rounded-full px-3 py-1 text-[11px] font-extrabold transition ${
                    pricingFilter === pf.id
                      ? pf.id === "Free"
                        ? "bg-[#86EFAC] text-slate-950 shadow-sm"
                        : pf.id === "Paid"
                          ? "bg-amber-400 text-slate-950 shadow-sm"
                          : "bg-slate-950 text-white"
                      : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                  }`}
                >
                  {pf.label}
                </button>
              ))}
            </div>

            <div className="relative mt-2.5">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={noteSearch}
                onChange={(e) => setNoteSearch(e.target.value)}
                placeholder="Search notes & TL;DR..."
                className="w-full rounded-xl bg-slate-100 py-2 pl-9 pr-3 text-xs font-medium text-slate-800 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#8347E5]"
              />
            </div>

            <div className="mt-3 max-h-[420px] space-y-3 overflow-y-auto pr-1">
              {filteredNotes.map((note) => {
                const isUpvoted = upvotedIds.includes(note.id);
                const isUnlocked = !note.isPaid || unlockedIds.includes(note.id);
                return (
                  <div
                    key={note.id}
                    className="rounded-2xl bg-slate-50 p-3 ring-1 ring-slate-200/80 transition hover:bg-[#86EFAC]/15"
                  >
                    {/* Top Preview Thumbnail Image + Free/Price Badge + Blur Lock Overlay */}
                    <div
                      onClick={() => {
                        setUnlockStage("idle");
                        setActiveNote(note);
                      }}
                      className="relative mb-3 cursor-pointer overflow-hidden rounded-xl ring-1 ring-slate-200"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={note.previewImage}
                        alt={note.title}
                        className="h-40 w-full rounded-xl object-cover"
                      />

                      {/* Top-Right FREE or ₹PRICE Badge */}
                      <span
                        className={`absolute right-2.5 top-2.5 rounded-full px-3 py-1 text-[11px] font-extrabold shadow-md ${
                          !note.isPaid
                            ? "bg-[#86EFAC] text-slate-950"
                            : isUnlocked
                              ? "bg-[#86EFAC] text-slate-950"
                              : "bg-amber-400 text-slate-950"
                        }`}
                      >
                        {!note.isPaid
                          ? "FREE"
                          : isUnlocked
                            ? "UNLOCKED ✓"
                            : `₹${note.priceINR}`}
                      </span>

                      {/* Bottom-Half Blur Lock Overlay on Locked Paid Notes */}
                      {note.isPaid && !isUnlocked && (
                        <div className="absolute inset-x-0 bottom-0 flex h-1/2 items-end justify-center bg-slate-950/45 p-2.5 backdrop-blur-sm">
                          <span className="rounded-full bg-slate-950/85 px-3 py-1 text-[10px] font-extrabold text-[#FEF08A] ring-1 ring-white/25">
                            🔒 Preview Only • Unlock to View Full Pages
                          </span>
                        </div>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-1.5">
                      <span className="rounded-full bg-[#86EFAC]/60 px-2.5 py-0.5 text-[10px] font-extrabold text-slate-950">
                        {note.subject}
                      </span>
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#FEF08A] px-2 py-0.5 text-[10px] font-bold text-slate-900">
                        <Award className="h-3 w-3" />
                        {note.examImportance}
                      </span>
                    </div>

                    <h4 className="mt-2 text-sm font-extrabold text-slate-900">
                      {note.title}
                    </h4>
                    <ul className="mt-2 space-y-1">
                      {note.tldrSummary.map((b, i) => (
                        <li
                          key={i}
                          className="flex items-start gap-1.5 text-[11px] leading-snug text-slate-600"
                        >
                          <CheckCircle2 className="mt-0.5 h-3 w-3 shrink-0 text-emerald-600" />
                          <span>{b}</span>
                        </li>
                      ))}
                    </ul>

                    <div className="mt-2.5 flex items-center justify-between">
                      <button
                        type="button"
                        onClick={() => toggleUpvote(note.id)}
                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold ${
                          isUpvoted
                            ? "bg-slate-950 text-white"
                            : "bg-white text-slate-700 ring-1 ring-slate-200"
                        }`}
                      >
                        <ThumbsUp className="h-3 w-3" />
                        {note.upvotes}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setUnlockStage("idle");
                          setActiveNote(note);
                        }}
                        className={`rounded-full px-3 py-1 text-[11px] font-extrabold transition ${
                          note.isPaid && !isUnlocked
                            ? "bg-amber-400 text-slate-950 hover:brightness-105"
                            : "text-[#8347E5] hover:underline"
                        }`}
                      >
                        {note.isPaid && !isUnlocked
                          ? `⚡ Unlock ₹${note.priceINR} →`
                          : "Read Full →"}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* COLUMN 2: PEER CONNECT (Warm Cream #FEF08A Accent) */}
          <section className="flex flex-col rounded-2xl bg-white p-5 text-slate-900 shadow-2xl shadow-red-950/20">
            <div className="flex items-center justify-between gap-2 rounded-xl bg-[#FEF08A] px-4 py-3">
              <div className="flex items-center gap-2">
                <MessageCircle className="h-5 w-5 text-slate-950" />
                <h3 className="font-display text-xl font-bold uppercase text-slate-950">
                  Peer Connect
                </h3>
              </div>
              <span className="rounded-full bg-slate-950 px-2.5 py-1 text-[10px] font-extrabold text-white">
                {posts.length} LIVE
              </span>
            </div>

            <form onSubmit={handlePostShoutout} className="mt-3 space-y-2">
              <div className="flex flex-wrap gap-1">
                {PEER_CATEGORIES.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setComposeCategory(cat)}
                    className={`rounded-full px-2.5 py-1 text-[10px] font-bold transition ${
                      composeCategory === cat
                        ? "bg-slate-950 text-white"
                        : "bg-slate-100 text-slate-600"
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
              <textarea
                rows={2}
                value={peerDraft}
                onChange={(e) => setPeerDraft(e.target.value)}
                placeholder="Need a hackathon partner, carpool, or study buddy?"
                className="w-full rounded-xl bg-slate-100 p-2.5 text-xs text-slate-800 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#FF4D2D]"
              />
              <div className="flex items-center justify-between gap-2">
                <button
                  type="button"
                  disabled={isMatchingPeers}
                  onClick={() => void handlePeerSmartMatch()}
                  className="inline-flex items-center gap-1 rounded-full bg-[#FEF08A] px-3 py-1.5 text-[11px] font-extrabold text-slate-950 transition hover:brightness-95 disabled:opacity-60"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  {isMatchingPeers ? "Matching..." : "✨ AI Smart Match"}
                </button>
                <button
                  type="submit"
                  className="inline-flex items-center gap-1 rounded-full bg-[#FF4D2D] px-3.5 py-1.5 text-[11px] font-extrabold text-white transition hover:brightness-110"
                >
                  <Send className="h-3 w-3" />
                  Post
                </button>
              </div>
            </form>

            {peerMatch && (
              <div className="mt-2.5 rounded-xl bg-[#FEF08A]/50 p-2.5 text-[11px] ring-1 ring-amber-300">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1 font-extrabold text-slate-900">
                    <Wand2 className="h-3 w-3" />
                    Polished & Matched
                  </span>
                  <button
                    type="button"
                    onClick={() => setPeerDraft(peerMatch.polishedMessage)}
                    className="font-extrabold text-[#8347E5] underline"
                  >
                    Apply Copy
                  </button>
                </div>
                <p className="mt-1 text-slate-700">{peerMatch.polishedMessage}</p>
                {peerMatch.matches[0] && (
                  <div className="mt-1.5 flex items-center justify-between gap-2 rounded-lg bg-white p-2">
                    <span className="truncate font-bold text-slate-800">
                      Match: {peerMatch.matches[0].author}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        const match = peerMatch.matches[0];
                        handleAddReply(match.postId, match.icebreaker);
                        addSentRequest({
                          kind: "Peer",
                          personName: match.author,
                          summary: `Peer connect: ${match.title}`,
                          detail: match.icebreaker,
                        });
                      }}
                      className="shrink-0 rounded-full bg-slate-950 px-2 py-0.5 text-[10px] font-bold text-white"
                    >
                      Send Hi
                    </button>
                  </div>
                )}
              </div>
            )}

            <div className="mt-3 flex flex-wrap gap-1">
              {(["All", ...PEER_CATEGORIES] as const).map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setPeerCategory(cat)}
                  className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                    peerCategory === cat
                      ? "bg-[#8347E5] text-white"
                      : "bg-slate-100 text-slate-600"
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            <div className="mt-2.5 max-h-[260px] space-y-2.5 overflow-y-auto pr-1">
              {filteredPosts.map((post) => {
                const isLiked = likedIds.includes(post.id);
                return (
                  <div
                    key={post.id}
                    className="rounded-2xl bg-slate-50 p-3 ring-1 ring-slate-200/80"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-extrabold text-slate-900">
                        {post.author}
                      </span>
                      <span className="rounded-full bg-[#FEF08A] px-2 py-0.5 text-[10px] font-bold text-slate-900">
                        {post.category}
                      </span>
                    </div>
                    <p className="mt-1 text-xs font-bold text-[#8347E5]">
                      {post.title}
                    </p>
                    <p className="mt-0.5 text-[11px] text-slate-600">
                      {post.message}
                    </p>

                    <div className="mt-2 flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => toggleLike(post.id)}
                        className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                          isLiked
                            ? "bg-[#FF4D2D] text-white"
                            : "bg-white text-slate-600 ring-1 ring-slate-200"
                        }`}
                      >
                        <Heart className="h-3 w-3" />
                        {post.likes}
                      </button>
                      <span className="text-[10px] font-semibold text-slate-500">
                        {post.replies.length} replies
                      </span>
                    </div>

                    {post.replies.length > 0 && (
                      <div className="mt-2 space-y-1 rounded-xl bg-white p-2 text-[11px]">
                        {post.replies.slice(-2).map((r) => (
                          <p key={r.id}>
                            <span className="font-bold text-slate-900">
                              {r.author}:{" "}
                            </span>
                            <span className="text-slate-600">{r.message}</span>
                          </p>
                        ))}
                      </div>
                    )}

                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        handleAddReply(post.id);
                      }}
                      className="mt-2 flex gap-1.5"
                    >
                      <input
                        type="text"
                        value={replyDrafts[post.id] ?? ""}
                        onChange={(e) =>
                          setReplyDrafts((prev) => ({
                            ...prev,
                            [post.id]: e.target.value,
                          }))
                        }
                        placeholder="Reply..."
                        className="flex-1 rounded-full bg-white px-2.5 py-1 text-[11px] ring-1 ring-slate-200 focus:outline-none focus:ring-2 focus:ring-[#8347E5]"
                      />
                      <button
                        type="submit"
                        className="rounded-full bg-slate-950 px-2.5 py-1 text-[10px] font-bold text-white"
                      >
                        Send
                      </button>
                    </form>
                  </div>
                );
              })}
            </div>
          </section>

          {/* COLUMN 3: SKILL SWAP & EVENTS (Mint + Cream + Violet) */}
          <section className="flex flex-col rounded-2xl bg-white p-5 text-slate-900 shadow-2xl shadow-red-950/20">
            <div className="flex items-center justify-between gap-2 rounded-xl bg-[#EDE9FE] px-4 py-3">
              <div className="flex items-center gap-2">
                <ArrowLeftRight className="h-5 w-5 text-[#6D28D9]" />
                <h3 className="font-display text-xl font-bold uppercase text-slate-950">
                  Skill Swap & Events
                </h3>
              </div>
              <span className="rounded-full bg-[#8347E5] px-2.5 py-1 text-[10px] font-extrabold text-white">
                AI SWAP
              </span>
            </div>

            <div className="mt-3 rounded-2xl bg-[#86EFAC]/25 p-3 ring-1 ring-[#86EFAC]">
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[10px] font-extrabold uppercase text-slate-600">
                    I Teach
                  </label>
                  <select
                    value={teachSkill}
                    onChange={(e) => setTeachSkill(e.target.value)}
                    className="mt-1 w-full rounded-xl bg-white px-2.5 py-1.5 text-xs font-bold text-slate-900 ring-1 ring-slate-200"
                  >
                    {AVAILABLE_SKILLS.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[10px] font-extrabold uppercase text-slate-600">
                    I Learn
                  </label>
                  <select
                    value={learnSkill}
                    onChange={(e) => setLearnSkill(e.target.value)}
                    className="mt-1 w-full rounded-xl bg-white px-2.5 py-1.5 text-xs font-bold text-slate-900 ring-1 ring-slate-200"
                  >
                    {AVAILABLE_SKILLS.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <button
                type="button"
                disabled={isMatchingSwap}
                onClick={() => void handleSkillSwapMatch()}
                className="mt-2.5 flex w-full items-center justify-center gap-1.5 rounded-xl bg-slate-950 py-2 text-xs font-extrabold text-white transition hover:bg-[#8347E5] disabled:opacity-60"
              >
                <Sparkles className="h-3.5 w-3.5 text-[#86EFAC]" />
                {isMatchingSwap
                  ? "Matching Peers..."
                  : "Find 2-Way Skill Swap"}
              </button>

              {swapResult?.matches[0] && (
                <div className="mt-2.5 rounded-xl bg-white p-2.5 text-[11px] ring-1 ring-slate-200">
                  <div className="flex items-center justify-between font-extrabold text-slate-900">
                    <span>{swapResult.matches[0].name}</span>
                    <span className="rounded-full bg-[#86EFAC] px-2 py-0.5 text-[10px] text-slate-950">
                      {swapResult.matches[0].matchScore}% Match
                    </span>
                  </div>
                  <p className="mt-1 text-slate-600">
                    {swapResult.matches[0].mutualSwapSummary}
                  </p>
                </div>
              )}
            </div>

            <div className="mt-3 flex items-center justify-between">
              <span className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
                Upcoming Campus Events
              </span>
              <span className="text-[11px] font-bold text-[#FF4D2D]">
                Earn +XP
              </span>
            </div>

            <div className="mt-2 max-h-[250px] space-y-2.5 overflow-y-auto pr-1">
              {CAMPUS_EVENTS.map((evt) => {
                const isReg = evtsStore.registeredEventIds.includes(evt.id);
                return (
                  <div
                    key={evt.id}
                    className="rounded-2xl bg-[#FEF08A]/40 p-3 ring-1 ring-amber-200"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="rounded-full bg-white px-2 py-0.5 text-[10px] font-extrabold text-slate-900">
                        {evt.category}
                      </span>
                      <span className="text-[10px] font-extrabold text-[#FF4D2D]">
                        +{evt.xpReward} XP
                      </span>
                    </div>
                    <h4 className="mt-1.5 text-xs font-extrabold text-slate-900">
                      {evt.title}
                    </h4>
                    <p className="mt-0.5 flex items-center gap-1 text-[11px] text-slate-600">
                      <Calendar className="h-3 w-3" />
                      {evt.dateLabel} • {evt.venue}
                    </p>
                    <div className="mt-2 flex justify-end">
                      <button
                        type="button"
                        onClick={() => handleRegisterEvent(evt)}
                        className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-[10px] font-extrabold ${
                          isReg
                            ? "bg-[#86EFAC] text-slate-950"
                            : "bg-slate-950 text-white hover:bg-[#FF4D2D]"
                        }`}
                      >
                        {isReg ? (
                          <>
                            <QrCode className="h-3 w-3" />
                            QR Pass
                          </>
                        ) : (
                          `Register (+${evt.xpReward} XP)`
                        )}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        </motion.div>

        {/* Animated Bottom Capacity Progress Bar */}
        <div className="mt-auto pt-6">
          <div className="rounded-2xl bg-slate-950/20 p-4 backdrop-blur-sm">
            <div className="mb-2 flex items-center justify-between text-xs font-extrabold uppercase tracking-wider">
              <span>Live Campus Capacity</span>
              <span>{capacityPercent}% Active</span>
            </div>
            <div className="h-3 w-full overflow-hidden rounded-full bg-white/25">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${capacityPercent}%` }}
                transition={{ duration: 0.9, ease: "easeOut" }}
                className="h-full rounded-full bg-gradient-to-r from-[#FEF08A] via-[#86EFAC] to-white"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Drop Note Modal (Image Upload + Free/Paid Toggle + Gemini TL;DR & Price) */}
      <AnimatePresence>
        {isDropOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm"
            onClick={() => !isSummarizing && setIsDropOpen(false)}
          >
            <motion.div
              initial={{ scale: 0.92, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.92, y: 20 }}
              className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-3xl bg-white p-6 text-slate-900 shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between">
                <span className="rounded-full bg-[#86EFAC] px-3 py-1 text-xs font-extrabold text-slate-950">
                  ✨ Gemini 3-Bullet TL;DR &amp; Price AI
                </span>
                <button
                  type="button"
                  onClick={() => setIsDropOpen(false)}
                  className="rounded-full bg-slate-100 p-1.5 text-slate-500"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <h3 className="font-display mt-3 text-2xl font-bold uppercase">
                Drop a Study Note
              </h3>
              <form onSubmit={handleDropNote} className="mt-4 space-y-3">
                {/* Image Upload Dropzone with Live Thumbnail Preview */}
                <div>
                  <label className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-purple-200 bg-purple-50/50 p-3 text-center transition hover:border-[#8347E5] hover:bg-purple-50">
                    {noteImageDataUrl ? (
                      <div className="relative w-full">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={noteImageDataUrl}
                          alt="Uploaded note preview"
                          className="h-32 w-full rounded-xl object-cover"
                        />
                        <span className="mt-1.5 inline-block text-[11px] font-bold text-[#6D28D9]">
                          Tap to change note photo
                        </span>
                      </div>
                    ) : (
                      <div className="flex items-center gap-2 py-2 text-xs font-extrabold text-[#6D28D9]">
                        <Camera className="h-4 w-4" />
                        Upload Handwritten Note / Diagram Photo
                      </div>
                    )}
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleNoteImageUpload}
                      className="hidden"
                    />
                  </label>
                </div>

                <input
                  type="text"
                  required
                  value={noteTitle}
                  onChange={(e) => setNoteTitle(e.target.value)}
                  placeholder="Note Title (e.g. Dijkstra & Bellman-Ford)"
                  className="w-full rounded-xl bg-slate-100 px-3.5 py-2.5 text-sm ring-1 ring-slate-200 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#8347E5]"
                />
                <div className="grid grid-cols-2 gap-2.5">
                  <select
                    value={noteSubject}
                    onChange={(e) =>
                      setNoteSubject(e.target.value as NoteSubject)
                    }
                    className="rounded-xl bg-slate-100 px-3 py-2.5 text-xs font-bold ring-1 ring-slate-200"
                  >
                    {NOTE_SUBJECTS.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                  <input
                    type="text"
                    value={noteAuthor}
                    onChange={(e) => setNoteAuthor(e.target.value)}
                    placeholder="Your Name"
                    className="rounded-xl bg-slate-100 px-3 py-2.5 text-xs ring-1 ring-slate-200"
                  />
                </div>

                {/* Pricing Toggle (Free / Paid) + Optional Price (₹) */}
                <div className="rounded-2xl bg-slate-50 p-3 ring-1 ring-slate-200">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-extrabold text-slate-700">
                      Pricing Tier
                    </span>
                    <div className="flex gap-1.5 rounded-full bg-white p-1 ring-1 ring-slate-200">
                      <button
                        type="button"
                        onClick={() => setNoteIsPaid(false)}
                        className={`rounded-full px-3 py-1 text-xs font-extrabold transition ${
                          !noteIsPaid
                            ? "bg-[#86EFAC] text-slate-950"
                            : "text-slate-500"
                        }`}
                      >
                        Free 🆓
                      </button>
                      <button
                        type="button"
                        onClick={() => setNoteIsPaid(true)}
                        className={`rounded-full px-3 py-1 text-xs font-extrabold transition ${
                          noteIsPaid
                            ? "bg-amber-400 text-slate-950"
                            : "text-slate-500"
                        }`}
                      >
                        Paid 💎
                      </button>
                    </div>
                  </div>

                  {noteIsPaid && (
                    <div className="mt-2.5">
                      <input
                        type="number"
                        min={10}
                        max={499}
                        value={notePriceInput}
                        onChange={(e) => setNotePriceInput(e.target.value)}
                        placeholder="Price (₹) — leave blank for Gemini fair price"
                        className="w-full rounded-xl bg-white px-3 py-2 text-xs font-bold ring-1 ring-amber-300 focus:outline-none focus:ring-2 focus:ring-amber-400"
                      />
                    </div>
                  )}
                </div>

                <textarea
                  rows={3}
                  value={noteContent}
                  onChange={(e) => setNoteContent(e.target.value)}
                  placeholder="Paste your lecture notes (or upload a photo above)—Gemini auto-generates 3 bullets & exam importance..."
                  className="w-full rounded-xl bg-slate-100 p-3 text-sm ring-1 ring-slate-200 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#8347E5]"
                />
                <button
                  type="submit"
                  disabled={isSummarizing}
                  className="w-full rounded-2xl bg-[#FF4D2D] py-3 text-xs font-extrabold uppercase tracking-wider text-white shadow-lg transition hover:brightness-110 disabled:opacity-60"
                >
                  {isSummarizing
                    ? "Analyzing Note & Generating TL;DR..."
                    : "✨ Generate AI TL;DR & Publish (+25 XP)"}
                </button>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Full Note Reader & Instant UPI Unlock Modal */}
      <AnimatePresence>
        {activeNote && (() => {
          const isModalUnlocked =
            !activeNote.isPaid || unlockedIds.includes(activeNote.id);
          return (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm"
              onClick={() => {
                setUnlockStage("idle");
                setActiveNote(null);
              }}
            >
              <motion.div
                initial={{ scale: 0.94, y: 16 }}
                animate={{ scale: 1, y: 0 }}
                exit={{ scale: 0.94, y: 16 }}
                className="max-h-[88vh] w-full max-w-xl overflow-y-auto rounded-3xl bg-white p-6 text-slate-900 shadow-2xl"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="rounded-full bg-[#86EFAC] px-3 py-1 text-xs font-extrabold text-slate-950">
                      {activeNote.subject}
                    </span>
                    <span
                      className={`rounded-full px-3 py-1 text-xs font-extrabold ${
                        !activeNote.isPaid
                          ? "bg-[#86EFAC]/60 text-slate-950"
                          : isModalUnlocked
                            ? "bg-emerald-100 text-emerald-800"
                            : "bg-amber-400 text-slate-950"
                      }`}
                    >
                      {!activeNote.isPaid
                        ? "FREE"
                        : isModalUnlocked
                          ? "UNLOCKED ✓"
                          : `₹${activeNote.priceINR}`}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setUnlockStage("idle");
                      setActiveNote(null);
                    }}
                    className="rounded-full bg-slate-100 p-1.5 text-slate-500"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                <h3 className="mt-3 text-xl font-extrabold">
                  {activeNote.title}
                </h3>
                <p className="text-xs text-slate-500">
                  {activeNote.author} • {activeNote.semester}
                </p>

                {/* Preview Image (Blurred Bottom Half until Unlocked) */}
                <div className="relative mt-4 overflow-hidden rounded-2xl ring-1 ring-slate-200">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={activeNote.previewImage}
                    alt={activeNote.title}
                    className="max-h-60 w-full object-cover"
                  />
                  {!isModalUnlocked && (
                    <div className="absolute inset-x-0 bottom-0 flex h-1/2 items-end justify-center bg-slate-950/50 p-3 backdrop-blur-sm">
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-950/90 px-3.5 py-1.5 text-xs font-extrabold text-[#FEF08A]">
                        <Lock className="h-3.5 w-3.5" />
                        Preview Only • Unlock to View Full Pages
                      </span>
                    </div>
                  )}
                </div>

                <div className="mt-4 rounded-2xl bg-[#FEF08A]/50 p-4">
                  <p className="mb-2 text-xs font-extrabold uppercase text-slate-800">
                    Gemini 3-Bullet TL;DR {isModalUnlocked ? "" : "Teaser"}
                  </p>
                  <ul className="space-y-1.5 text-xs text-slate-700">
                    {activeNote.tldrSummary.map((b, i) => (
                      <li key={i} className="flex items-start gap-2">
                        <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
                        <span>{b}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {isModalUnlocked ? (
                  <motion.div
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="mt-4 space-y-2"
                  >
                    {unlockStage === "verified" && (
                      <div className="flex items-center justify-center gap-2 rounded-2xl bg-[#86EFAC] py-2.5 text-xs font-extrabold text-slate-950">
                        <Unlock className="h-4 w-4" />
                        Payment Verified ✅ Full Pages Unlocked!
                      </div>
                    )}
                    <p className="whitespace-pre-line rounded-2xl bg-slate-50 p-4 text-sm leading-relaxed text-slate-700">
                      {activeNote.content}
                    </p>
                  </motion.div>
                ) : (
                  <div className="mt-4 rounded-2xl bg-slate-950 p-4 text-center text-white">
                    <p className="text-xs font-semibold text-slate-300">
                      Full handwritten/typed notes &amp; solved derivations are locked.
                    </p>
                    <button
                      type="button"
                      disabled={unlockStage !== "idle"}
                      onClick={() => handleUnlockPaidNote(activeNote)}
                      className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-amber-400 to-[#FF4D2D] py-3 text-xs font-extrabold uppercase tracking-wider text-slate-950 shadow-lg transition hover:brightness-110 active:scale-95"
                    >
                      <Zap className="h-4 w-4" />
                      {unlockStage === "verifying"
                        ? "Verifying UPI..."
                        : `⚡ Unlock via UPI (₹${activeNote.priceINR})`}
                    </button>
                  </div>
                )}
              </motion.div>
            </motion.div>
          );
        })()}
      </AnimatePresence>

      {/* QR Pass Modal */}
      <AnimatePresence>
        {qrEvent && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm"
            onClick={() => setQrEvent(null)}
          >
            <motion.div
              initial={{ scale: 0.9 }}
              animate={{ scale: 1 }}
              exit={{ scale: 0.9 }}
              className="w-full max-w-xs rounded-3xl bg-white p-6 text-center text-slate-900 shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <span className="rounded-full bg-[#86EFAC] px-3 py-1 text-xs font-extrabold text-slate-950">
                EVENT PASS READY
              </span>
              <h4 className="mt-3 text-base font-extrabold">{qrEvent.title}</h4>
              <p className="text-xs text-slate-500">{qrEvent.venue}</p>
              <div className="mx-auto my-4 inline-grid grid-cols-5 gap-1.5 rounded-2xl bg-slate-950 p-4">
                {[1, 1, 0, 1, 1, 1, 0, 1, 0, 1, 0, 1, 1, 1, 0, 1, 0, 1, 0, 1, 1, 1, 0, 1, 1].map(
                  (cell, idx) => (
                    <span
                      key={idx}
                      className={`h-4 w-4 rounded-sm ${cell ? "bg-[#86EFAC]" : "bg-transparent"}`}
                    />
                  )
                )}
              </div>
              <button
                type="button"
                onClick={() => setQrEvent(null)}
                className="w-full rounded-full bg-slate-950 py-2 text-xs font-extrabold text-white"
              >
                Done
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
});

export default CoralPulseHub;
