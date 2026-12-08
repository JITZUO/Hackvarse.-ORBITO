"use client";

import React, { useState } from "react";
import {
  Armchair,
  Clock,
  Coffee,
  Flame,
  Lightbulb,
  MapPin,
  PlugZap,
  RefreshCw,
  Search,
  Sparkles,
  Users,
  Volume2,
  Zap,
} from "lucide-react";
import {
  RADAR_PROMPT_CHIPS,
  type CanteenStall,
  type LibraryZone,
  type RadarRecommendation,
} from "@/data/campusMockData";

interface CampusRadarProps {
  libraryZones: LibraryZone[];
  canteenStalls: CanteenStall[];
  onClaimSeat: (zoneId: string) => void;
  onSimulatePulse: () => void;
  onAwardXp?: (amount: number, reason: string) => void;
}

export default function CampusRadar({
  libraryZones,
  canteenStalls,
  onClaimSeat,
  onSimulatePulse,
  onAwardXp,
}: CampusRadarProps) {
  const [query, setQuery] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [recommendation, setRecommendation] =
    useState<RadarRecommendation | null>(null);
  const [lastQuery, setLastQuery] = useState("");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  async function askCampusRadar(customQuery?: string) {
    const activeQuery = (customQuery ?? query).trim();
    if (!activeQuery) {
      setErrorMsg("Type a campus question or tap one of the quick chips below.");
      return;
    }

    if (customQuery) {
      setQuery(customQuery);
    }
    setErrorMsg(null);
    setIsLoading(true);
    setLastQuery(activeQuery);

    try {
      const res = await fetch("/api/campus-ai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "radar",
          query: activeQuery,
          libraryZones,
          canteenStalls,
        }),
      });
      const json = await res.json();
      if (json?.data) {
        setRecommendation(json.data as RadarRecommendation);
        onAwardXp?.(10, "Campus Radar AI Search");
      } else {
        setErrorMsg(json?.error || "Could not fetch recommendation right now.");
      }
    } catch {
      setErrorMsg("Network hiccup—try asking again in a second.");
    } finally {
      setIsLoading(false);
    }
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    void askCampusRadar();
  }

  return (
    <div className="space-y-6">
      {/* Hero Natural Language Query Card */}
      <section className="relative overflow-hidden rounded-3xl bg-white/85 p-6 shadow-xl shadow-indigo-500/10 ring-1 ring-indigo-100 backdrop-blur-md dark:bg-slate-900/80 dark:shadow-purple-950/30 dark:ring-purple-500/20 sm:p-8">
        <div className="pointer-events-none absolute -right-14 -top-14 h-44 w-44 rounded-full bg-gradient-to-br from-indigo-300/35 to-purple-300/35 blur-2xl" />
        <div className="relative">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-indigo-500/15 to-violet-500/15 px-3.5 py-1 text-xs font-semibold text-indigo-700 dark:text-purple-300">
                <Zap className="h-3.5 w-3.5 text-indigo-600 dark:text-lime-400" />
                Campus Radar • Natural Language AI
              </div>
              <span className="rounded-full bg-amber-50 px-3 py-1 text-[11px] font-bold text-amber-800 ring-1 ring-amber-200/70 dark:bg-amber-500/15 dark:text-amber-300 dark:ring-amber-400/30">
                Simulated Demo Telemetry
              </span>
            </div>
            <button
              type="button"
              onClick={onSimulatePulse}
              className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700 transition hover:bg-indigo-100 active:scale-95 dark:bg-purple-500/20 dark:text-purple-200 dark:hover:bg-purple-500/30"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Simulate Footfall
            </button>
          </div>

          <h2 className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-3xl">
            Where should you go on campus{" "}
            <span className="bg-gradient-to-r from-indigo-600 via-violet-600 to-purple-600 bg-clip-text text-transparent dark:from-purple-400 dark:via-lime-300 dark:to-orange-400">
              right now?
            </span>
          </h2>
          <p className="mt-1.5 max-w-2xl text-sm text-slate-600 dark:text-slate-300">
            Ask in plain English—Gemini reads campus library seat counts, power
            outlets, and canteen queue wait times (demo mode) to give one instant action.
          </p>

          <form onSubmit={handleSubmit} className="mt-5 flex flex-col gap-3 sm:flex-row">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-indigo-400" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="e.g. Quiet seat with charger near CS block or quick snack under 10 mins..."
                className="w-full rounded-2xl bg-white/95 py-3.5 pl-12 pr-4 text-sm font-medium text-slate-800 shadow-sm shadow-indigo-500/10 ring-1 ring-indigo-200/80 transition placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-violet-500"
              />
            </div>
            <button
              type="submit"
              disabled={isLoading}
              className="inline-flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-indigo-600 via-violet-600 to-purple-600 px-6 py-3.5 text-sm font-bold text-white shadow-lg shadow-indigo-500/30 transition hover:brightness-110 active:scale-[0.98] disabled:opacity-60"
            >
              <Sparkles className="h-4 w-4" />
              {isLoading ? "Scanning Campus..." : "Ask Campus AI"}
            </button>
          </form>

          {/* 3 Clickable Prompt Chips */}
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Try asking:
            </span>
            {RADAR_PROMPT_CHIPS.map((chip, idx) => {
              const chipGradients = [
                "from-indigo-50 to-violet-50 text-indigo-700 ring-indigo-200/70 hover:from-indigo-100 hover:to-violet-100",
                "from-pink-50 to-amber-50 text-rose-700 ring-rose-200/70 hover:from-pink-100 hover:to-amber-100",
                "from-emerald-50 to-cyan-50 text-teal-700 ring-teal-200/70 hover:from-emerald-100 hover:to-cyan-100",
              ];
              return (
                <button
                  key={chip}
                  type="button"
                  onClick={() => void askCampusRadar(chip)}
                  className={`rounded-full bg-gradient-to-r px-3.5 py-1.5 text-xs font-semibold ring-1 transition active:scale-95 ${chipGradients[idx % chipGradients.length]}`}
                >
                  {chip}
                </button>
              );
            })}
          </div>

          {errorMsg && (
            <p className="mt-3 rounded-xl bg-rose-50 px-3.5 py-2 text-xs font-medium text-rose-700">
              {errorMsg}
            </p>
          )}
        </div>
      </section>

      {/* AI Recommendation Card */}
      {(isLoading || recommendation) && (
        <section className="rounded-3xl bg-gradient-to-br from-indigo-600 via-violet-600 to-purple-600 p-[1.5px] shadow-xl shadow-violet-500/20">
          <div className="rounded-[22px] bg-white/95 p-6 backdrop-blur-md">
            {isLoading ? (
              <div className="flex items-center gap-4 py-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-500 to-purple-600 text-white shadow-md shadow-indigo-500/25">
                  <Sparkles className="h-5 w-5 animate-pulse" />
                </div>
                <div className="flex-1 space-y-2">
                  <div className="h-3.5 w-48 animate-pulse rounded-full bg-indigo-100" />
                  <div className="h-3 w-full max-w-md animate-pulse rounded-full bg-violet-100" />
                </div>
              </div>
            ) : (
              recommendation && (
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-600 to-purple-600 text-white shadow-md shadow-indigo-500/25">
                        <Sparkles className="h-4 w-4" />
                      </span>
                      <div>
                        <p className="text-[11px] font-bold uppercase tracking-wider text-indigo-600">
                          AI Radar Recommendation
                        </p>
                        <p className="text-xs text-slate-500">
                          For: &ldquo;{lastQuery}&rdquo;
                        </p>
                      </div>
                    </div>
                    <span className="rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700">
                      {recommendation.fallbackUsed
                        ? "⚡ Instant Telemetry Engine"
                        : "✨ Live Gemini Answer"}
                    </span>
                  </div>

                  <div className="rounded-2xl bg-gradient-to-r from-indigo-50/90 via-violet-50/90 to-purple-50/90 p-4">
                    <div className="flex flex-wrap items-center gap-2 text-sm font-bold text-indigo-950">
                      <MapPin className="h-4 w-4 text-violet-600" />
                      {recommendation.recommendedSpot}
                    </div>
                    <p className="mt-1.5 text-sm leading-relaxed text-slate-700">
                      {recommendation.bestAction}
                    </p>
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                    <div className="rounded-2xl bg-emerald-50/80 p-3.5 ring-1 ring-emerald-100">
                      <div className="flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
                        <Clock className="h-3.5 w-3.5" />
                        Estimated Time Saved
                      </div>
                      <p className="mt-1 text-base font-extrabold text-emerald-950">
                        {recommendation.estimatedTimeSaved}
                      </p>
                    </div>

                    <div className="rounded-2xl bg-amber-50/80 p-3.5 ring-1 ring-amber-100">
                      <div className="flex items-center gap-1.5 text-xs font-semibold text-amber-700">
                        <Users className="h-3.5 w-3.5" />
                        Live Crowd Level
                      </div>
                      <p className="mt-1 text-base font-extrabold text-amber-950">
                        {recommendation.crowdLevel}
                      </p>
                    </div>

                    <div className="rounded-2xl bg-violet-50/80 p-3.5 ring-1 ring-violet-100">
                      <div className="flex items-center gap-1.5 text-xs font-semibold text-violet-700">
                        <Lightbulb className="h-3.5 w-3.5" />
                        Campus Pro Tip
                      </div>
                      <p className="mt-1 text-xs font-semibold leading-snug text-violet-950">
                        {recommendation.proTip}
                      </p>
                    </div>
                  </div>
                </div>
              )
            )}
          </div>
        </section>
      )}

      {/* Live Telemetry Split Grid */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Library & Study Zones */}
        <section className="rounded-3xl bg-white/85 p-5 shadow-xl shadow-indigo-500/10 ring-1 ring-indigo-100/80 backdrop-blur-md dark:bg-slate-900/80 dark:shadow-purple-950/30 dark:ring-purple-500/20 sm:p-6">
          <div className="mb-4 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-500 to-violet-600 text-white shadow-md shadow-indigo-500/25">
                <Armchair className="h-5 w-5" />
              </span>
              <div>
                <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                  Smart Library Seats
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Green: Low • Yellow: Moderate • Red: High occupancy
                </p>
              </div>
            </div>
            <span className="rounded-full bg-indigo-50 px-3 py-1 text-xs font-bold text-indigo-700 dark:bg-purple-500/20 dark:text-purple-200">
              {libraryZones.reduce((sum, z) => sum + z.availableSeats, 0)} open
            </span>
          </div>

          <div className="space-y-3">
            {libraryZones.map((zone) => {
              const freePct = Math.round(
                (zone.availableSeats / zone.totalSeats) * 100
              );
              const barColor =
                freePct > 35
                  ? "from-emerald-400 to-teal-500"
                  : freePct > 18
                    ? "from-amber-400 to-orange-500"
                    : "from-rose-400 to-pink-500";
              const occupancyLabel =
                freePct > 35
                  ? { text: "Low", cls: "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300" }
                  : freePct > 18
                    ? { text: "Moderate", cls: "bg-amber-50 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300" }
                    : { text: "High", cls: "bg-rose-50 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300" };

              return (
                <div
                  key={zone.id}
                  className="rounded-2xl bg-white/90 p-4 shadow-sm shadow-indigo-500/5 ring-1 ring-slate-100 transition hover:shadow-md hover:shadow-indigo-500/10 dark:bg-slate-800/80 dark:ring-slate-700/70"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <h4 className="font-bold text-slate-900 dark:text-white">{zone.name}</h4>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {zone.building} • {zone.floor} • {zone.walkMinutes} min walk
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${occupancyLabel.cls}`}>
                        {occupancyLabel.text}
                      </span>
                      <span className="rounded-full bg-indigo-50 px-2.5 py-1 text-xs font-extrabold text-indigo-700 dark:bg-purple-500/20 dark:text-purple-200">
                        {zone.availableSeats}/{zone.totalSeats} free
                      </span>
                      <button
                        type="button"
                        disabled={zone.availableSeats === 0}
                        onClick={() => onClaimSeat(zone.id)}
                        className="rounded-full bg-gradient-to-r from-indigo-500 to-violet-600 px-2.5 py-1 text-[11px] font-bold text-white shadow-sm transition hover:brightness-110 active:scale-95 disabled:opacity-40"
                      >
                        Book Seat
                      </button>
                    </div>
                  </div>

                  <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      className={`h-full rounded-full bg-gradient-to-r transition-all duration-500 ${barColor}`}
                      style={{ width: `${Math.max(4, freePct)}%` }}
                    />
                  </div>

                  <div className="mt-2.5 flex flex-wrap items-center gap-1.5 text-[11px] font-semibold">
                    <span className="inline-flex items-center gap-1 rounded-full bg-violet-50 px-2.5 py-0.5 text-violet-700">
                      <PlugZap className="h-3 w-3" />
                      {zone.powerOutlets}
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-full bg-sky-50 px-2.5 py-0.5 text-sky-700">
                      <Volume2 className="h-3 w-3" />
                      {zone.noiseLevel}
                    </span>
                    {zone.amenities.slice(0, 2).map((item) => (
                      <span
                        key={item}
                        className="rounded-full bg-slate-100 px-2.5 py-0.5 text-slate-600"
                      >
                        {item}
                      </span>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Canteen Stalls & Queue Wait Times */}
        <section className="rounded-3xl bg-white/85 p-5 shadow-xl shadow-pink-500/10 ring-1 ring-pink-100/80 backdrop-blur-md dark:bg-slate-900/80 dark:shadow-purple-950/30 dark:ring-purple-500/20 sm:p-6">
          <div className="mb-4 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-pink-500 to-orange-500 text-white shadow-md shadow-pink-500/25">
                <Coffee className="h-5 w-5" />
              </span>
              <div>
                <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                  Smart Canteen Queues
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Estimated wait & prep times (demo mode)
                </p>
              </div>
            </div>
            <span className="rounded-full bg-amber-50 px-3 py-1 text-xs font-bold text-amber-700 dark:bg-amber-500/15 dark:text-amber-300">
              Fastest:{" "}
              {Math.min(...canteenStalls.map((s) => s.waitTimeMinutes))}m wait
            </span>
          </div>

          <div className="space-y-3">
            {canteenStalls.map((stall) => {
              const crowdBadge =
                stall.crowdLevel === "Low"
                  ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300"
                  : stall.crowdLevel === "Moderate"
                    ? "bg-amber-50 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300"
                    : "bg-rose-50 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300";

              return (
                <div
                  key={stall.id}
                  className="rounded-2xl bg-white/90 p-4 shadow-sm shadow-pink-500/5 ring-1 ring-slate-100 transition hover:shadow-md hover:shadow-pink-500/10 dark:bg-slate-800/80 dark:ring-slate-700/70"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <h4 className="font-bold text-slate-900 dark:text-white">{stall.name}</h4>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {stall.location} • {stall.priceRange}
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <span
                        className={`rounded-full px-2.5 py-1 text-xs font-bold ${crowdBadge}`}
                      >
                        {stall.crowdLevel}
                      </span>
                      <span className="inline-flex items-center gap-1 rounded-full bg-gradient-to-r from-orange-500 to-pink-500 px-2.5 py-1 text-xs font-bold text-white shadow-sm">
                        <Clock className="h-3 w-3" />
                        {stall.waitTimeMinutes}m wait
                      </span>
                    </div>
                  </div>

                  <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                    {stall.popularItems.map((item) => (
                      <span
                        key={item}
                        className="inline-flex items-center gap-1 rounded-full bg-orange-50/80 px-2.5 py-0.5 text-[11px] font-semibold text-orange-800"
                      >
                        <Flame className="h-3 w-3 text-orange-500" />
                        {item}
                      </span>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
}
