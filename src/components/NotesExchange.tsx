"use client";

import React, { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import {
  Award,
  BookOpen,
  CheckCircle2,
  FileText,
  Plus,
  Search,
  Sparkles,
  ThumbsUp,
  X,
} from "lucide-react";
import {
  createLocalId,
  INITIAL_NOTES,
  NOTE_SUBJECTS,
  type CampusNote,
  type NoteSubject,
  type NoteSummaryResult,
} from "@/data/campusMockData";

const NOTES_STORAGE_KEY = "smart_campus_notes_v1";
const NOTES_SYNC_EVENT = "smart-campus-notes-sync";

interface NotesStoreSnapshot {
  notes: CampusNote[];
  upvotedIds: string[];
}

const SERVER_NOTES_SNAPSHOT: NotesStoreSnapshot = {
  notes: INITIAL_NOTES,
  upvotedIds: [],
};

let cachedNotesRaw: string | null = null;
let cachedNotesSnapshot: NotesStoreSnapshot = SERVER_NOTES_SNAPSHOT;

function subscribeNotesStore(callback: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  window.addEventListener("storage", callback);
  window.addEventListener(NOTES_SYNC_EVENT, callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(NOTES_SYNC_EVENT, callback);
  };
}

function getNotesSnapshot(): NotesStoreSnapshot {
  if (typeof window === "undefined") return SERVER_NOTES_SNAPSHOT;
  try {
    const raw = window.localStorage.getItem(NOTES_STORAGE_KEY);
    if (!raw) {
      cachedNotesRaw = null;
      cachedNotesSnapshot = SERVER_NOTES_SNAPSHOT;
      return cachedNotesSnapshot;
    }
    if (raw === cachedNotesRaw) {
      return cachedNotesSnapshot;
    }
    const parsed = JSON.parse(raw) as {
      addedNotes?: CampusNote[];
      upvotedIds?: string[];
    };
    const addedNotes = Array.isArray(parsed.addedNotes) ? parsed.addedNotes : [];
    const upvotedIds = Array.isArray(parsed.upvotedIds) ? parsed.upvotedIds : [];
    cachedNotesRaw = raw;
    cachedNotesSnapshot = {
      notes: [...addedNotes, ...INITIAL_NOTES],
      upvotedIds,
    };
    return cachedNotesSnapshot;
  } catch {
    return SERVER_NOTES_SNAPSHOT;
  }
}

function getNotesServerSnapshot(): NotesStoreSnapshot {
  return SERVER_NOTES_SNAPSHOT;
}

function writeNotesStore(nextNotes: CampusNote[], nextUpvotes: string[]) {
  if (typeof window === "undefined") return;
  try {
    const addedNotes = nextNotes.filter((n) => n.isUserAdded);
    const serialized = JSON.stringify({ addedNotes, upvotedIds: nextUpvotes });
    window.localStorage.setItem(NOTES_STORAGE_KEY, serialized);
    cachedNotesRaw = serialized;
    cachedNotesSnapshot = { notes: nextNotes, upvotedIds: nextUpvotes };
    window.dispatchEvent(new Event(NOTES_SYNC_EVENT));
  } catch {
    // Storage quota or private browsing fallback
  }
}

const SUBJECT_STYLES: Record<
  NoteSubject,
  { pill: string; badge: string; accent: string }
> = {
  "Data Structures": {
    pill: "from-indigo-500 to-violet-500 text-white shadow-indigo-500/25",
    badge: "bg-indigo-50 text-indigo-700 ring-indigo-200/60",
    accent: "from-indigo-500 to-violet-500",
  },
  "Discrete Math": {
    pill: "from-violet-500 to-fuchsia-500 text-white shadow-violet-500/25",
    badge: "bg-violet-50 text-violet-700 ring-violet-200/60",
    accent: "from-violet-500 to-fuchsia-500",
  },
  "Digital Systems": {
    pill: "from-amber-500 to-orange-500 text-white shadow-amber-500/25",
    badge: "bg-amber-50 text-amber-800 ring-amber-200/60",
    accent: "from-amber-500 to-orange-500",
  },
  OOP: {
    pill: "from-emerald-500 to-teal-500 text-white shadow-emerald-500/25",
    badge: "bg-emerald-50 text-emerald-700 ring-emerald-200/60",
    accent: "from-emerald-500 to-teal-500",
  },
};

interface NotesExchangeProps {
  onNotesCountChange?: (count: number) => void;
  onAwardXp?: (amount: number, reason: string) => void;
}

export default function NotesExchange({
  onNotesCountChange,
  onAwardXp,
}: NotesExchangeProps) {
  const { notes, upvotedIds } = useSyncExternalStore(
    subscribeNotesStore,
    getNotesSnapshot,
    getNotesServerSnapshot
  );

  const [selectedSubject, setSelectedSubject] = useState<NoteSubject | "All">(
    "All"
  );
  const [searchQuery, setSearchQuery] = useState("");
  const [activeNote, setActiveNote] = useState<CampusNote | null>(null);

  // Drop a Note modal state
  const [isDropModalOpen, setIsDropModalOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [subject, setSubject] = useState<NoteSubject>("Data Structures");
  const [semester, setSemester] = useState("Sem 3 • B.Tech CSE");
  const [author, setAuthor] = useState("");
  const [content, setContent] = useState("");
  const [isGenerating, setIsGenerating] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    onNotesCountChange?.(notes.length);
  }, [notes.length, onNotesCountChange]);

  function handleToggleUpvote(noteId: string) {
    const alreadyUpvoted = upvotedIds.includes(noteId);
    const nextUpvotes = alreadyUpvoted
      ? upvotedIds.filter((id) => id !== noteId)
      : [...upvotedIds, noteId];

    const nextNotes = notes.map((n) =>
      n.id === noteId
        ? { ...n, upvotes: Math.max(0, n.upvotes + (alreadyUpvoted ? -1 : 1)) }
        : n
    );

    writeNotesStore(nextNotes, nextUpvotes);
  }

  async function handleDropNoteSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim() || !content.trim()) {
      setFormError("Please enter both a note title and your lecture notes.");
      return;
    }

    setFormError(null);
    setIsGenerating(true);

    let aiSummary: NoteSummaryResult = {
      tldrSummary: [
        `Key takeaways for ${title.trim()} (${subject}).`,
        "Covers core definitions, patterns, and problem-solving steps.",
        "Great for quick pre-exam revision.",
      ],
      examImportance: "High-Yield Concept",
      fallbackUsed: true,
    };

    try {
      const res = await fetch("/api/campus-ai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "notes-summarize",
          title: title.trim(),
          subject,
          content: content.trim(),
        }),
      });
      const json = await res.json();
      if (json?.data?.tldrSummary) {
        aiSummary = json.data as NoteSummaryResult;
      }
    } catch {
      // Graceful fallback already prepared above
    } finally {
      setIsGenerating(false);
    }

    const newNote: CampusNote = {
      id: createLocalId("note-user"),
      title: title.trim(),
      subject,
      semester: semester.trim() || "Sem 3 • B.Tech CSE",
      author: author.trim() || "Campus Contributor",
      createdAt: "Just now",
      upvotes: 1,
      examImportance: aiSummary.examImportance,
      tldrSummary: aiSummary.tldrSummary.slice(0, 3),
      content: content.trim(),
      previewImage: "/notes/avl-trees.svg",
      isPaid: false,
      priceINR: 0,
      isUserAdded: true,
    };

    const nextNotes = [newNote, ...notes];
    writeNotesStore(nextNotes, upvotedIds);
    onAwardXp?.(25, `Shared note: ${newNote.title}`);

    setTitle("");
    setAuthor("");
    setContent("");
    setSelectedSubject("All");
    setIsDropModalOpen(false);
    setActiveNote(newNote);
  }

  const filteredNotes = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return notes.filter((note) => {
      const matchesSubject =
        selectedSubject === "All" || note.subject === selectedSubject;
      if (!matchesSubject) return false;
      if (!q) return true;
      return (
        note.title.toLowerCase().includes(q) ||
        note.subject.toLowerCase().includes(q) ||
        note.author.toLowerCase().includes(q) ||
        note.tldrSummary.some((bullet) => bullet.toLowerCase().includes(q)) ||
        note.content.toLowerCase().includes(q)
      );
    });
  }, [notes, selectedSubject, searchQuery]);

  return (
    <div className="space-y-6">
      {/* Header + Search + Subject Filter Bar */}
      <section className="relative overflow-hidden rounded-3xl bg-white/85 p-6 shadow-xl shadow-emerald-500/10 ring-1 ring-emerald-100 backdrop-blur-md dark:bg-slate-900/80 dark:shadow-purple-950/30 dark:ring-emerald-500/20 sm:p-8">
        <div className="pointer-events-none absolute -right-12 -top-12 h-44 w-44 rounded-full bg-gradient-to-br from-emerald-300/35 to-cyan-300/35 blur-2xl" />
        <div className="relative flex flex-col gap-5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <div className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-emerald-500/15 to-teal-500/15 px-3.5 py-1 text-xs font-semibold text-emerald-700">
                <BookOpen className="h-3.5 w-3.5 text-emerald-600" />
                B.Tech CSE Peer Notes • AI 3-Bullet TL;DR
              </div>
              <h2 className="mt-2 text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-3xl">
                Study smarter with{" "}
                <span className="bg-gradient-to-r from-emerald-600 via-teal-600 to-cyan-600 bg-clip-text text-transparent">
                  AI-distilled notes
                </span>
              </h2>
            </div>

            <button
              type="button"
              onClick={() => setIsDropModalOpen(true)}
              className="inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-emerald-500 via-teal-500 to-cyan-500 px-5 py-3 text-sm font-bold text-white shadow-lg shadow-emerald-500/30 transition hover:brightness-110 active:scale-95"
            >
              <Plus className="h-4 w-4" />
              Drop a Note
            </button>
          </div>

          <div className="flex flex-col gap-3 md:flex-row md:items-center">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-emerald-500" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search AVL trees, K-maps, SOLID, DP, authors..."
                className="w-full rounded-2xl bg-white/95 py-3 pl-11 pr-4 text-sm font-medium text-slate-800 shadow-sm shadow-emerald-500/10 ring-1 ring-emerald-200/80 transition placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-500"
              />
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setSelectedSubject("All")}
                className={`rounded-full px-3.5 py-2 text-xs font-bold transition active:scale-95 ${
                  selectedSubject === "All"
                    ? "bg-gradient-to-r from-emerald-500 to-teal-500 text-white shadow-md shadow-emerald-500/25"
                    : "bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-emerald-50"
                }`}
              >
                All ({notes.length})
              </button>
              {NOTE_SUBJECTS.map((subj) => {
                const isSelected = selectedSubject === subj;
                return (
                  <button
                    key={subj}
                    type="button"
                    onClick={() => setSelectedSubject(subj)}
                    className={`rounded-full px-3.5 py-2 text-xs font-bold transition active:scale-95 ${
                      isSelected
                        ? `bg-gradient-to-r shadow-md ${SUBJECT_STYLES[subj].pill}`
                        : "bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-50"
                    }`}
                  >
                    {subj}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* Notes Grid */}
      {filteredNotes.length === 0 ? (
        <div className="rounded-3xl bg-white/85 p-10 text-center shadow-lg shadow-emerald-500/10 backdrop-blur-md">
          <p className="text-base font-bold text-slate-800">
            No matching notes found
          </p>
          <p className="mt-1 text-sm text-slate-500">
            Try clearing the search filter or drop your own note for the class!
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
          {filteredNotes.map((note) => {
            const style = SUBJECT_STYLES[note.subject];
            const isUpvoted = upvotedIds.includes(note.id);
            return (
              <article
                key={note.id}
                className="group flex flex-col justify-between rounded-3xl bg-white/85 p-5 shadow-lg shadow-emerald-500/10 ring-1 ring-emerald-100/80 backdrop-blur-md transition hover:-translate-y-0.5 hover:shadow-xl hover:shadow-teal-500/15 dark:bg-slate-900/80 dark:ring-emerald-500/20"
              >
                <div>
                  <div
                    className={`mb-4 h-1.5 w-16 rounded-full bg-gradient-to-r ${style.accent}`}
                  />

                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span
                      className={`rounded-full px-3 py-1 text-[11px] font-bold ring-1 ${style.badge}`}
                    >
                      {note.subject}
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-full bg-gradient-to-r from-amber-50 to-orange-50 px-2.5 py-1 text-[11px] font-bold text-amber-800 ring-1 ring-amber-200/60">
                      <Award className="h-3 w-3 text-amber-600" />
                      {note.examImportance}
                    </span>
                  </div>

                  <h3 className="mt-3 text-lg font-extrabold leading-snug text-slate-900 dark:text-white">
                    {note.title}
                  </h3>
                  <p className="mt-1 text-xs font-medium text-slate-500 dark:text-slate-400">
                    {note.author} • {note.semester} • {note.createdAt}
                  </p>

                  <div className="mt-4 rounded-2xl bg-gradient-to-br from-emerald-50/75 to-teal-50/60 p-3.5 ring-1 ring-emerald-100 dark:from-emerald-950/50 dark:to-teal-950/40 dark:ring-emerald-500/20">
                    <p className="mb-2 flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-teal-700 dark:text-emerald-300">
                      <Sparkles className="h-3.5 w-3.5 text-emerald-600 dark:text-lime-400" />
                      AI 3-Bullet TL;DR
                    </p>
                    <ul className="space-y-1.5">
                      {note.tldrSummary.map((bullet, idx) => (
                        <li
                          key={idx}
                          className="flex items-start gap-2 text-xs leading-relaxed text-slate-700 dark:text-slate-200"
                        >
                          <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-500" />
                          <span>{bullet}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                <div className="mt-4 flex items-center justify-between pt-2">
                  <button
                    type="button"
                    onClick={() => handleToggleUpvote(note.id)}
                    className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold transition active:scale-95 ${
                      isUpvoted
                        ? "bg-gradient-to-r from-emerald-500 to-teal-500 text-white shadow-sm"
                        : "bg-slate-100 text-slate-600 hover:bg-emerald-50 hover:text-emerald-700"
                    }`}
                  >
                    <ThumbsUp className="h-3.5 w-3.5" />
                    {note.upvotes}
                  </button>

                  <button
                    type="button"
                    onClick={() => setActiveNote(note)}
                    className="inline-flex items-center gap-1.5 rounded-full bg-teal-50 px-3.5 py-1.5 text-xs font-bold text-teal-700 transition hover:bg-teal-100 active:scale-95"
                  >
                    <FileText className="h-3.5 w-3.5" />
                    Read Full Note
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Read Full Note Modal */}
      {activeNote && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-sm"
          onClick={() => setActiveNote(null)}
        >
          <div
            className="max-h-[85vh] w-full max-w-2xl overflow-y-auto rounded-3xl bg-white p-6 shadow-2xl shadow-teal-900/20 sm:p-8"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`rounded-full px-3 py-1 text-xs font-bold ring-1 ${SUBJECT_STYLES[activeNote.subject].badge}`}
                  >
                    {activeNote.subject}
                  </span>
                  <span className="rounded-full bg-amber-50 px-3 py-1 text-xs font-bold text-amber-800">
                    {activeNote.examImportance}
                  </span>
                </div>
                <h3 className="mt-3 text-xl font-extrabold text-slate-900 sm:text-2xl">
                  {activeNote.title}
                </h3>
                <p className="mt-1 text-xs font-medium text-slate-500">
                  Shared by {activeNote.author} • {activeNote.semester} •{" "}
                  {activeNote.createdAt}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveNote(null)}
                className="rounded-full bg-slate-100 p-2 text-slate-500 transition hover:bg-slate-200"
                aria-label="Close note"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-5 rounded-2xl bg-gradient-to-br from-emerald-50 to-teal-50 p-4 ring-1 ring-emerald-100">
              <p className="mb-2 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-teal-700">
                <Sparkles className="h-3.5 w-3.5 text-emerald-600" />
                3-Bullet TL;DR Summary
              </p>
              <ul className="space-y-1.5">
                {activeNote.tldrSummary.map((b, i) => (
                  <li
                    key={i}
                    className="flex items-start gap-2 text-sm text-slate-700"
                  >
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />
                    <span>{b}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="mt-5 space-y-2">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                Full Lecture Notes
              </h4>
              <p className="whitespace-pre-line rounded-2xl bg-slate-50 p-4 text-sm leading-relaxed text-slate-700">
                {activeNote.content}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Drop a Note Modal */}
      {isDropModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-sm"
          onClick={() => !isGenerating && setIsDropModalOpen(false)}
        >
          <div
            className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-3xl bg-white p-6 shadow-2xl shadow-emerald-900/20 sm:p-8"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700">
                  <Sparkles className="h-3.5 w-3.5" />
                  Auto-summarized by Gemini
                </span>
                <h3 className="mt-2 text-xl font-extrabold text-slate-900">
                  Drop a Note for Classmates
                </h3>
                <p className="text-xs text-slate-500">
                  Paste your class notes—Gemini generates the 3-bullet TL;DR and
                  exam-importance badge automatically.
                </p>
              </div>
              <button
                type="button"
                disabled={isGenerating}
                onClick={() => setIsDropModalOpen(false)}
                className="rounded-full bg-slate-100 p-2 text-slate-500 transition hover:bg-slate-200"
                aria-label="Close modal"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleDropNoteSubmit} className="mt-5 space-y-4">
              <div>
                <label className="mb-1.5 block text-xs font-bold text-slate-700">
                  Note Title
                </label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Dijkstra vs Bellman-Ford Shortest Paths"
                  className="w-full rounded-2xl bg-slate-50 px-4 py-2.5 text-sm text-slate-800 ring-1 ring-slate-200 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-bold text-slate-700">
                    Subject
                  </label>
                  <select
                    value={subject}
                    onChange={(e) => setSubject(e.target.value as NoteSubject)}
                    className="w-full rounded-2xl bg-slate-50 px-4 py-2.5 text-sm font-medium text-slate-800 ring-1 ring-slate-200 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  >
                    {NOTE_SUBJECTS.map((subj) => (
                      <option key={subj} value={subj}>
                        {subj}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-bold text-slate-700">
                    Your Name
                  </label>
                  <input
                    type="text"
                    value={author}
                    onChange={(e) => setAuthor(e.target.value)}
                    placeholder="e.g. Riya (CSE)"
                    className="w-full rounded-2xl bg-slate-50 px-4 py-2.5 text-sm text-slate-800 ring-1 ring-slate-200 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-bold text-slate-700">
                  Semester / Section
                </label>
                <input
                  type="text"
                  value={semester}
                  onChange={(e) => setSemester(e.target.value)}
                  className="w-full rounded-2xl bg-slate-50 px-4 py-2.5 text-sm text-slate-800 ring-1 ring-slate-200 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-bold text-slate-700">
                  Paste Lecture Notes / Formulas / Summary
                </label>
                <textarea
                  rows={5}
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  placeholder="Paste key theorems, code snippets, edge cases, or exam notes..."
                  className="w-full rounded-2xl bg-slate-50 px-4 py-3 text-sm text-slate-800 ring-1 ring-slate-200 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              {formError && (
                <p className="rounded-xl bg-rose-50 px-3.5 py-2 text-xs font-medium text-rose-700">
                  {formError}
                </p>
              )}

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  disabled={isGenerating}
                  onClick={() => setIsDropModalOpen(false)}
                  className="rounded-2xl bg-slate-100 px-4 py-2.5 text-xs font-bold text-slate-600 transition hover:bg-slate-200"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isGenerating}
                  className="inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-emerald-500 via-teal-500 to-cyan-500 px-5 py-2.5 text-sm font-bold text-white shadow-lg shadow-emerald-500/25 transition hover:brightness-110 disabled:opacity-60"
                >
                  <Sparkles className="h-4 w-4" />
                  {isGenerating
                    ? "Generating AI TL;DR..."
                    : "Publish & Auto-Summarize"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
