"use client";

import React, { useMemo, useState, useSyncExternalStore } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  CheckCircle2,
  MapPin,
  Plus,
  Search,
  ShoppingBag,
  Sparkles,
  Tag,
  X,
} from "lucide-react";
import {
  createLocalId,
  INITIAL_MARKET_ITEMS,
  MARKET_CATEGORIES,
  type MarketCategory,
  type MarketplaceItem,
} from "@/data/campusMockData";
import { callGeminiAI } from "@/lib/campusAiClient";
import { getActiveIdentity, getProfileSnapshot } from "@/lib/profileStore";
import {
  addSentRequest,
  getRequestsSnapshot,
  subscribeRequests,
} from "@/lib/requestsStore";

const MARKET_STORAGE_KEY = "campus_pulse_market_v1";
const MARKET_SYNC_EVENT = "campus-pulse-market-sync";

const SERVER_ITEMS: MarketplaceItem[] = INITIAL_MARKET_ITEMS;
let cachedRaw: string | null = null;
let cachedItems: MarketplaceItem[] = SERVER_ITEMS;

function subscribeMarket(cb: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  window.addEventListener("storage", cb);
  window.addEventListener(MARKET_SYNC_EVENT, cb);
  return () => {
    window.removeEventListener("storage", cb);
    window.removeEventListener(MARKET_SYNC_EVENT, cb);
  };
}

function getMarketSnapshot(): MarketplaceItem[] {
  if (typeof window === "undefined") return SERVER_ITEMS;
  try {
    const raw = window.localStorage.getItem(MARKET_STORAGE_KEY);
    if (!raw) {
      cachedRaw = null;
      cachedItems = SERVER_ITEMS;
      return cachedItems;
    }
    if (raw === cachedRaw) return cachedItems;
    const parsed = JSON.parse(raw) as MarketplaceItem[];
    if (Array.isArray(parsed)) {
      cachedRaw = raw;
      cachedItems = [...parsed, ...INITIAL_MARKET_ITEMS];
      return cachedItems;
    }
    return SERVER_ITEMS;
  } catch {
    return SERVER_ITEMS;
  }
}

function writeAddedMarketItem(item: MarketplaceItem) {
  if (typeof window === "undefined") return;
  try {
    const currentAll = getMarketSnapshot();
    const addedOnly = [item, ...currentAll.filter((i) => i.isUserAdded)];
    const serialized = JSON.stringify(addedOnly);
    window.localStorage.setItem(MARKET_STORAGE_KEY, serialized);
    cachedRaw = serialized;
    cachedItems = [item, ...currentAll];
    window.dispatchEvent(new Event(MARKET_SYNC_EVENT));
  } catch {
    // Ignore quota errors
  }
}

interface CampusMarketplaceProps {
  onToast: (msg: string) => void;
  onAwardXp: (amount: number, reason: string) => void;
}

const CATEGORY_EMOJI: Record<MarketCategory, string> = {
  Electronics: "⚡",
  "Lab Gear": "🧪",
  Books: "📘",
  Accessories: "⌨️",
};

const CATEGORY_BG: Record<MarketCategory, string> = {
  Electronics: "bg-[#DDD6FE]",
  "Lab Gear": "bg-[#86EFAC]",
  Books: "bg-[#FEF08A]",
  Accessories: "bg-[#FED7AA]",
};

export default function CampusMarketplace({
  onToast,
  onAwardXp,
}: CampusMarketplaceProps) {
  const items = useSyncExternalStore(
    subscribeMarket,
    getMarketSnapshot,
    () => SERVER_ITEMS
  );
  const requests = useSyncExternalStore(
    subscribeRequests,
    getRequestsSnapshot,
    getRequestsSnapshot
  );

  const [selectedCategory, setSelectedCategory] = useState<
    MarketCategory | "All"
  >("All");
  const [searchQuery, setSearchQuery] = useState("");
  const [isSellModalOpen, setIsSellModalOpen] = useState(false);

  // Sell Item modal state
  const [itemTitle, setItemTitle] = useState("");
  const [itemCategory, setItemCategory] =
    useState<MarketCategory>("Electronics");
  const [itemCondition, setItemCondition] = useState<
    "Like New" | "Good" | "Gently Used"
  >("Like New");
  const [itemPrice, setItemPrice] = useState("");
  const [sellerName, setSellerName] = useState("");
  const [meetupSpot, setMeetupSpot] = useState("CSE Block Pod");
  const [itemDesc, setItemDesc] = useState("");
  const [isSuggesting, setIsSuggesting] = useState(false);
  const [aiTip, setAiTip] = useState<string | null>(null);

  const requestedItemIds = useMemo(() => {
    return new Set(
      requests
        .filter((r) => r.direction === "sent" && r.itemId)
        .map((r) => r.itemId as string)
    );
  }, [requests]);

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return items.filter((item) => {
      if (selectedCategory !== "All" && item.category !== selectedCategory) {
        return false;
      }
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        item.seller.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q)
      );
    });
  }, [items, selectedCategory, searchQuery]);

  async function handleGeminiFairPrice() {
    if (!itemTitle.trim()) {
      onToast("Enter an item name first (e.g., Casio Calculator).");
      return;
    }
    setIsSuggesting(true);
    const suggestion = await callGeminiAI("market-price", {
      title: itemTitle.trim(),
      category: itemCategory,
      condition: itemCondition,
    });
    setItemPrice(String(suggestion.fairPriceINR));
    setItemDesc(suggestion.suggestedDescription);
    setAiTip(suggestion.quickTip);
    setIsSuggesting(false);
    onToast(`✨ Gemini suggested ₹${suggestion.fairPriceINR}!`);
  }

  function handlePublishItem(e: React.FormEvent) {
    e.preventDefault();
    if (!itemTitle.trim() || !itemPrice.trim()) return;
    const numericPrice = Math.max(20, Number(itemPrice) || 350);

    const identity = getActiveIdentity(getProfileSnapshot());
    const newItem: MarketplaceItem = {
      id: createLocalId("mkt-user"),
      title: itemTitle.trim(),
      category: itemCategory,
      priceINR: numericPrice,
      originalPriceINR: Math.round(numericPrice * 2.1),
      condition: itemCondition,
      seller: sellerName.trim() || `${identity.name} (${identity.roleLabel})`,
      sellerBranch: identity.departmentOrBranch,
      description:
        itemDesc.trim() ||
        `${itemCondition} ${itemTitle.trim()} available for quick campus handoff.`,
      meetupSpot: meetupSpot.trim() || "CSE Block Pod",
      emoji: CATEGORY_EMOJI[itemCategory],
      accentBg: CATEGORY_BG[itemCategory],
      postedAt: "Just now",
      isUserAdded: true,
    };

    writeAddedMarketItem(newItem);
    onAwardXp(20, `Listed: ${newItem.title}`);
    onToast(`🛒 Listed "${newItem.title}" for ₹${newItem.priceINR}!`);

    setItemTitle("");
    setItemPrice("");
    setItemDesc("");
    setAiTip(null);
    setIsSellModalOpen(false);
    setSelectedCategory("All");
  }

  function handleRequestToBuy(item: MarketplaceItem) {
    if (requestedItemIds.has(item.id)) return;
    addSentRequest({
      kind: "Market",
      personName: item.seller,
      summary: `Buy request: ${item.title}`,
      detail: `Offered ₹${item.priceINR} • Meetup at ${item.meetupSpot}`,
      itemId: item.id,
      amountLabel: `₹${item.priceINR}`,
    });
    onAwardXp(10, `Requested ${item.title}`);
    onToast(`📩 Buy request sent to ${item.seller}! Check Requests.`);
  }

  return (
    <motion.section
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -18 }}
      className="space-y-4"
    >
      {/* Marketplace Top Control Bento */}
      <div className="rounded-[28px] bg-white p-5 text-slate-900 shadow-2xl shadow-purple-950/30">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <span className="rounded-full bg-[#FEF08A] px-3 py-1 text-[10px] font-extrabold uppercase tracking-wider text-slate-950">
              CAMPUS MARKETPLACE • ZERO COMMISSION
            </span>
            <h3 className="font-display mt-1.5 text-2xl font-bold uppercase text-slate-950 sm:text-3xl">
              BUY & SELL OLD ACCESSORIES
            </h3>
          </div>

          <button
            type="button"
            onClick={() => setIsSellModalOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#FF4D2D] px-5 py-2.5 text-xs font-extrabold uppercase tracking-wider text-white shadow-lg shadow-orange-500/30 transition hover:brightness-110 active:scale-95"
          >
            <Plus className="h-4 w-4" />+ Sell Item
          </button>
        </div>

        <div className="mt-4 flex flex-col gap-3 md:flex-row md:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search Casio calculator, Arduino, drafter, books..."
              className="w-full rounded-full bg-slate-100 py-2.5 pl-10 pr-4 text-xs font-semibold text-slate-800 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#8347E5]"
            />
          </div>

          <div className="flex flex-wrap gap-1.5">
            {(["All", ...MARKET_CATEGORIES] as const).map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`rounded-full px-3.5 py-2 text-xs font-extrabold transition active:scale-95 ${
                  selectedCategory === cat
                    ? "bg-[#8347E5] text-white shadow-sm"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Bento Marketplace Items Grid */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {filteredItems.map((item) => {
          const isRequested = requestedItemIds.has(item.id);
          return (
            <motion.article
              key={item.id}
              layout
              whileHover={{ y: -3 }}
              className="flex flex-col justify-between rounded-[24px] bg-white p-4 text-slate-900 shadow-xl shadow-purple-950/25"
            >
              <div>
                <div
                  className={`flex items-center justify-between rounded-2xl px-4 py-3 ${item.accentBg}`}
                >
                  <span className="text-2xl">{item.emoji}</span>
                  <div className="text-right">
                    <span className="font-display text-2xl font-bold text-slate-950">
                      ₹{item.priceINR}
                    </span>
                    <span className="ml-1.5 text-[11px] font-bold text-slate-600 line-through">
                      ₹{item.originalPriceINR}
                    </span>
                  </div>
                </div>

                <div className="mt-3 flex flex-wrap items-center justify-between gap-1.5">
                  <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[10px] font-extrabold text-slate-700">
                    {item.category}
                  </span>
                  <span className="rounded-full bg-[#86EFAC]/55 px-2.5 py-0.5 text-[10px] font-extrabold text-slate-950">
                    {item.condition}
                  </span>
                </div>

                <h4 className="mt-2 text-sm font-extrabold leading-snug text-slate-950">
                  {item.title}
                </h4>
                <p className="mt-1 text-xs leading-relaxed text-slate-600">
                  {item.description}
                </p>
              </div>

              <div className="mt-4 space-y-2.5 border-t border-slate-100 pt-3">
                <div className="flex items-center justify-between text-[11px] font-semibold text-slate-500">
                  <span>
                    {item.seller} • {item.sellerBranch}
                  </span>
                  <span className="inline-flex items-center gap-1 font-bold text-[#8347E5]">
                    <MapPin className="h-3 w-3" />
                    {item.meetupSpot}
                  </span>
                </div>

                <button
                  type="button"
                  disabled={isRequested}
                  onClick={() => handleRequestToBuy(item)}
                  className={`flex w-full items-center justify-center gap-1.5 rounded-full py-2.5 text-xs font-extrabold uppercase tracking-wider transition active:scale-95 ${
                    isRequested
                      ? "bg-[#86EFAC] text-slate-950"
                      : "bg-slate-950 text-white hover:bg-[#FF4D2D]"
                  }`}
                >
                  {isRequested ? (
                    <>
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Buy Request Sent
                    </>
                  ) : (
                    <>
                      <ShoppingBag className="h-3.5 w-3.5" />
                      Request to Buy
                    </>
                  )}
                </button>
              </div>
            </motion.article>
          );
        })}
      </div>

      {/* "+ Sell Item" Modal with Gemini Fair-Price & Description */}
      <AnimatePresence>
        {isSellModalOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm"
            onClick={() => setIsSellModalOpen(false)}
          >
            <motion.div
              initial={{ scale: 0.92, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.92, y: 20 }}
              className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-[28px] bg-white p-6 text-slate-900 shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FEF08A] px-3 py-1 text-xs font-extrabold text-slate-950">
                  <Tag className="h-3.5 w-3.5" />
                  Sell Campus Gear
                </span>
                <button
                  type="button"
                  onClick={() => setIsSellModalOpen(false)}
                  className="rounded-full bg-slate-100 p-1.5 text-slate-500 hover:bg-slate-200"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <h3 className="font-display mt-3 text-2xl font-bold uppercase">
                List Your Accessory
              </h3>

              <form onSubmit={handlePublishItem} className="mt-4 space-y-3">
                <input
                  type="text"
                  required
                  value={itemTitle}
                  onChange={(e) => setItemTitle(e.target.value)}
                  placeholder="Item Name (e.g., Casio fx-991EX Calculator)"
                  className="w-full rounded-2xl bg-slate-100 px-4 py-2.5 text-sm font-medium ring-1 ring-slate-200 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#8347E5]"
                />

                <div className="grid grid-cols-2 gap-2.5">
                  <select
                    value={itemCategory}
                    onChange={(e) =>
                      setItemCategory(e.target.value as MarketCategory)
                    }
                    className="rounded-2xl bg-slate-100 px-3.5 py-2.5 text-xs font-bold ring-1 ring-slate-200"
                  >
                    {MARKET_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                  <select
                    value={itemCondition}
                    onChange={(e) =>
                      setItemCondition(
                        e.target.value as "Like New" | "Good" | "Gently Used"
                      )
                    }
                    className="rounded-2xl bg-slate-100 px-3.5 py-2.5 text-xs font-bold ring-1 ring-slate-200"
                  >
                    <option value="Like New">Like New</option>
                    <option value="Good">Good</option>
                    <option value="Gently Used">Gently Used</option>
                  </select>
                </div>

                {/* Gemini AI Pricing Button */}
                <button
                  type="button"
                  disabled={isSuggesting}
                  onClick={() => void handleGeminiFairPrice()}
                  className="flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#8347E5] to-[#6D28D9] py-2.5 text-xs font-extrabold text-white shadow-md transition hover:brightness-110 active:scale-[0.99] disabled:opacity-60"
                >
                  <Sparkles className="h-4 w-4 text-[#86EFAC]" />
                  {isSuggesting
                    ? "Calculating Fair Price..."
                    : "✨ Gemini Fair-Price & Description"}
                </button>

                {aiTip && (
                  <p className="rounded-xl bg-[#86EFAC]/35 px-3 py-2 text-[11px] font-bold text-slate-900">
                    💡 {aiTip}
                  </p>
                )}

                <div className="grid grid-cols-2 gap-2.5">
                  <input
                    type="number"
                    required
                    min={10}
                    value={itemPrice}
                    onChange={(e) => setItemPrice(e.target.value)}
                    placeholder="Price in ₹ (e.g., 450)"
                    className="rounded-2xl bg-slate-100 px-3.5 py-2.5 text-xs font-bold ring-1 ring-slate-200 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#8347E5]"
                  />
                  <input
                    type="text"
                    value={meetupSpot}
                    onChange={(e) => setMeetupSpot(e.target.value)}
                    placeholder="Meetup Spot"
                    className="rounded-2xl bg-slate-100 px-3.5 py-2.5 text-xs font-medium ring-1 ring-slate-200"
                  />
                </div>

                <input
                  type="text"
                  value={sellerName}
                  onChange={(e) => setSellerName(e.target.value)}
                  placeholder="Your Name (optional)"
                  className="w-full rounded-2xl bg-slate-100 px-3.5 py-2.5 text-xs ring-1 ring-slate-200"
                />

                <textarea
                  rows={3}
                  value={itemDesc}
                  onChange={(e) => setItemDesc(e.target.value)}
                  placeholder="Condition details, accessories included, etc."
                  className="w-full rounded-2xl bg-slate-100 p-3 text-xs ring-1 ring-slate-200 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#8347E5]"
                />

                <button
                  type="submit"
                  className="w-full rounded-full bg-[#FF4D2D] py-3 text-xs font-extrabold uppercase tracking-wider text-white shadow-lg transition hover:brightness-110"
                >
                  Publish Listing (+20 XP)
                </button>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.section>
  );
}
