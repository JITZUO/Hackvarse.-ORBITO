"use client";

import React, { useMemo, useState, useSyncExternalStore } from "react";
import {
  Calendar,
  CheckCircle2,
  Flame,
  MapPin,
  QrCode,
  Sparkles,
  Trophy,
  Users,
  X,
} from "lucide-react";
import {
  ACHIEVEMENT_BADGES,
  CAMPUS_CLUBS,
  CAMPUS_EVENTS,
  INITIAL_LEADERBOARD,
  type CampusEvent,
  type EventCategory,
} from "@/data/campusMockData";

const EVENTS_STORAGE_KEY = "campusverse_events_clubs_v1";
const EVENTS_SYNC_EVENT = "campusverse-events-sync";

interface EventsStore {
  registeredEventIds: string[];
  joinedClubIds: string[];
}

const SERVER_EVENTS_STORE: EventsStore = {
  registeredEventIds: [],
  joinedClubIds: [],
};

let cachedEventsRaw: string | null = null;
let cachedEventsStore: EventsStore = SERVER_EVENTS_STORE;

function subscribeEventsStore(callback: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  window.addEventListener("storage", callback);
  window.addEventListener(EVENTS_SYNC_EVENT, callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(EVENTS_SYNC_EVENT, callback);
  };
}

function getEventsSnapshot(): EventsStore {
  if (typeof window === "undefined") return SERVER_EVENTS_STORE;
  try {
    const raw = window.localStorage.getItem(EVENTS_STORAGE_KEY);
    if (!raw) {
      cachedEventsRaw = null;
      cachedEventsStore = SERVER_EVENTS_STORE;
      return cachedEventsStore;
    }
    if (raw === cachedEventsRaw) return cachedEventsStore;
    const parsed = JSON.parse(raw) as Partial<EventsStore>;
    cachedEventsRaw = raw;
    cachedEventsStore = {
      registeredEventIds: Array.isArray(parsed.registeredEventIds)
        ? parsed.registeredEventIds
        : [],
      joinedClubIds: Array.isArray(parsed.joinedClubIds)
        ? parsed.joinedClubIds
        : [],
    };
    return cachedEventsStore;
  } catch {
    return SERVER_EVENTS_STORE;
  }
}

function getEventsServerSnapshot(): EventsStore {
  return SERVER_EVENTS_STORE;
}

function writeEventsStore(next: EventsStore) {
  if (typeof window === "undefined") return;
  try {
    const serialized = JSON.stringify(next);
    window.localStorage.setItem(EVENTS_STORAGE_KEY, serialized);
    cachedEventsRaw = serialized;
    cachedEventsStore = next;
    window.dispatchEvent(new Event(EVENTS_SYNC_EVENT));
  } catch {
    // Ignore storage errors
  }
}

interface EventsAndRewardsProps {
  xp: number;
  streakDays: number;
  onAwardXp: (amount: number, reason: string) => void;
}

const QR_MATRIX = [
  [1, 1, 1, 0, 1, 1, 1],
  [1, 0, 1, 1, 1, 0, 1],
  [1, 1, 1, 0, 1, 1, 1],
  [0, 1, 0, 1, 0, 1, 0],
  [1, 1, 1, 1, 0, 1, 1],
  [1, 0, 1, 0, 1, 0, 1],
  [1, 1, 1, 0, 1, 1, 1],
];

export default function EventsAndRewards({
  xp,
  streakDays,
  onAwardXp,
}: EventsAndRewardsProps) {
  const store = useSyncExternalStore(
    subscribeEventsStore,
    getEventsSnapshot,
    getEventsServerSnapshot
  );

  const [selectedCategory, setSelectedCategory] = useState<
    EventCategory | "All"
  >("All");
  const [qrModalEvent, setQrModalEvent] = useState<CampusEvent | null>(null);

  const level = Math.floor(xp / 100) + 1;
  const levelProgressPct = xp % 100;

  const leaderboard = useMemo(() => {
    const combined = [
      ...INITIAL_LEADERBOARD,
      {
        rank: 0,
        name: "You (CampusVerse)",
        college: "Turing Institute",
        xp,
        level,
        topBadge:
          xp >= 210 ? "Skill Mentor" : xp >= 150 ? "Notes Master" : "Explorer",
        isCurrentUser: true,
      },
    ]
      .sort((a, b) => b.xp - a.xp)
      .map((entry, idx) => ({ ...entry, rank: idx + 1 }));
    return combined;
  }, [xp, level]);

  const filteredEvents = useMemo(() => {
    if (selectedCategory === "All") return CAMPUS_EVENTS;
    return CAMPUS_EVENTS.filter((e) => e.category === selectedCategory);
  }, [selectedCategory]);

  function handleRegisterEvent(evt: CampusEvent) {
    if (store.registeredEventIds.includes(evt.id)) return;
    writeEventsStore({
      ...store,
      registeredEventIds: [...store.registeredEventIds, evt.id],
    });
    onAwardXp(evt.xpReward, `Registered: ${evt.title}`);
    setQrModalEvent(evt);
  }

  function handleJoinClub(clubId: string, clubName: string) {
    if (store.joinedClubIds.includes(clubId)) return;
    writeEventsStore({
      ...store,
      joinedClubIds: [...store.joinedClubIds, clubId],
    });
    onAwardXp(20, `Joined ${clubName}`);
  }

  return (
    <div className="space-y-6">
      {/* Gamification & Leaderboard Arena */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="rounded-3xl bg-white/85 p-6 shadow-xl shadow-amber-500/10 ring-1 ring-amber-100 backdrop-blur-md dark:bg-slate-900/80 dark:shadow-purple-950/30 dark:ring-purple-500/20 lg:col-span-2">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-amber-500/15 to-pink-500/15 px-3.5 py-1 text-xs font-semibold text-amber-800 dark:text-lime-300">
                <Trophy className="h-3.5 w-3.5 text-amber-600 dark:text-lime-400" />
                CampusVerse Rewards • Live XP & Badges
              </div>
              <h2 className="mt-2 text-2xl font-extrabold text-slate-900 dark:text-white">
                Level {level} Campus Trailblazer
              </h2>
            </div>

            <div className="flex items-center gap-2.5">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-amber-500 to-orange-500 px-3.5 py-1.5 text-xs font-extrabold text-white shadow-sm">
                <Flame className="h-3.5 w-3.5" />
                {streakDays}-Day Streak
              </span>
              <span className="rounded-full bg-violet-100 px-3.5 py-1.5 text-xs font-extrabold text-violet-800 dark:bg-purple-500/20 dark:text-purple-200">
                {xp} XP
              </span>
            </div>
          </div>

          <div className="mt-4">
            <div className="mb-1.5 flex items-center justify-between text-xs font-semibold text-slate-500 dark:text-slate-400">
              <span>Progress to Level {level + 1}</span>
              <span>{levelProgressPct} / 100 XP</span>
            </div>
            <div className="h-3 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
              <div
                className="h-full rounded-full bg-gradient-to-r from-violet-500 via-pink-500 to-amber-500 transition-all duration-500 dark:from-purple-500 dark:via-lime-400 dark:to-orange-400"
                style={{ width: `${Math.max(8, levelProgressPct)}%` }}
              />
            </div>
          </div>

          {/* Achievement Badges */}
          <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {ACHIEVEMENT_BADGES.map((badge) => {
              const unlocked = xp >= badge.xpThreshold;
              return (
                <div
                  key={badge.id}
                  className={`rounded-2xl p-3.5 ring-1 transition ${
                    unlocked
                      ? "bg-gradient-to-br from-white to-amber-50/60 ring-amber-200/80 shadow-sm dark:from-slate-800 dark:to-purple-950/50 dark:ring-lime-400/30"
                      : "bg-slate-50/80 opacity-65 ring-slate-200/70 dark:bg-slate-800/40 dark:ring-slate-700"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xl">{badge.icon}</span>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[10px] font-extrabold ${
                        unlocked
                          ? `bg-gradient-to-r text-white ${badge.gradient}`
                          : "bg-slate-200 text-slate-600 dark:bg-slate-700 dark:text-slate-300"
                      }`}
                    >
                      {unlocked ? "Unlocked" : `${badge.xpThreshold} XP`}
                    </span>
                  </div>
                  <p className="mt-2 text-xs font-extrabold text-slate-900 dark:text-white">
                    {badge.name}
                  </p>
                  <p className="mt-0.5 text-[11px] leading-snug text-slate-500 dark:text-slate-400">
                    {badge.description}
                  </p>
                </div>
              );
            })}
          </div>
        </div>

        {/* Campus Leaderboard */}
        <div className="rounded-3xl bg-white/85 p-6 shadow-xl shadow-indigo-500/10 ring-1 ring-indigo-100 backdrop-blur-md dark:bg-slate-900/80 dark:shadow-purple-950/30 dark:ring-purple-500/20">
          <h3 className="flex items-center gap-2 text-base font-extrabold text-slate-900 dark:text-white">
            <Sparkles className="h-4 w-4 text-amber-500" />
            Cross-College Leaderboard
          </h3>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            Earn XP via notes, swaps, replies & events
          </p>

          <div className="mt-4 space-y-2.5">
            {leaderboard.map((row) => (
              <div
                key={row.name}
                className={`flex items-center justify-between rounded-2xl px-3.5 py-2.5 ring-1 ${
                  row.isCurrentUser
                    ? "bg-gradient-to-r from-violet-50 to-pink-50 ring-violet-300 dark:from-purple-900/50 dark:to-fuchsia-900/40 dark:ring-lime-400/50"
                    : "bg-white/90 ring-slate-100 dark:bg-slate-800/70 dark:ring-slate-700/70"
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <span
                    className={`flex h-7 w-7 items-center justify-center rounded-full text-xs font-extrabold ${
                      row.rank === 1
                        ? "bg-amber-400 text-amber-950"
                        : row.rank === 2
                          ? "bg-slate-200 text-slate-800"
                          : row.rank === 3
                            ? "bg-orange-200 text-orange-900"
                            : "bg-indigo-50 text-indigo-700 dark:bg-slate-700 dark:text-slate-200"
                    }`}
                  >
                    #{row.rank}
                  </span>
                  <div>
                    <p className="text-xs font-extrabold text-slate-900 dark:text-white">
                      {row.name}
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      {row.college} • {row.topBadge}
                    </p>
                  </div>
                </div>
                <span className="text-xs font-extrabold text-violet-700 dark:text-lime-300">
                  {row.xp} XP
                </span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Events Discovery */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-xl font-extrabold text-slate-900 dark:text-white">
              Upcoming Events & Hackathons
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Register for instant QR check-in passes and XP bonuses
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {(
              ["All", "Hackathon", "Technical", "Workshop", "Cultural"] as const
            ).map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition active:scale-95 ${
                  selectedCategory === cat
                    ? "bg-gradient-to-r from-pink-500 to-orange-500 text-white shadow-md"
                    : "bg-white/85 text-slate-600 ring-1 ring-slate-200 hover:bg-white dark:bg-slate-800 dark:text-slate-300 dark:ring-slate-700"
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          {filteredEvents.map((evt) => {
            const isRegistered = store.registeredEventIds.includes(evt.id);
            return (
              <article
                key={evt.id}
                className="flex flex-col justify-between rounded-3xl bg-white/85 p-5 shadow-lg shadow-pink-500/10 ring-1 ring-white backdrop-blur-md dark:bg-slate-900/80 dark:ring-purple-500/20"
              >
                <div>
                  <div
                    className={`mb-4 flex items-center justify-between rounded-2xl bg-gradient-to-r px-4 py-2.5 text-white ${evt.gradient}`}
                  >
                    <span className="text-xs font-extrabold uppercase tracking-wider">
                      {evt.category} • {evt.college}
                    </span>
                    <span className="rounded-full bg-white/20 px-2.5 py-0.5 text-xs font-extrabold backdrop-blur-sm">
                      +{evt.xpReward} XP
                    </span>
                  </div>

                  <h4 className="text-lg font-extrabold text-slate-900 dark:text-white">
                    {evt.title}
                  </h4>
                  <p className="mt-1 text-xs font-semibold text-slate-500 dark:text-slate-400">
                    Hosted by {evt.organizer}
                  </p>
                  <p className="mt-2.5 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                    {evt.description}
                  </p>

                  <div className="mt-3 flex flex-wrap gap-3 text-xs font-semibold text-slate-600 dark:text-slate-300">
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="h-3.5 w-3.5 text-pink-500" />
                      {evt.dateLabel}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="h-3.5 w-3.5 text-violet-500" />
                      {evt.venue}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Users className="h-3.5 w-3.5 text-emerald-500" />
                      {evt.spotsLeft} spots left
                    </span>
                  </div>
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 dark:border-slate-800">
                  <span className="rounded-full bg-slate-100 px-3 py-1 text-[11px] font-bold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                    {evt.teamAllowed ? "Solo or Squad" : "Individual Entry"}
                  </span>

                  {isRegistered ? (
                    <button
                      type="button"
                      onClick={() => setQrModalEvent(evt)}
                      className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-4 py-2 text-xs font-bold text-emerald-700 ring-1 ring-emerald-200 transition hover:bg-emerald-100 dark:bg-lime-400/15 dark:text-lime-300 dark:ring-lime-400/30"
                    >
                      <QrCode className="h-3.5 w-3.5" />
                      View QR Pass
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => handleRegisterEvent(evt)}
                      className={`inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r px-4 py-2 text-xs font-bold text-white shadow-md transition hover:brightness-110 active:scale-95 ${evt.gradient}`}
                    >
                      Register (+{evt.xpReward} XP)
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* Active Campus Clubs */}
      <section className="rounded-3xl bg-white/85 p-6 shadow-xl shadow-violet-500/10 ring-1 ring-white backdrop-blur-md dark:bg-slate-900/80 dark:ring-purple-500/20">
        <h3 className="text-lg font-extrabold text-slate-900 dark:text-white">
          Student Clubs & Communities
        </h3>
        <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-3">
          {CAMPUS_CLUBS.map((club) => {
            const joined = store.joinedClubIds.includes(club.id);
            return (
              <div
                key={club.id}
                className="flex flex-col justify-between rounded-2xl bg-slate-50/90 p-4 ring-1 ring-slate-100 dark:bg-slate-800/70 dark:ring-slate-700"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`rounded-full bg-gradient-to-r px-2.5 py-0.5 text-[10px] font-extrabold text-white ${club.accentGradient}`}
                    >
                      {club.category}
                    </span>
                    <span className="text-xs font-bold text-slate-500 dark:text-slate-400">
                      {club.members + (joined ? 1 : 0)} members
                    </span>
                  </div>
                  <h4 className="mt-2.5 text-sm font-extrabold text-slate-900 dark:text-white">
                    {club.name}
                  </h4>
                  <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
                    {club.tagline}
                  </p>
                </div>

                <div className="mt-4 flex items-center justify-between gap-2 pt-2">
                  <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                    {club.nextMeetup}
                  </span>
                  <button
                    type="button"
                    disabled={joined}
                    onClick={() => handleJoinClub(club.id, club.name)}
                    className={`inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-bold transition ${
                      joined
                        ? "bg-emerald-50 text-emerald-700 dark:bg-lime-400/15 dark:text-lime-300"
                        : "bg-slate-900 text-white hover:bg-violet-600 dark:bg-purple-600 dark:hover:bg-purple-500"
                    }`}
                  >
                    {joined ? (
                      <>
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Joined
                      </>
                    ) : (
                      "Join (+20 XP)"
                    )}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* QR Check-In Pass Modal */}
      {qrModalEvent && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm"
          onClick={() => setQrModalEvent(null)}
        >
          <div
            className="w-full max-w-sm rounded-3xl bg-white p-6 text-center shadow-2xl dark:bg-slate-900 dark:ring-1 dark:ring-purple-500/30"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-extrabold text-emerald-700 dark:bg-lime-400/15 dark:text-lime-300">
                QR Check-In Ready
              </span>
              <button
                type="button"
                onClick={() => setQrModalEvent(null)}
                className="rounded-full bg-slate-100 p-1.5 text-slate-500 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300"
                aria-label="Close pass"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <h4 className="mt-4 text-lg font-extrabold text-slate-900 dark:text-white">
              {qrModalEvent.title}
            </h4>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              {qrModalEvent.dateLabel} • {qrModalEvent.venue}
            </p>

            <div className="mx-auto my-5 inline-grid grid-cols-7 gap-1.5 rounded-2xl bg-white p-4 shadow-inner ring-1 ring-slate-200">
              {QR_MATRIX.flatMap((row, rIdx) =>
                row.map((cell, cIdx) => (
                  <span
                    key={`${rIdx}-${cIdx}`}
                    className={`h-4 w-4 rounded-sm ${
                      cell ? "bg-slate-900" : "bg-transparent"
                    }`}
                  />
                ))
              )}
            </div>

            <p className="font-mono text-xs font-bold tracking-widest text-violet-700 dark:text-lime-300">
              PASS-{qrModalEvent.id.toUpperCase()}-2026
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
