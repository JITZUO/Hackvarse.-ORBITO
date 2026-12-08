"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { AnimatePresence, motion } from "framer-motion";
import {
  LocateFixed,
  Navigation,
  Sparkles,
  Timer,
  X,
} from "lucide-react";
import {
  CAMPUS_MAP_PINS,
  JNCT_BHOPAL_CENTER,
  type CampusMapPin,
  type CanteenStall,
  type LibraryZone,
} from "@/data/campusMockData";

interface CampusMapProps {
  libraryZones: LibraryZone[];
  canteenStalls: CanteenStall[];
  onAskBestRoute: (pin: CampusMapPin, liveMetricLabel: string) => void;
  onLocateToast: (msg: string) => void;
}

const CampusMap = React.memo(function CampusMap({
  libraryZones,
  canteenStalls,
  onAskBestRoute,
  onLocateToast,
}: CampusMapProps) {
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const userMarkerRef = useRef<L.Marker | null>(null);

  const [selectedPin, setSelectedPin] = useState<CampusMapPin>(
    CAMPUS_MAP_PINS[0]
  );
  const [userCoords, setUserCoords] = useState<[number, number] | null>(null);
  const [locating, setLocating] = useState(false);

  const liveStatsByPin = useMemo(() => {
    const out: Record<string, { badge: string; detail: string }> = {};
    for (const pin of CAMPUS_MAP_PINS) {
      if (pin.linkedZoneId) {
        const zone = libraryZones.find((z) => z.id === pin.linkedZoneId);
        if (zone) {
          out[pin.id] = {
            badge: `${zone.availableSeats} FREE SEATS`,
            detail: `${zone.availableSeats}/${zone.totalSeats} open • ${zone.powerOutlets}`,
          };
          continue;
        }
      }
      if (pin.linkedStallId) {
        const stall = canteenStalls.find((s) => s.id === pin.linkedStallId);
        if (stall) {
          out[pin.id] = {
            badge: `${stall.waitTimeMinutes} MIN WAIT`,
            detail: `${stall.crowdLevel} crowd • ${stall.popularItems[0]}`,
          };
          continue;
        }
      }
      out[pin.id] = {
        badge: "OPEN NOW",
        detail: pin.description,
      };
    }
    return out;
  }, [libraryZones, canteenStalls]);

  // Initialize Leaflet map safely once on mount (cleaned up for Strict Mode)
  useEffect(() => {
    if (!mapContainerRef.current) return;

    const map = L.map(mapContainerRef.current, {
      center: JNCT_BHOPAL_CENTER,
      zoom: 16,
      zoomControl: true,
    });
    mapRef.current = map;

    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: "&copy; OpenStreetMap contributors",
      maxZoom: 19,
    }).addTo(map);

    return () => {
      map.remove();
      mapRef.current = null;
      userMarkerRef.current = null;
    };
  }, []);

  // Sync custom colorful animated markers whenever live telemetry changes
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    const markers: L.Marker[] = [];

    for (const pin of CAMPUS_MAP_PINS) {
      const live = liveStatsByPin[pin.id];
      const iconHtml = `
        <div style="display:flex;flex-direction:column;align-items:center;transform:translate(-50%,-100%);cursor:pointer;">
          <div style="background:${pin.badgeColor};color:#0f172a;font-weight:800;font-size:10px;padding:3px 8px;border-radius:999px;white-space:nowrap;box-shadow:0 6px 16px rgba(15,23,42,0.28);border:2px solid #ffffff;">
            ${pin.emoji} ${pin.name} • ${live.badge}
          </div>
          <div style="width:14px;height:14px;margin-top:3px;border-radius:999px;background:#FF4D2D;border:3px solid #ffffff;box-shadow:0 0 0 4px rgba(255,77,45,0.35);"></div>
        </div>
      `;

      const icon = L.divIcon({
        html: iconHtml,
        className: "",
        iconSize: [0, 0],
        iconAnchor: [0, 0],
      });

      const marker = L.marker(pin.coords, { icon }).addTo(map);
      marker.on("click", () => {
        setSelectedPin(pin);
        map.flyTo(pin.coords, 17, { duration: 0.55 });
      });
      markers.push(marker);
    }

    return () => {
      markers.forEach((m) => m.remove());
    };
  }, [liveStatsByPin]);

  // Render user's "YOU" pin when located
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !userCoords) return;

    if (userMarkerRef.current) {
      userMarkerRef.current.remove();
    }

    const userIcon = L.divIcon({
      html: `
        <div style="display:flex;flex-direction:column;align-items:center;transform:translate(-50%,-50%);">
          <div style="background:#0f172a;color:#86EFAC;font-weight:800;font-size:10px;padding:2px 7px;border-radius:999px;border:2px solid #86EFAC;margin-bottom:3px;white-space:nowrap;">
            📍 YOU
          </div>
          <div style="width:16px;height:16px;border-radius:999px;background:#8347E5;border:3px solid #ffffff;box-shadow:0 0 0 6px rgba(131,71,229,0.4);"></div>
        </div>
      `,
      className: "",
      iconSize: [0, 0],
      iconAnchor: [0, 0],
    });

    const m = L.marker(userCoords, { icon: userIcon }).addTo(map);
    userMarkerRef.current = m;
    map.flyTo(userCoords, 17, { duration: 0.7 });
  }, [userCoords]);

  function handleLocateMe() {
    setLocating(true);
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      setUserCoords(JNCT_BHOPAL_CENTER);
      setLocating(false);
      onLocateToast("Geolocation unavailable — centered at CSE Block, JNCT.");
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        // If user is far from Bhopal campus during remote demo, still show real GPS or allow quick campus snap
        const coords: [number, number] = [
          pos.coords.latitude,
          pos.coords.longitude,
        ];
        setUserCoords(coords);
        setLocating(false);
        onLocateToast("📍 Live GPS location pinned on map!");
      },
      () => {
        setUserCoords(JNCT_BHOPAL_CENTER);
        setLocating(false);
        onLocateToast("GPS denied — defaulted to CSE Block (JNCT Bhopal).");
      },
      { timeout: 5000 }
    );
  }

  function handleSelectPinButton(pin: CampusMapPin) {
    setSelectedPin(pin);
    mapRef.current?.flyTo(pin.coords, 17, { duration: 0.55 });
  }

  const activeStats = liveStatsByPin[selectedPin.id];

  return (
    <motion.section
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -18 }}
      className="rounded-[28px] bg-white p-4 text-slate-900 shadow-2xl shadow-purple-950/30 sm:p-5"
    >
      {/* Top Map Controls */}
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2.5">
        <div>
          <div className="flex items-center gap-2">
            <span className="rounded-full bg-[#86EFAC] px-3 py-1 text-[10px] font-extrabold uppercase tracking-wider text-slate-950">
              JNCT BHOPAL • OPENSTREETMAP
            </span>
            <span className="text-[11px] font-bold text-slate-500">
              Zero API Key • Live Pins
            </span>
          </div>
          <h3 className="font-display mt-1 text-2xl font-bold uppercase text-slate-950">
            LIVE CAMPUS MAP
          </h3>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              mapRef.current?.flyTo(JNCT_BHOPAL_CENTER, 16, { duration: 0.5 });
            }}
            className="rounded-full bg-slate-100 px-3.5 py-2 text-xs font-extrabold text-slate-700 transition hover:bg-slate-200"
          >
            Reset JNCT View
          </button>
          <button
            type="button"
            disabled={locating}
            onClick={handleLocateMe}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#8347E5] px-4 py-2 text-xs font-extrabold text-white shadow-md shadow-purple-500/25 transition hover:brightness-110 active:scale-95 disabled:opacity-60"
          >
            <LocateFixed className="h-3.5 w-3.5 text-[#86EFAC]" />
            {locating ? "Locating..." : "📍 Locate Me"}
          </button>
        </div>
      </div>

      {/* Quick Pin Jump Pills */}
      <div className="mb-3 flex flex-wrap gap-1.5">
        {CAMPUS_MAP_PINS.map((pin) => {
          const isSelected = selectedPin.id === pin.id;
          return (
            <button
              key={pin.id}
              type="button"
              onClick={() => handleSelectPinButton(pin)}
              className={`rounded-full px-3 py-1.5 text-xs font-extrabold transition active:scale-95 ${
                isSelected
                  ? "bg-slate-950 text-white shadow-sm"
                  : "bg-slate-100 text-slate-700 hover:bg-slate-200"
              }`}
            >
              {pin.emoji} {pin.name} • {liveStatsByPin[pin.id]?.badge}
            </button>
          );
        })}
      </div>

      {/* Interactive Map + Floating Pin Detail Card */}
      <div className="relative overflow-hidden rounded-2xl ring-1 ring-slate-200">
        <div
          ref={mapContainerRef}
          className="h-[320px] w-full sm:h-[380px]"
          style={{ zIndex: 1 }}
        />

        {/* Sleek Selected Pin Popup Card */}
        <AnimatePresence mode="wait">
          <motion.div
            key={selectedPin.id}
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 16 }}
            className="z-[500] m-3 rounded-2xl bg-white/95 p-4 shadow-xl ring-1 ring-slate-200 backdrop-blur-md sm:absolute sm:bottom-3 sm:right-3 sm:m-0 sm:w-80"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2">
                <span
                  className="flex h-9 w-9 items-center justify-center rounded-xl text-lg"
                  style={{ backgroundColor: selectedPin.badgeColor }}
                >
                  {selectedPin.emoji}
                </span>
                <div>
                  <h4 className="text-sm font-extrabold text-slate-950">
                    {selectedPin.name}
                  </h4>
                  <p className="text-[11px] font-bold text-[#8347E5]">
                    {activeStats?.badge}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() =>
                  setSelectedPin(
                    CAMPUS_MAP_PINS[
                      (CAMPUS_MAP_PINS.findIndex((p) => p.id === selectedPin.id) +
                        1) %
                        CAMPUS_MAP_PINS.length
                    ]
                  )
                }
                className="rounded-full bg-slate-100 p-1 text-slate-500 hover:bg-slate-200"
                title="Next pin"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>

            <p className="mt-2 text-xs leading-relaxed text-slate-600">
              {activeStats?.detail}
            </p>

            <div className="mt-3 flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1 rounded-full bg-[#FEF08A] px-2.5 py-1 text-[11px] font-extrabold text-slate-950">
                <Timer className="h-3 w-3" />
                {selectedPin.walkMinutesFromCse === 0
                  ? "At CSE Block"
                  : `${selectedPin.walkMinutesFromCse} min walk`}
              </span>

              <button
                type="button"
                onClick={() =>
                  onAskBestRoute(selectedPin, activeStats?.badge ?? "Open")
                }
                className="inline-flex items-center gap-1 rounded-full bg-[#FF4D2D] px-3 py-1.5 text-[11px] font-extrabold text-white shadow-sm transition hover:brightness-110 active:scale-95"
              >
                <Sparkles className="h-3 w-3" />
                <Navigation className="h-3 w-3" />
                Ask Gemini Route
              </button>
            </div>
          </motion.div>
        </AnimatePresence>
      </div>
    </motion.section>
  );
});

export default CampusMap;
