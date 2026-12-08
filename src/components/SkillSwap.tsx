"use client";

import React, { useState, useSyncExternalStore } from "react";
import {
  ArrowLeftRight,
  CalendarClock,
  CheckCircle2,
  GraduationCap,
  Sparkles,
  Star,
  UserCheck,
} from "lucide-react";
import {
  AVAILABLE_SKILLS,
  SKILL_PROFILES,
  type SkillProfile,
  type SkillSwapMatchResult,
} from "@/data/campusMockData";

const SKILL_SWAP_STORAGE_KEY = "campusverse_skill_swaps_v1";
const SKILL_SWAP_EVENT = "campusverse-skill-swap-sync";

interface SkillSwapStore {
  requestedIds: string[];
  canTeach: string[];
  wantsToLearn: string[];
}

const SERVER_SKILL_STORE: SkillSwapStore = {
  requestedIds: [],
  canTeach: ["C++ & DSA"],
  wantsToLearn: ["UI/UX & Figma"],
};

let cachedSkillRaw: string | null = null;
let cachedSkillStore: SkillSwapStore = SERVER_SKILL_STORE;

function subscribeSkillStore(callback: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  window.addEventListener("storage", callback);
  window.addEventListener(SKILL_SWAP_EVENT, callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(SKILL_SWAP_EVENT, callback);
  };
}

function getSkillSnapshot(): SkillSwapStore {
  if (typeof window === "undefined") return SERVER_SKILL_STORE;
  try {
    const raw = window.localStorage.getItem(SKILL_SWAP_STORAGE_KEY);
    if (!raw) {
      cachedSkillRaw = null;
      cachedSkillStore = SERVER_SKILL_STORE;
      return cachedSkillStore;
    }
    if (raw === cachedSkillRaw) return cachedSkillStore;
    const parsed = JSON.parse(raw) as Partial<SkillSwapStore>;
    cachedSkillRaw = raw;
    cachedSkillStore = {
      requestedIds: Array.isArray(parsed.requestedIds)
        ? parsed.requestedIds
        : [],
      canTeach:
        Array.isArray(parsed.canTeach) && parsed.canTeach.length > 0
          ? parsed.canTeach
          : SERVER_SKILL_STORE.canTeach,
      wantsToLearn:
        Array.isArray(parsed.wantsToLearn) && parsed.wantsToLearn.length > 0
          ? parsed.wantsToLearn
          : SERVER_SKILL_STORE.wantsToLearn,
    };
    return cachedSkillStore;
  } catch {
    return SERVER_SKILL_STORE;
  }
}

function getSkillServerSnapshot(): SkillSwapStore {
  return SERVER_SKILL_STORE;
}

function writeSkillStore(next: SkillSwapStore) {
  if (typeof window === "undefined") return;
  try {
    const serialized = JSON.stringify(next);
    window.localStorage.setItem(SKILL_SWAP_STORAGE_KEY, serialized);
    cachedSkillRaw = serialized;
    cachedSkillStore = next;
    window.dispatchEvent(new Event(SKILL_SWAP_EVENT));
  } catch {
    // Ignore storage errors
  }
}

interface SkillSwapProps {
  onAwardXp: (amount: number, reason: string) => void;
}

export default function SkillSwap({ onAwardXp }: SkillSwapProps) {
  const store = useSyncExternalStore(
    subscribeSkillStore,
    getSkillSnapshot,
    getSkillServerSnapshot
  );

  const [isMatching, setIsMatching] = useState(false);
  const [matchResult, setMatchResult] = useState<SkillSwapMatchResult | null>(
    null
  );
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  function toggleSkill(listKey: "canTeach" | "wantsToLearn", skill: string) {
    const current = store[listKey];
    const exists = current.includes(skill);
    if (exists && current.length === 1) return; // keep at least 1 selected
    const updated = exists
      ? current.filter((s) => s !== skill)
      : [...current, skill];
    writeSkillStore({ ...store, [listKey]: updated });
  }

  async function handleFindMatches() {
    setErrorMsg(null);
    setIsMatching(true);
    try {
      const res = await fetch("/api/campus-ai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "skill-swap",
          canTeach: store.canTeach,
          wantsToLearn: store.wantsToLearn,
          profiles: SKILL_PROFILES,
        }),
      });
      const json = await res.json();
      if (json?.data?.matches) {
        setMatchResult(json.data as SkillSwapMatchResult);
        onAwardXp(15, "AI Skill Swap Match");
      } else {
        setErrorMsg(json?.error || "Could not match skills right now.");
      }
    } catch {
      setErrorMsg("Network hiccup—try finding swaps again.");
    } finally {
      setIsMatching(false);
    }
  }

  function handleRequestSession(profile: SkillProfile) {
    if (store.requestedIds.includes(profile.id)) return;
    writeSkillStore({
      ...store,
      requestedIds: [...store.requestedIds, profile.id],
    });
    onAwardXp(25, `Requested Swap with ${profile.name}`);
  }

  return (
    <div className="space-y-6">
      {/* Interactive Skill Matcher Card */}
      <section className="relative overflow-hidden rounded-3xl bg-white/85 p-6 shadow-xl shadow-violet-500/10 ring-1 ring-violet-100 backdrop-blur-md dark:bg-slate-900/80 dark:shadow-purple-900/30 dark:ring-purple-500/20 sm:p-8">
        <div className="pointer-events-none absolute -right-12 -top-12 h-44 w-44 rounded-full bg-gradient-to-br from-violet-400/30 to-lime-300/30 blur-2xl" />
        <div className="relative space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-violet-500/15 to-fuchsia-500/15 px-3.5 py-1 text-xs font-semibold text-violet-700 dark:text-violet-300">
                <ArrowLeftRight className="h-3.5 w-3.5 text-violet-600 dark:text-lime-400" />
                CampusVerse Skill Exchange • Cross-College Peer Learning
              </div>
              <h2 className="mt-2 text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-3xl">
                Trade what you know for{" "}
                <span className="bg-gradient-to-r from-violet-600 via-fuchsia-500 to-amber-500 bg-clip-text text-transparent dark:from-purple-400 dark:via-lime-300 dark:to-orange-400">
                  what you want to learn
                </span>
              </h2>
            </div>

            <button
              type="button"
              disabled={isMatching}
              onClick={() => void handleFindMatches()}
              className="inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-violet-600 via-purple-600 to-fuchsia-600 px-5 py-3 text-sm font-bold text-white shadow-lg shadow-violet-500/30 transition hover:brightness-110 active:scale-95 disabled:opacity-60"
            >
              <Sparkles className="h-4 w-4 text-lime-300" />
              {isMatching ? "Finding 2-Way Swaps..." : "✨ Find AI Mutual Swaps"}
            </button>
          </div>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <div className="rounded-2xl bg-violet-50/75 p-4 ring-1 ring-violet-100 dark:bg-slate-800/75 dark:ring-purple-500/20">
              <p className="mb-2.5 text-xs font-extrabold uppercase tracking-wider text-violet-700 dark:text-purple-300">
                1. Skills I Can Teach
              </p>
              <div className="flex flex-wrap gap-2">
                {AVAILABLE_SKILLS.map((skill) => {
                  const selected = store.canTeach.includes(skill);
                  return (
                    <button
                      key={skill}
                      type="button"
                      onClick={() => toggleSkill("canTeach", skill)}
                      className={`rounded-full px-3 py-1.5 text-xs font-bold transition active:scale-95 ${
                        selected
                          ? "bg-gradient-to-r from-violet-600 to-fuchsia-600 text-white shadow-sm"
                          : "bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-violet-50 dark:bg-slate-900 dark:text-slate-300 dark:ring-slate-700"
                      }`}
                    >
                      {skill}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="rounded-2xl bg-emerald-50/75 p-4 ring-1 ring-emerald-100 dark:bg-slate-800/75 dark:ring-lime-400/20">
              <p className="mb-2.5 text-xs font-extrabold uppercase tracking-wider text-emerald-700 dark:text-lime-300">
                2. Skills I Want to Learn
              </p>
              <div className="flex flex-wrap gap-2">
                {AVAILABLE_SKILLS.map((skill) => {
                  const selected = store.wantsToLearn.includes(skill);
                  return (
                    <button
                      key={skill}
                      type="button"
                      onClick={() => toggleSkill("wantsToLearn", skill)}
                      className={`rounded-full px-3 py-1.5 text-xs font-bold transition active:scale-95 ${
                        selected
                          ? "bg-gradient-to-r from-emerald-500 to-teal-500 text-white shadow-sm dark:from-lime-400 dark:to-emerald-500 dark:text-slate-950"
                          : "bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-emerald-50 dark:bg-slate-900 dark:text-slate-300 dark:ring-slate-700"
                      }`}
                    >
                      {skill}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {errorMsg && (
            <p className="rounded-xl bg-rose-50 px-3.5 py-2 text-xs font-medium text-rose-700">
              {errorMsg}
            </p>
          )}

          {/* AI Skill Match Output */}
          {matchResult && (
            <div className="rounded-2xl bg-gradient-to-br from-violet-50 via-fuchsia-50 to-lime-50 p-4 ring-1 ring-violet-200 dark:from-purple-950/60 dark:via-slate-900 dark:to-emerald-950/40 dark:ring-purple-500/30">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-violet-800 dark:text-lime-300">
                  <Sparkles className="h-4 w-4" />
                  Top AI Mutual Skill Matches
                </p>
                <span className="rounded-full bg-white/90 px-3 py-1 text-[11px] font-bold text-violet-700 dark:bg-slate-800 dark:text-purple-200">
                  {matchResult.studyTip}
                </span>
              </div>

              <div className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-3">
                {matchResult.matches.map((m) => (
                  <div
                    key={m.profileId}
                    className="rounded-2xl bg-white/95 p-3.5 shadow-sm ring-1 ring-violet-100 dark:bg-slate-900/90 dark:ring-purple-500/20"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-extrabold text-slate-900 dark:text-white">
                        {m.name}
                      </span>
                      <span className="rounded-full bg-gradient-to-r from-emerald-500 to-teal-500 px-2.5 py-0.5 text-[11px] font-extrabold text-white dark:from-lime-400 dark:to-emerald-400 dark:text-slate-950">
                        {m.matchScore}% Match
                      </span>
                    </div>
                    <p className="mt-1.5 text-xs font-medium text-slate-700 dark:text-slate-300">
                      {m.mutualSwapSummary}
                    </p>
                    <p className="mt-2 rounded-xl bg-violet-50/80 p-2 text-[11px] font-semibold text-violet-800 dark:bg-purple-950/50 dark:text-purple-200">
                      {m.suggestedSessionPlan}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Mentor Profiles Grid */}
      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        {SKILL_PROFILES.map((profile) => {
          const isRequested = store.requestedIds.includes(profile.id);
          return (
            <article
              key={profile.id}
              className="flex flex-col justify-between rounded-3xl bg-white/85 p-5 shadow-lg shadow-violet-500/10 ring-1 ring-violet-100/80 backdrop-blur-md transition hover:-translate-y-0.5 dark:bg-slate-900/80 dark:shadow-purple-950/30 dark:ring-purple-500/20"
            >
              <div>
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div
                      className={`flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br text-sm font-extrabold text-white shadow-md ${profile.avatarGradient}`}
                    >
                      {profile.name
                        .split(" ")
                        .map((n) => n[0])
                        .join("")}
                    </div>
                    <div>
                      <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
                        {profile.name}
                      </h3>
                      <p className="flex items-center gap-1 text-xs font-medium text-slate-500 dark:text-slate-400">
                        <GraduationCap className="h-3.5 w-3.5 text-violet-500" />
                        {profile.college} • {profile.yearBranch}
                      </p>
                    </div>
                  </div>

                  <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-1 text-xs font-bold text-amber-700 dark:bg-amber-500/15 dark:text-amber-300">
                    <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-500" />
                    {profile.rating} ({profile.sessionsHosted})
                  </span>
                </div>

                <p className="mt-3 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                  {profile.bio}
                </p>

                <div className="mt-4 space-y-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-violet-600 dark:text-purple-300">
                      Teaches:
                    </span>
                    {profile.canTeach.map((s) => (
                      <span
                        key={s}
                        className="rounded-full bg-violet-50 px-2.5 py-0.5 text-[11px] font-bold text-violet-700 dark:bg-purple-500/20 dark:text-purple-200"
                      >
                        {s}
                      </span>
                    ))}
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-600 dark:text-lime-300">
                      Wants:
                    </span>
                    {profile.wantsToLearn.map((s) => (
                      <span
                        key={s}
                        className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700 dark:bg-lime-400/15 dark:text-lime-300"
                      >
                        {s}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3 dark:border-slate-800">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 dark:text-slate-400">
                  <CalendarClock className="h-3.5 w-3.5 text-fuchsia-500" />
                  {profile.availability}
                </span>

                <button
                  type="button"
                  disabled={isRequested}
                  onClick={() => handleRequestSession(profile)}
                  className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-bold transition active:scale-95 ${
                    isRequested
                      ? "bg-emerald-50 text-emerald-700 dark:bg-lime-400/15 dark:text-lime-300"
                      : "bg-gradient-to-r from-violet-600 to-fuchsia-600 text-white shadow-md shadow-violet-500/25 hover:brightness-110"
                  }`}
                >
                  {isRequested ? (
                    <>
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Swap Requested
                    </>
                  ) : (
                    <>
                      <UserCheck className="h-3.5 w-3.5" />
                      Request 45m Swap (+25 XP)
                    </>
                  )}
                </button>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
