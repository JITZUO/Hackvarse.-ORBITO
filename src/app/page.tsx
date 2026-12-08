"use client";

import React, { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import dynamic from "next/dynamic";
import { AnimatePresence, motion } from "framer-motion";
import {
  Bell,
  Building2,
  Flame,
  Inbox,
  Sparkles,
  Trophy,
  Wrench,
} from "lucide-react";
import CampusMarketplace from "@/components/CampusMarketplace";
import CampusPulseDial, {
  type PulseDialMode,
} from "@/components/CampusPulseDial";
import CoralPulseHub from "@/components/CoralPulseHub";
import EmptyRoomsCard from "@/components/EmptyRoomsCard";
import IssueReporterModal from "@/components/IssueReporterModal";
import OrbiBot3D from "@/components/OrbiBot3D";
import OrbiDrawer from "@/components/OrbiDrawer";
import OrbitoBentoGrid from "@/components/OrbitoBentoGrid";
import ProfileDrawer from "@/components/ProfileDrawer";
import RequestsDrawer from "@/components/RequestsDrawer";
import {
  CANTEEN_STALLS,
  EMPTY_ROOMS,
  INITIAL_MARKET_ITEMS,
  INITIAL_NOTES,
  INITIAL_PEER_POSTS,
  LIBRARY_ZONES,
  type CampusMapPin,
  type CanteenStall,
  type LibraryZone,
  type RadarRecommendation,
} from "@/data/campusMockData";
import {
  getActiveIdentity,
  getProfileServerSnapshot,
  getProfileSnapshot,
  subscribeProfile,
} from "@/lib/profileStore";
import {
  getRequestsServerSnapshot,
  getRequestsSnapshot,
  subscribeRequests,
} from "@/lib/requestsStore";

const CampusMap = dynamic(() => import("@/components/CampusMap"), {
  ssr: false,
  loading: () => (
    <div className="flex h-[380px] items-center justify-center rounded-[28px] bg-white/90 text-sm font-extrabold text-[#6D28D9] shadow-2xl">
      Loading JNCT Bhopal Live Map...
    </div>
  ),
});

const XP_STORAGE_KEY = "campusverse_xp_v1";
const XP_EVENT = "campusverse-xp-sync";

interface XpSnapshot {
  xp: number;
  streakDays: number;
}
const SERVER_XP: XpSnapshot = { xp: 140, streakDays: 4 };
let cachedXpRaw: string | null = null;
let cachedXp: XpSnapshot = SERVER_XP;

function subscribeXp(cb: () => void) {
  if (typeof window === "undefined") return () => {};
  window.addEventListener("storage", cb);
  window.addEventListener(XP_EVENT, cb);
  return () => {
    window.removeEventListener("storage", cb);
    window.removeEventListener(XP_EVENT, cb);
  };
}
function getXpSnap(): XpSnapshot {
  if (typeof window === "undefined") return SERVER_XP;
  try {
    const raw = window.localStorage.getItem(XP_STORAGE_KEY);
    if (!raw) {
      cachedXpRaw = null;
      cachedXp = SERVER_XP;
      return cachedXp;
    }
    if (raw === cachedXpRaw) return cachedXp;
    const parsed = JSON.parse(raw) as Partial<XpSnapshot>;
    cachedXpRaw = raw;
    cachedXp = {
      xp: typeof parsed.xp === "number" ? parsed.xp : SERVER_XP.xp,
      streakDays:
        typeof parsed.streakDays === "number"
          ? parsed.streakDays
          : SERVER_XP.streakDays,
    };
    return cachedXp;
  } catch {
    return SERVER_XP;
  }
}
function writeXp(next: XpSnapshot) {
  if (typeof window === "undefined") return;
  try {
    const serialized = JSON.stringify(next);
    window.localStorage.setItem(XP_STORAGE_KEY, serialized);
    cachedXpRaw = serialized;
    cachedXp = next;
    window.dispatchEvent(new Event(XP_EVENT));
  } catch {}
}

function subscribeCount(eventName: string, cb: () => void) {
  if (typeof window === "undefined") return () => {};
  window.addEventListener("storage", cb);
  window.addEventListener(eventName, cb);
  return () => {
    window.removeEventListener("storage", cb);
    window.removeEventListener(eventName, cb);
  };
}

function getStoredNotesCount(): number {
  if (typeof window === "undefined") return INITIAL_NOTES.length;
  try {
    const raw = window.localStorage.getItem("smart_campus_notes_v1");
    if (!raw) return INITIAL_NOTES.length;
    const parsed = JSON.parse(raw) as { addedNotes?: unknown[] };
    return (
      INITIAL_NOTES.length +
      (Array.isArray(parsed.addedNotes) ? parsed.addedNotes.length : 0)
    );
  } catch {
    return INITIAL_NOTES.length;
  }
}

function getStoredPeersCount(): number {
  if (typeof window === "undefined") return INITIAL_PEER_POSTS.length;
  try {
    const raw = window.localStorage.getItem("smart_campus_peer_posts_v1");
    if (!raw) return INITIAL_PEER_POSTS.length;
    const parsed = JSON.parse(raw) as { posts?: unknown[] };
    return Array.isArray(parsed.posts) && parsed.posts.length > 0
      ? parsed.posts.length
      : INITIAL_PEER_POSTS.length;
  } catch {
    return INITIAL_PEER_POSTS.length;
  }
}

function getStoredMarketCount(): number {
  if (typeof window === "undefined") return INITIAL_MARKET_ITEMS.length;
  try {
    const raw = window.localStorage.getItem("campus_pulse_market_v1");
    if (!raw) return INITIAL_MARKET_ITEMS.length;
    const parsed = JSON.parse(raw) as unknown[];
    return (
      INITIAL_MARKET_ITEMS.length + (Array.isArray(parsed) ? parsed.length : 0)
    );
  } catch {
    return INITIAL_MARKET_ITEMS.length;
  }
}

export default function OrbitoHome() {
  const [dialMode, setDialMode] = useState<PulseDialMode>("radar");
  const [isHubExpanded, setIsHubExpanded] = useState(false);
  const [isRequestsOpen, setIsRequestsOpen] = useState(false);
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [isOrbiOpen, setIsOrbiOpen] = useState(false);
  const [isOrbiThinking, setIsOrbiThinking] = useState(false);
  const [isIssueModalOpen, setIsIssueModalOpen] = useState(false);
  const [showNotifs, setShowNotifs] = useState(false);
  const [showRadarRooms, setShowRadarRooms] = useState(false);

  const [orbiExternalQuery, setOrbiExternalQuery] = useState<{
    id: number;
    text: string;
  } | null>(null);

  const [libraryZones, setLibraryZones] =
    useState<LibraryZone[]>(LIBRARY_ZONES);
  const [canteenStalls] = useState<CanteenStall[]>(CANTEEN_STALLS);

  const [geminiPick, setGeminiPick] = useState<RadarRecommendation>({
    bestAction:
      "CS-204 (2nd Floor • CSE Academic Block) is Free 1:30–3:30 PM. Matches your requirements with Projector, AC, Smart Podium (Next class: 3:30 PM (Operating Systems)).",
    recommendedSpot: "CS-204 • 2ND FLOOR • CSE ACADEMIC BLOCK",
    estimatedTimeSaved: "~10 mins saved",
    crowdLevel: "Empty Room",
    proTip: "Amenities: Projector, AC, Smart Podium.",
    fallbackUsed: false,
  });

  const [aiStatus, setAiStatus] = useState<{
    checked: boolean;
    aiConfigured: boolean;
    model: string;
  }>({
    checked: false,
    aiConfigured: false,
    model: "gemini-4-hydrogen",
  });

  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const xpStore = useSyncExternalStore(subscribeXp, getXpSnap, () => SERVER_XP);
  const notesCount = useSyncExternalStore(
    (cb) => subscribeCount("smart-campus-notes-sync", cb),
    getStoredNotesCount,
    () => INITIAL_NOTES.length
  );
  const peerCount = useSyncExternalStore(
    (cb) => subscribeCount("smart-campus-peer-sync", cb),
    getStoredPeersCount,
    () => INITIAL_PEER_POSTS.length
  );
  const marketCount = useSyncExternalStore(
    (cb) => subscribeCount("campus-pulse-market-sync", cb),
    getStoredMarketCount,
    () => INITIAL_MARKET_ITEMS.length
  );
  const requests = useSyncExternalStore(
    subscribeRequests,
    getRequestsSnapshot,
    getRequestsServerSnapshot
  );
  const profileState = useSyncExternalStore(
    subscribeProfile,
    getProfileSnapshot,
    getProfileServerSnapshot
  );
  const activeIdentity = getActiveIdentity(profileState);

  const unreadRequestCount = requests.filter(
    (r) => r.direction === "incoming" && r.status === "Pending"
  ).length;

  useEffect(() => {
    let active = true;
    fetch("/api/campus-ai")
      .then((r) => r.json())
      .then((d) => {
        if (!active) return;
        setAiStatus({
          checked: true,
          aiConfigured: Boolean(d?.aiConfigured),
          model: d?.model || "gemini-4-hydrogen",
        });
      })
      .catch(() => {
        if (!active) return;
        setAiStatus((prev) => ({ ...prev, checked: true }));
      });
    return () => {
      active = false;
    };
  }, []);

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
    window.setTimeout(() => {
      setToastMsg((prev) => (prev === msg ? null : prev));
    }, 3200);
  }, []);

  const awardXp = useCallback(
    (amount: number, reason: string) => {
      const current = getXpSnap();
      writeXp({ xp: current.xp + amount, streakDays: current.streakDays });
      showToast(`+${amount} XP • ${reason}`);
    },
    [showToast]
  );

  const handleAskBestRoute = useCallback(
    (pin: CampusMapPin, liveMetricLabel: string) => {
      const routeQuery = `Best quick route and advice to visit ${pin.name} (${liveMetricLabel}, ${pin.walkMinutesFromCse} min walk from CSE Block)`;
      setOrbiExternalQuery({ id: Date.now(), text: routeQuery });
      setIsOrbiOpen(true);
    },
    []
  );

  const handleExpandHub = useCallback(() => setIsHubExpanded(true), []);
  const handleCloseHub = useCallback(() => setIsHubExpanded(false), []);
  const handleOpenReportIssue = useCallback(() => setIsIssueModalOpen(true), []);
  const handleOpenRoute = useCallback(() => setDialMode("map"), []);

  function handleClaimSeat(zoneId: string) {
    setLibraryZones((prev) =>
      prev.map((z) =>
        z.id === zoneId && z.availableSeats > 0
          ? { ...z, availableSeats: z.availableSeats - 1 }
          : z
      )
    );
    awardXp(10, "Library Seat Booked");
  }

  const totalSeats = libraryZones.reduce((sum, z) => sum + z.totalSeats, 0);
  const openSeats = libraryZones.reduce((sum, z) => sum + z.availableSeats, 0);
  const capacityPct = Math.round(((totalSeats - openSeats) / totalSeats) * 100);
  const fastestWait = Math.min(...canteenStalls.map((s) => s.waitTimeMinutes));
  const freeRoomsNowCount = EMPTY_ROOMS.filter((r) => r.isFreeNow).length;

  const heroMetric = (() => {
    if (dialMode === "radar") {
      return {
        bigValue: `${openSeats} SEATS`,
        subtitle: `LIVE OPEN SEATS • 0${fastestWait} MIN CANTEEN • ${freeRoomsNowCount} FREE ROOMS`,
        accent: "text-[#86EFAC]",
      };
    }
    if (dialMode === "map") {
      return {
        bigValue: "4 PINS",
        subtitle: "JNCT BHOPAL LIVE MAP + EMPTY CLASSROOM FINDER",
        accent: "text-[#FEF08A]",
      };
    }
    if (dialMode === "library") {
      return {
        bigValue: `${libraryZones[0].availableSeats} POD`,
        subtitle: `${libraryZones[0].name.toUpperCase()} • EVERY SEAT CHARGER`,
        accent: "text-[#FEF08A]",
      };
    }
    if (dialMode === "canteen") {
      return {
        bigValue: `0${fastestWait} MIN`,
        subtitle: "NESCAFÉ KIOSK • LOWEST QUEUE RIGHT NOW",
        accent: "text-[#86EFAC]",
      };
    }
    if (dialMode === "market") {
      return {
        bigValue: `${marketCount} ITEMS`,
        subtitle: "ORBITO MARKET • USED CALCULATORS, KITS & BOOKS",
        accent: "text-[#FEF08A]",
      };
    }
    return {
      bigValue: `${notesCount} NOTES`,
      subtitle: `${peerCount} ACTIVE PEERS • TAP HUB BELOW TO EXPLORE`,
      accent: "text-[#FEF08A]",
    };
  })();

  return (
    <div className="relative min-h-screen overflow-hidden bg-[#7C3AED]">
      {/* Subtle Radial Dot-Matrix Halftone Overlay */}
      <div className="dot-matrix-overlay pointer-events-none fixed inset-0 z-0" />

      {/* Giant Low-Opacity Kinetic Background Marquee Text */}
      <div className="pointer-events-none fixed inset-x-0 top-1/3 z-0 -rotate-6 select-none overflow-hidden opacity-10">
        <div className="animate-pulse-marquee font-display flex w-[200%] whitespace-nowrap text-7xl font-bold uppercase tracking-wider text-white sm:text-9xl">
          <span className="mr-12">
            ORBITO • SMART CAMPUS • JNCT • LIVE RADAR • MARKETPLACE •
          </span>
          <span className="mr-12">
            ORBITO • SMART CAMPUS • JNCT • LIVE RADAR • MARKETPLACE •
          </span>
        </div>
      </div>

      {/* Floating Toast Notification */}
      <AnimatePresence>
        {toastMsg && (
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.9 }}
            className="fixed bottom-36 right-6 z-50 flex items-center gap-2 rounded-full bg-slate-950 px-4 py-2.5 text-xs font-extrabold text-[#86EFAC] shadow-2xl ring-2 ring-[#86EFAC]/50"
          >
            <Trophy className="h-4 w-4 text-[#FEF08A]" />
            {toastMsg}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Interactive 3D Floating ORBI Robot Mascot */}
      <OrbiBot3D
        onClick={() => setIsOrbiOpen((prev) => !prev)}
        isThinking={isOrbiThinking}
        isOpen={isOrbiOpen}
      />

      {/* Main Electric Violet Workspace */}
      <div className="relative z-10 mx-auto flex min-h-screen max-w-6xl flex-col justify-between px-4 py-5 pb-20 sm:px-6 lg:px-8">
        <div>
          {/* Top Header: Avatar + Requests + Report Issue + Bell */}
          <header className="flex flex-wrap items-center justify-between gap-3">
            <motion.div
              initial={{ opacity: 0, y: -14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45 }}
              className="flex items-center gap-3"
            >
              <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-2xl bg-white/10 p-1 ring-1 ring-white/30 backdrop-blur-md shadow-lg shadow-pink-500/25">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/orbito-logo.png"
                  alt="ORBITO Logo"
                  className="h-full w-full object-contain drop-shadow-[0_2px_8px_rgba(255,255,255,0.35)]"
                />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-extrabold uppercase tracking-wider text-white">
                    ORBITO • JNCT CSE
                  </span>
                  <span className="rounded-full bg-white/15 px-2.5 py-0.5 text-[10px] font-bold text-[#FEF08A] backdrop-blur-sm">
                    {aiStatus.checked
                      ? aiStatus.aiConfigured
                        ? "GEMINI LIVE"
                        : "DEMO PULSE"
                      : "SYNCING..."}
                  </span>
                </div>
                <p className="text-[11px] font-medium text-white/75">
                  Lvl {Math.floor(xpStore.xp / 100) + 1} • {xpStore.xp} XP •{" "}
                  <Flame className="inline h-3 w-3 text-[#FEF08A]" />{" "}
                  {xpStore.streakDays}d streak
                </p>
              </div>
            </motion.div>

            {/* Right Nav Actions: Report Issue + Requests + Notification Bell */}
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setIsIssueModalOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3.5 py-2 text-xs font-extrabold uppercase tracking-wider text-white ring-1 ring-white/30 backdrop-blur-md transition hover:bg-[#FF4D2D] active:scale-95"
              >
                <Wrench className="h-3.5 w-3.5 text-[#FEF08A]" />
                <span>🛠️ Report Issue</span>
              </button>

              <button
                type="button"
                onClick={() => setIsRequestsOpen(true)}
                className="relative inline-flex items-center gap-2 rounded-full bg-[#FEF08A] px-4 py-2 text-xs font-extrabold uppercase tracking-wider text-slate-950 shadow-xl shadow-purple-950/30 transition hover:scale-105 active:scale-95"
              >
                <Inbox className="h-4 w-4 text-[#6D28D9]" />
                <span>📩 Requests</span>
                <span
                  className={`flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-[10px] font-extrabold text-white ${
                    unreadRequestCount > 0
                      ? "animate-pulse bg-[#FF4D2D] shadow-md shadow-orange-500/50"
                      : "bg-slate-900"
                  }`}
                >
                  {unreadRequestCount}
                </span>
              </button>

              <div className="relative">
                <button
                  type="button"
                  onClick={() => setShowNotifs((v) => !v)}
                  className="relative flex h-10 w-10 items-center justify-center rounded-full bg-white/15 text-white ring-1 ring-white/30 backdrop-blur-md transition hover:bg-white/25 active:scale-95"
                  aria-label="Notifications"
                >
                  <Bell className="h-4 w-4" />
                  <span className="absolute -right-0.5 -top-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-[#FF4D2D] text-[9px] font-extrabold text-white ring-2 ring-[#7535DF]">
                    3
                  </span>
                </button>

                <AnimatePresence>
                  {showNotifs && (
                    <motion.div
                      initial={{ opacity: 0, y: 8, scale: 0.95 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: 8, scale: 0.95 }}
                      className="absolute right-0 z-30 mt-2 w-72 rounded-2xl bg-white p-3.5 text-slate-900 shadow-2xl"
                    >
                      <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#8347E5]">
                        ORBITO Live Alerts
                      </p>
                      <div className="mt-2 space-y-2 text-xs">
                        <div className="rounded-xl bg-[#86EFAC]/30 p-2 font-medium">
                          CS-204 & Seminar Hall B are free right now!
                        </div>
                        <div className="rounded-xl bg-[#FEF08A]/50 p-2 font-medium">
                          {unreadRequestCount} pending requests waiting in
                          Requests drawer.
                        </div>
                        <div className="rounded-xl bg-slate-100 p-2 font-medium">
                          Tap ✨ ORBI anytime for natural language answers.
                        </div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              {/* Top-Right Profile Avatar Trigger + Role Pill */}
              <button
                type="button"
                onClick={() => setIsProfileOpen(true)}
                className="flex items-center gap-2 rounded-full bg-white/15 py-1 pl-1 pr-3 text-white ring-1 ring-white/30 backdrop-blur-md transition hover:bg-white/25 active:scale-95"
                aria-label="Open Student & Faculty Profile"
              >
                <span
                  className={`flex h-8 w-8 items-center justify-center rounded-full text-base ring-2 ring-white/80 ${
                    profileState.activeRole === "student"
                      ? profileState.student.avatarBg
                      : profileState.faculty.avatarBg
                  }`}
                >
                  {profileState.activeRole === "student"
                    ? profileState.student.avatarEmoji
                    : profileState.faculty.avatarEmoji}
                </span>
                <span className="rounded-full bg-[#FEF08A] px-2 py-0.5 text-[9px] font-extrabold uppercase tracking-wider text-slate-950">
                  {activeIdentity.roleLabel}
                </span>
              </button>
            </div>
          </header>

          {/* Massive 2-line White Uppercase Display Title: ORBITO */}
          <div className="mt-4 text-center">
            <motion.div
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, delay: 0.05 }}
              className="inline-flex items-center justify-center gap-3 sm:gap-4"
            >
              <div className="h-16 w-16 shrink-0 sm:h-20 sm:w-20">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/orbito-logo.png"
                  alt="ORBITO Orbital Emblem"
                  className="h-full w-full object-contain drop-shadow-[0_8px_20px_rgba(236,72,153,0.5)]"
                />
              </div>
              <h1 className="font-display text-6xl font-bold uppercase leading-[0.9] tracking-tight text-white sm:text-8xl">
                ORBITO
              </h1>
            </motion.div>
            <motion.p
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, delay: 0.14 }}
              className="font-display text-2xl font-bold uppercase leading-none tracking-tight text-[#86EFAC] sm:text-4xl"
            >
              SMART CAMPUS RADAR
            </motion.p>
          </div>

          {/* 6-Node Curved Arc Mode Dial */}
          <div className="mt-3">
            <CampusPulseDial activeMode={dialMode} onSelectMode={setDialMode} />
          </div>

          {/* Clean Hero Live Metric (Vertical Number Roll) — Search bar moved to ORBI */}
          <section className="mx-auto mt-1 max-w-4xl text-center">
            <div className="h-20 overflow-hidden sm:h-24">
              <AnimatePresence mode="wait">
                <motion.div
                  key={`${dialMode}-${heroMetric.bigValue}`}
                  initial={{ y: 34, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  exit={{ y: -34, opacity: 0 }}
                  transition={{ type: "spring", stiffness: 320, damping: 24 }}
                  className="flex flex-col items-center justify-center"
                >
                  <div
                    className={`font-display text-5xl font-bold uppercase leading-none sm:text-6xl ${heroMetric.accent}`}
                  >
                    {heroMetric.bigValue}
                  </div>
                  <p className="mt-1.5 text-[11px] font-extrabold uppercase tracking-widest text-white/80">
                    {heroMetric.subtitle}
                  </p>
                </motion.div>
              </AnimatePresence>
            </div>

            {/* Clean Quick Access Toggle for Empty Rooms in Radar Mode */}
            {dialMode === "radar" && (
              <div className="mt-2 flex flex-wrap items-center justify-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowRadarRooms((v) => !v)}
                  className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-4 py-1.5 text-xs font-extrabold text-white ring-1 ring-white/30 backdrop-blur-md transition hover:bg-white hover:text-[#6D28D9] active:scale-95"
                >
                  <Building2 className="h-3.5 w-3.5 text-[#86EFAC]" />
                  🏫 Empty Rooms & Labs ({freeRoomsNowCount} Free Now)
                </button>
                <button
                  type="button"
                  onClick={() => setIsOrbiOpen(true)}
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#FEF08A] px-4 py-1.5 text-xs font-extrabold text-slate-950 shadow-md transition hover:brightness-105 active:scale-95"
                >
                  <Sparkles className="h-3.5 w-3.5 text-[#6D28D9]" />
                  Ask ORBI AI Anything
                </button>
              </div>
            )}

            {/* Mode-Specific Interactive Panels */}
            <div className="mt-4 text-left">
              <AnimatePresence>
                {dialMode === "radar" && showRadarRooms && (
                  <EmptyRoomsCard key="radar-rooms" onAwardXp={awardXp} />
                )}

                {dialMode === "map" && (
                  <div key="panel-map-and-rooms" className="space-y-4">
                    <CampusMap
                      libraryZones={libraryZones}
                      canteenStalls={canteenStalls}
                      onAskBestRoute={handleAskBestRoute}
                      onLocateToast={showToast}
                    />
                    <EmptyRoomsCard onAwardXp={awardXp} />
                  </div>
                )}

                {dialMode === "market" && (
                  <CampusMarketplace
                    key="panel-market"
                    onToast={showToast}
                    onAwardXp={awardXp}
                  />
                )}

                {dialMode === "library" && (
                  <motion.div
                    key="strip-library"
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -12 }}
                    className="grid grid-cols-1 gap-2 sm:grid-cols-3"
                  >
                    {libraryZones.slice(0, 3).map((z) => (
                      <div
                        key={z.id}
                        className="flex items-center justify-between rounded-2xl bg-white/15 px-3.5 py-2.5 ring-1 ring-white/25 backdrop-blur-md"
                      >
                        <div>
                          <p className="text-xs font-extrabold text-white">
                            {z.name.split("—")[0]}
                          </p>
                          <p className="text-[10px] font-semibold text-[#86EFAC]">
                            {z.availableSeats}/{z.totalSeats} free •{" "}
                            {z.powerOutlets}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleClaimSeat(z.id)}
                          className="rounded-full bg-white px-2.5 py-1 text-[10px] font-extrabold text-[#6D28D9] transition hover:bg-[#86EFAC] hover:text-slate-950"
                        >
                          Book
                        </button>
                      </div>
                    ))}
                  </motion.div>
                )}

                {dialMode === "canteen" && (
                  <motion.div
                    key="strip-canteen"
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -12 }}
                    className="grid grid-cols-1 gap-2 sm:grid-cols-3"
                  >
                    {canteenStalls.slice(0, 3).map((s) => (
                      <div
                        key={s.id}
                        className="flex items-center justify-between rounded-2xl bg-white/15 px-3.5 py-2.5 ring-1 ring-white/25 backdrop-blur-md"
                      >
                        <div>
                          <p className="text-xs font-extrabold text-white">
                            {s.name}
                          </p>
                          <p className="text-[10px] font-semibold text-[#FEF08A]">
                            {s.popularItems[0]} • {s.priceRange}
                          </p>
                        </div>
                        <span className="rounded-full bg-[#FF4D2D] px-2.5 py-1 text-[10px] font-extrabold text-white">
                          {s.waitTimeMinutes}m
                        </span>
                      </div>
                    ))}
                  </motion.div>
                )}

                {dialMode === "notes" && (
                  <motion.div
                    key="strip-notes"
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -12 }}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-white/15 px-4 py-3 ring-1 ring-white/25 backdrop-blur-md"
                  >
                    <div>
                      <p className="text-xs font-extrabold text-white">
                        {notesCount} CSE Notes & {peerCount} Active Peer Threads
                        Ready
                      </p>
                      <p className="text-[11px] font-medium text-[#FEF08A]">
                        Drop notes for instant Gemini 3-bullet TL;DR or run AI
                        Buddy Match
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setIsHubExpanded(true)}
                      className="rounded-full bg-[#FF4D2D] px-4 py-2 text-xs font-extrabold uppercase tracking-wider text-white shadow-md transition hover:brightness-110"
                    >
                      Open Coral Hub →
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </section>
        </div>

        {/* Bottom ORBITO Bento Grid + Interlocking Diagonal CTA Bars */}
        <OrbitoBentoGrid
          geminiPick={geminiPick}
          openSeats={openSeats}
          notesCount={notesCount}
          peerCount={peerCount}
          isHubExpanded={isHubExpanded}
          onExpandHub={handleExpandHub}
          onOpenReportIssue={handleOpenReportIssue}
          onOpenRoute={handleOpenRoute}
        />
      </div>

      {/* Signature Expand Transition -> Vibrant Coral-Red (#FF4D2D) Full-Screen Overlay */}
      <AnimatePresence>
        {isHubExpanded && (
          <CoralPulseHub
            openSeats={openSeats}
            capacityPercent={capacityPct}
            xp={xpStore.xp}
            onAwardXp={awardXp}
            onClose={handleCloseHub}
          />
        )}
      </AnimatePresence>

      {/* Slide-Over Requests Drawer */}
      <RequestsDrawer
        isOpen={isRequestsOpen}
        onClose={() => setIsRequestsOpen(false)}
        onToast={showToast}
        onAwardXp={awardXp}
      />

      {/* Slide-Over ORBI AI Assistant Drawer */}
      <OrbiDrawer
        isOpen={isOrbiOpen}
        onClose={() => setIsOrbiOpen(false)}
        libraryZones={libraryZones}
        canteenStalls={canteenStalls}
        externalQuery={orbiExternalQuery}
        onRecommendation={setGeminiPick}
        onThinkingChange={setIsOrbiThinking}
        onAwardXp={awardXp}
      />

      {/* Multimodal Issue Reporter Modal */}
      <IssueReporterModal
        isOpen={isIssueModalOpen}
        onClose={() => setIsIssueModalOpen(false)}
        onToast={showToast}
        onAwardXp={awardXp}
      />

      {/* Slide-Over Student & Faculty Profile Drawer */}
      <ProfileDrawer
        isOpen={isProfileOpen}
        onClose={() => setIsProfileOpen(false)}
        notesCount={notesCount}
        marketCount={marketCount}
        requestsCount={requests.length}
        issuesCount={2}
        onToast={showToast}
      />
    </div>
  );
}
