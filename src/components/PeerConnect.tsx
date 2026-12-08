"use client";

import React, { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import {
  Heart,
  MessageCircle,
  Send,
  Sparkles,
  Users,
  Wand2,
} from "lucide-react";
import {
  createLocalId,
  INITIAL_PEER_POSTS,
  PEER_CATEGORIES,
  type PeerCategory,
  type PeerMatchResult,
  type PeerPost,
} from "@/data/campusMockData";

const PEER_STORAGE_KEY = "smart_campus_peer_posts_v1";
const PEER_SYNC_EVENT = "smart-campus-peer-sync";

interface PeerStoreSnapshot {
  posts: PeerPost[];
  likedIds: string[];
}

const SERVER_PEER_SNAPSHOT: PeerStoreSnapshot = {
  posts: INITIAL_PEER_POSTS,
  likedIds: [],
};

let cachedPeerRaw: string | null = null;
let cachedPeerSnapshot: PeerStoreSnapshot = SERVER_PEER_SNAPSHOT;

function subscribePeerStore(callback: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  window.addEventListener("storage", callback);
  window.addEventListener(PEER_SYNC_EVENT, callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(PEER_SYNC_EVENT, callback);
  };
}

function getPeerSnapshot(): PeerStoreSnapshot {
  if (typeof window === "undefined") return SERVER_PEER_SNAPSHOT;
  try {
    const raw = window.localStorage.getItem(PEER_STORAGE_KEY);
    if (!raw) {
      cachedPeerRaw = null;
      cachedPeerSnapshot = SERVER_PEER_SNAPSHOT;
      return cachedPeerSnapshot;
    }
    if (raw === cachedPeerRaw) {
      return cachedPeerSnapshot;
    }
    const parsed = JSON.parse(raw) as {
      posts?: PeerPost[];
      likedIds?: string[];
    };
    const posts =
      Array.isArray(parsed.posts) && parsed.posts.length > 0
        ? parsed.posts
        : INITIAL_PEER_POSTS;
    const likedIds = Array.isArray(parsed.likedIds) ? parsed.likedIds : [];
    cachedPeerRaw = raw;
    cachedPeerSnapshot = { posts, likedIds };
    return cachedPeerSnapshot;
  } catch {
    return SERVER_PEER_SNAPSHOT;
  }
}

function getPeerServerSnapshot(): PeerStoreSnapshot {
  return SERVER_PEER_SNAPSHOT;
}

function writePeerStore(nextPosts: PeerPost[], nextLiked: string[]) {
  if (typeof window === "undefined") return;
  try {
    const serialized = JSON.stringify({
      posts: nextPosts,
      likedIds: nextLiked,
    });
    window.localStorage.setItem(PEER_STORAGE_KEY, serialized);
    cachedPeerRaw = serialized;
    cachedPeerSnapshot = { posts: nextPosts, likedIds: nextLiked };
    window.dispatchEvent(new Event(PEER_SYNC_EVENT));
  } catch {
    // Ignore quota errors
  }
}

const CATEGORY_STYLES: Record<
  PeerCategory,
  { pill: string; badge: string }
> = {
  "Study Group": {
    pill: "from-indigo-500 to-violet-500 text-white shadow-indigo-500/25",
    badge: "bg-indigo-50 text-indigo-700 ring-indigo-200/70",
  },
  "Hackathon Partner": {
    pill: "from-pink-500 to-orange-500 text-white shadow-pink-500/25",
    badge: "bg-pink-50 text-pink-700 ring-pink-200/70",
  },
  "Lost & Found": {
    pill: "from-amber-500 to-rose-500 text-white shadow-amber-500/25",
    badge: "bg-amber-50 text-amber-800 ring-amber-200/70",
  },
  Carpool: {
    pill: "from-emerald-500 to-teal-500 text-white shadow-emerald-500/25",
    badge: "bg-emerald-50 text-emerald-700 ring-emerald-200/70",
  },
};

interface PeerConnectProps {
  onPostCountChange?: (count: number) => void;
  onAwardXp?: (amount: number, reason: string) => void;
}

export default function PeerConnect({
  onPostCountChange,
  onAwardXp,
}: PeerConnectProps) {
  const { posts, likedIds } = useSyncExternalStore(
    subscribePeerStore,
    getPeerSnapshot,
    getPeerServerSnapshot
  );

  const [activeCategory, setActiveCategory] = useState<PeerCategory | "All">(
    "All"
  );

  // Composer state
  const [author, setAuthor] = useState("");
  const [yearBranch, setYearBranch] = useState("2nd Yr • CSE");
  const [category, setCategory] = useState<PeerCategory>("Hackathon Partner");
  const [title, setTitle] = useState("");
  const [draftMessage, setDraftMessage] = useState("");
  const [customTags, setCustomTags] = useState<string[]>([]);
  const [isMatching, setIsMatching] = useState(false);
  const [matchResult, setMatchResult] = useState<PeerMatchResult | null>(null);
  const [composerError, setComposerError] = useState<string | null>(null);

  // Inline reply drafts keyed by postId
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});
  const [highlightedPostId, setHighlightedPostId] = useState<string | null>(
    null
  );

  useEffect(() => {
    onPostCountChange?.(posts.length);
  }, [posts.length, onPostCountChange]);

  async function handleSmartMatch() {
    if (!draftMessage.trim()) {
      setComposerError(
        "Type a quick rough message first so Gemini can polish & match peers!"
      );
      return;
    }

    setComposerError(null);
    setIsMatching(true);

    try {
      const res = await fetch("/api/campus-ai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "peer-match",
          category,
          draftMessage: draftMessage.trim(),
          existingPosts: posts,
        }),
      });
      const json = await res.json();
      if (json?.data) {
        const result = json.data as PeerMatchResult;
        setMatchResult(result);
        if (Array.isArray(result.suggestedTags)) {
          setCustomTags(result.suggestedTags);
        }
      } else {
        setComposerError(json?.error || "Could not run AI Smart Match.");
      }
    } catch {
      setComposerError("Network issue—please try AI Smart Match again.");
    } finally {
      setIsMatching(false);
    }
  }

  function handlePublishPost(e: React.FormEvent) {
    e.preventDefault();
    if (!draftMessage.trim()) {
      setComposerError("Write a short shoutout before posting.");
      return;
    }

    setComposerError(null);
    const derivedTitle =
      title.trim() ||
      (draftMessage.trim().length > 54
        ? `${draftMessage.trim().slice(0, 51)}...`
        : draftMessage.trim());

    const newPost: PeerPost = {
      id: createLocalId("peer-user"),
      author: author.trim() || "You (Campus Student)",
      yearBranch: yearBranch.trim() || "B.Tech CSE",
      avatarGradient: "from-pink-500 to-orange-500",
      category,
      title: derivedTitle,
      message: draftMessage.trim(),
      tags: customTags.length > 0 ? customTags : [category, "On Campus"],
      createdAt: "Just now",
      likes: 1,
      replies: [],
      isUserAdded: true,
    };

    writePeerStore([newPost, ...posts], likedIds);
    onAwardXp?.(15, `Posted to Peer Connect (${category})`);

    setTitle("");
    setDraftMessage("");
    setCustomTags([]);
    setMatchResult(null);
    setActiveCategory("All");
  }

  function handleToggleLike(postId: string) {
    const isLiked = likedIds.includes(postId);
    const nextLiked = isLiked
      ? likedIds.filter((id) => id !== postId)
      : [...likedIds, postId];

    const nextPosts = posts.map((p) =>
      p.id === postId
        ? { ...p, likes: Math.max(0, p.likes + (isLiked ? -1 : 1)) }
        : p
    );

    writePeerStore(nextPosts, nextLiked);
  }

  function handleAddReply(postId: string, presetMessage?: string) {
    const text = (presetMessage ?? replyDrafts[postId] ?? "").trim();
    if (!text) return;

    const newReply = {
      id: createLocalId("rep"),
      author: author.trim() || "You (Campus Peer)",
      message: text,
      createdAt: "Just now",
    };

    const nextPosts = posts.map((p) =>
      p.id === postId ? { ...p, replies: [...p.replies, newReply] } : p
    );

    writePeerStore(nextPosts, likedIds);
    onAwardXp?.(10, "Replied to peer thread");
    setReplyDrafts((prev) => ({ ...prev, [postId]: "" }));
    setHighlightedPostId(postId);
  }

  const filteredPosts = useMemo(() => {
    if (activeCategory === "All") return posts;
    return posts.filter((p) => p.category === activeCategory);
  }, [posts, activeCategory]);

  return (
    <div className="space-y-6">
      {/* Sunset Pink/Orange Header & Composer */}
      <section className="relative overflow-hidden rounded-3xl bg-white/85 p-6 shadow-xl shadow-pink-500/10 ring-1 ring-pink-100 backdrop-blur-md dark:bg-slate-900/80 dark:shadow-purple-950/30 dark:ring-pink-500/20 sm:p-8">
        <div className="pointer-events-none absolute -right-12 -top-12 h-44 w-44 rounded-full bg-gradient-to-br from-pink-300/35 to-orange-300/35 blur-2xl" />
        <div className="relative space-y-5">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-pink-500/15 to-orange-500/15 px-3.5 py-1 text-xs font-semibold text-rose-700">
              <Users className="h-3.5 w-3.5 text-pink-600" />
              Live Campus Shoutout Wall • AI Peer Matcher
            </div>
            <h2 className="mt-2 text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-3xl">
              Find study buddies, teammates &{" "}
              <span className="bg-gradient-to-r from-pink-500 via-rose-500 to-orange-500 bg-clip-text text-transparent">
                instant rides
              </span>
            </h2>
          </div>

          <form onSubmit={handlePublishPost} className="space-y-3">
            <div className="flex flex-wrap gap-2">
              {PEER_CATEGORIES.map((cat) => {
                const selected = category === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCategory(cat)}
                    className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition active:scale-95 ${
                      selected
                        ? `bg-gradient-to-r shadow-md ${CATEGORY_STYLES[cat].pill}`
                        : "bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-pink-50"
                    }`}
                  >
                    {cat}
                  </button>
                );
              })}
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <input
                type="text"
                value={author}
                onChange={(e) => setAuthor(e.target.value)}
                placeholder="Your name (optional)"
                className="rounded-2xl bg-white/95 px-4 py-2.5 text-sm text-slate-800 ring-1 ring-pink-200/80 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-pink-500"
              />
              <input
                type="text"
                value={yearBranch}
                onChange={(e) => setYearBranch(e.target.value)}
                placeholder="Year & Branch"
                className="rounded-2xl bg-white/95 px-4 py-2.5 text-sm text-slate-800 ring-1 ring-pink-200/80 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-pink-500"
              />
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Short headline (optional)"
                className="rounded-2xl bg-white/95 px-4 py-2.5 text-sm text-slate-800 ring-1 ring-pink-200/80 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-pink-500"
              />
            </div>

            <textarea
              rows={3}
              value={draftMessage}
              onChange={(e) => setDraftMessage(e.target.value)}
              placeholder="e.g. need a frontend + pitch partner for tonight's 3-hr hackathon near cs block, free coffee!"
              className="w-full rounded-2xl bg-white/95 px-4 py-3 text-sm text-slate-800 shadow-sm shadow-pink-500/5 ring-1 ring-pink-200/80 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-rose-500"
            />

            {composerError && (
              <p className="rounded-xl bg-rose-50 px-3.5 py-2 text-xs font-medium text-rose-700">
                {composerError}
              </p>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-1.5">
                {customTags.map((tag) => (
                  <span
                    key={tag}
                    className="rounded-full bg-orange-50 px-2.5 py-1 text-[11px] font-bold text-orange-700 ring-1 ring-orange-200/70"
                  >
                    #{tag}
                  </span>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  disabled={isMatching}
                  onClick={() => void handleSmartMatch()}
                  className="inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-amber-50 to-pink-50 px-4 py-2.5 text-xs font-extrabold text-rose-700 ring-1 ring-rose-200 transition hover:from-amber-100 hover:to-pink-100 active:scale-95 disabled:opacity-60"
                >
                  <Sparkles className="h-4 w-4 text-pink-500" />
                  {isMatching ? "Matching Peers..." : "✨ AI Smart Match"}
                </button>

                <button
                  type="submit"
                  className="inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-pink-500 via-rose-500 to-orange-500 px-5 py-2.5 text-sm font-bold text-white shadow-lg shadow-pink-500/30 transition hover:brightness-110 active:scale-95"
                >
                  <Send className="h-4 w-4" />
                  Post to Wall
                </button>
              </div>
            </div>
          </form>

          {/* AI Smart Match Results Box */}
          {matchResult && (
            <div className="rounded-2xl bg-gradient-to-br from-pink-50 via-rose-50 to-orange-50 p-4 ring-1 ring-pink-200/70">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-rose-700">
                  <Wand2 className="h-4 w-4 text-pink-600" />
                  AI Polished Draft & Smart Peer Matches
                </p>
                <button
                  type="button"
                  onClick={() => setDraftMessage(matchResult.polishedMessage)}
                  className="rounded-full bg-white px-3 py-1 text-xs font-bold text-rose-700 shadow-sm ring-1 ring-rose-200 transition hover:bg-rose-50 active:scale-95"
                >
                  Use Polished Copy
                </button>
              </div>

              <p className="mt-2 rounded-xl bg-white/90 p-3 text-sm font-medium text-slate-700">
                &ldquo;{matchResult.polishedMessage}&rdquo;
              </p>

              {matchResult.matches.length > 0 && (
                <div className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-2">
                  {matchResult.matches.map((m) => (
                    <div
                      key={m.postId}
                      className="flex flex-col justify-between rounded-2xl bg-white/95 p-3.5 shadow-sm ring-1 ring-pink-100"
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-extrabold text-slate-900">
                            {m.author}
                          </span>
                          <span className="rounded-full bg-pink-50 px-2 py-0.5 text-[10px] font-bold text-pink-700">
                            {m.category}
                          </span>
                        </div>
                        <p className="mt-1 text-xs font-bold text-rose-700">
                          {m.title}
                        </p>
                        <p className="mt-1 text-xs text-slate-600">{m.reason}</p>
                      </div>

                      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 pt-1">
                        <span className="text-[11px] italic text-slate-500">
                          &ldquo;{m.icebreaker}&rdquo;
                        </span>
                        <button
                          type="button"
                          onClick={() => handleAddReply(m.postId, m.icebreaker)}
                          className="rounded-full bg-gradient-to-r from-pink-500 to-orange-500 px-3 py-1 text-[11px] font-bold text-white shadow-sm transition hover:brightness-110 active:scale-95"
                        >
                          Send Icebreaker
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </section>

      {/* Category Filter Pills */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setActiveCategory("All")}
          className={`rounded-full px-4 py-2 text-xs font-bold transition active:scale-95 ${
            activeCategory === "All"
              ? "bg-gradient-to-r from-pink-500 to-orange-500 text-white shadow-md shadow-pink-500/25"
              : "bg-white/85 text-slate-600 ring-1 ring-slate-200 hover:bg-pink-50"
          }`}
        >
          All Threads ({posts.length})
        </button>
        {PEER_CATEGORIES.map((cat) => {
          const isSelected = activeCategory === cat;
          return (
            <button
              key={cat}
              type="button"
              onClick={() => setActiveCategory(cat)}
              className={`rounded-full px-4 py-2 text-xs font-bold transition active:scale-95 ${
                isSelected
                  ? `bg-gradient-to-r shadow-md ${CATEGORY_STYLES[cat].pill}`
                  : "bg-white/85 text-slate-600 ring-1 ring-slate-200 hover:bg-white"
              }`}
            >
              {cat}
            </button>
          );
        })}
      </div>

      {/* Live Thread Feed */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        {filteredPosts.map((post) => {
          const isLiked = likedIds.includes(post.id);
          const isHighlighted = highlightedPostId === post.id;
          return (
            <article
              key={post.id}
              className={`flex flex-col justify-between rounded-3xl bg-white/85 p-5 shadow-lg backdrop-blur-md transition dark:bg-slate-900/80 ${
                isHighlighted
                  ? "shadow-pink-500/20 ring-2 ring-pink-400"
                  : "shadow-pink-500/10 ring-1 ring-pink-100/80 hover:shadow-xl hover:shadow-orange-500/10 dark:ring-pink-500/20"
              }`}
            >
              <div>
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="flex items-center gap-3">
                    <div
                      className={`flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br text-sm font-extrabold text-white shadow-sm ${post.avatarGradient}`}
                    >
                      {post.author.slice(0, 2).toUpperCase()}
                    </div>
                    <div>
                      <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                        {post.author}
                      </h4>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {post.yearBranch} • {post.createdAt}
                      </p>
                    </div>
                  </div>
                  <span
                    className={`rounded-full px-3 py-1 text-[11px] font-bold ring-1 ${CATEGORY_STYLES[post.category].badge}`}
                  >
                    {post.category}
                  </span>
                </div>

                <h3 className="mt-3 text-base font-extrabold text-slate-900 dark:text-white">
                  {post.title}
                </h3>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                  {post.message}
                </p>

                <div className="mt-3 flex flex-wrap gap-1.5">
                  {post.tags.map((tag) => (
                    <span
                      key={tag}
                      className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-600"
                    >
                      #{tag}
                    </span>
                  ))}
                </div>
              </div>

              <div className="mt-4 space-y-3 border-t border-pink-100/70 pt-3">
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => handleToggleLike(post.id)}
                    className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold transition active:scale-95 ${
                      isLiked
                        ? "bg-gradient-to-r from-pink-500 to-rose-500 text-white shadow-sm"
                        : "bg-pink-50 text-rose-700 hover:bg-pink-100"
                    }`}
                  >
                    <Heart className="h-3.5 w-3.5" />
                    {post.likes}
                  </button>
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500">
                    <MessageCircle className="h-3.5 w-3.5 text-orange-500" />
                    {post.replies.length}{" "}
                    {post.replies.length === 1 ? "reply" : "replies"}
                  </span>
                </div>

                {post.replies.length > 0 && (
                  <div className="space-y-2 rounded-2xl bg-gradient-to-r from-pink-50/60 to-orange-50/60 p-3">
                    {post.replies.map((reply) => (
                      <div key={reply.id} className="text-xs leading-snug">
                        <span className="font-bold text-slate-900">
                          {reply.author}:{" "}
                        </span>
                        <span className="text-slate-700">{reply.message}</span>
                        <span className="ml-2 text-[10px] text-slate-400">
                          {reply.createdAt}
                        </span>
                      </div>
                    ))}
                  </div>
                )}

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    handleAddReply(post.id);
                  }}
                  className="flex gap-2"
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
                    placeholder="Reply to thread..."
                    className="flex-1 rounded-full bg-slate-50 px-3.5 py-2 text-xs text-slate-800 ring-1 ring-slate-200 focus:bg-white focus:outline-none focus:ring-2 focus:ring-pink-400"
                  />
                  <button
                    type="submit"
                    className="rounded-full bg-gradient-to-r from-pink-500 to-orange-500 px-3.5 py-2 text-xs font-bold text-white shadow-sm transition hover:brightness-110 active:scale-95"
                  >
                    Reply
                  </button>
                </form>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
