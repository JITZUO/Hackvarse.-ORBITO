"use client";

import React, { useState, useSyncExternalStore } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  BookOpen,
  Check,
  Clock,
  Edit3,
  Inbox,
  Mail,
  MapPin,
  Phone,
  Plus,
  Share2,
  ShoppingBag,
  Wrench,
  X,
} from "lucide-react";
import {
  BUILTIN_AVATAR_PRESETS,
  getProfileServerSnapshot,
  getProfileSnapshot,
  LIVE_STATUS_OPTIONS,
  saveProfileState,
  subscribeProfile,
  type CampusLiveStatus,
  type EnvelopeTheme,
  type FacultyProfileData,
  type ProfileRole,
  type StudentProfileData,
} from "@/lib/profileStore";

interface ProfileDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  notesCount: number;
  marketCount: number;
  requestsCount: number;
  issuesCount: number;
  onToast: (msg: string) => void;
}

const ENVELOPE_THEME_MAP: Record<
  EnvelopeTheme,
  {
    cardBg: string;
    textColor: string;
    subText: string;
    backLayer1: string;
    backLayer2: string;
    swatch: string;
    label: string;
  }
> = {
  purple: {
    cardBg: "bg-[#7C3AED]",
    textColor: "text-white",
    subText: "text-purple-100",
    backLayer1: "bg-[#FACC15]",
    backLayer2: "bg-[#F43F5E]",
    swatch: "bg-[#7C3AED]",
    label: "Purple",
  },
  pink: {
    cardBg: "bg-[#F43F5E]",
    textColor: "text-white",
    subText: "text-rose-100",
    backLayer1: "bg-[#FACC15]",
    backLayer2: "bg-[#7C3AED]",
    swatch: "bg-[#F43F5E]",
    label: "Coral-Pink",
  },
  yellow: {
    cardBg: "bg-[#FACC15]",
    textColor: "text-[#18181B]",
    subText: "text-slate-800",
    backLayer1: "bg-[#7C3AED]",
    backLayer2: "bg-[#F43F5E]",
    swatch: "bg-[#FACC15]",
    label: "Yellow",
  },
};

const STATUS_DOT_COLOR: Record<CampusLiveStatus, string> = {
  "In Library": "bg-emerald-400",
  "At Canteen": "bg-amber-400",
  "Coding in Lab": "bg-cyan-400",
  "Open to Study": "bg-lime-400",
};

export default function ProfileDrawer({
  isOpen,
  onClose,
  notesCount,
  marketCount,
  requestsCount,
  issuesCount,
  onToast,
}: ProfileDrawerProps) {
  const profile = useSyncExternalStore(
    subscribeProfile,
    getProfileSnapshot,
    getProfileServerSnapshot
  );

  const [isEditing, setIsEditing] = useState(false);
  const [studentDraft, setStudentDraft] = useState<StudentProfileData>(
    profile.student
  );
  const [facultyDraft, setFacultyDraft] = useState<FacultyProfileData>(
    profile.faculty
  );
  const [newTagInput, setNewTagInput] = useState("");

  const isStudent = profile.activeRole === "student";
  const currentData = isEditing
    ? isStudent
      ? studentDraft
      : facultyDraft
    : isStudent
      ? profile.student
      : profile.faculty;

  const theme = ENVELOPE_THEME_MAP[currentData.envelopeTheme];
  const tags = isEditing
    ? isStudent
      ? studentDraft.skills
      : facultyDraft.subjectsTaught
    : isStudent
      ? profile.student.skills
      : profile.faculty.subjectsTaught;

  function handleRoleSwitch(nextRole: ProfileRole) {
    if (profile.activeRole === nextRole) return;
    saveProfileState({ ...profile, activeRole: nextRole });
    setIsEditing(false);
    onToast(
      nextRole === "faculty"
        ? "👨‍🏫 Switched to Faculty Profile"
        : "🎓 Switched to Student Profile"
    );
  }

  function startCustomize() {
    setStudentDraft(profile.student);
    setFacultyDraft(profile.faculty);
    setNewTagInput("");
    setIsEditing(true);
  }

  function handleAddTag() {
    const clean = newTagInput.trim();
    if (!clean) return;
    if (isStudent) {
      if (!studentDraft.skills.includes(clean)) {
        setStudentDraft((p) => ({ ...p, skills: [...p.skills, clean] }));
      }
    } else {
      if (!facultyDraft.subjectsTaught.includes(clean)) {
        setFacultyDraft((p) => ({
          ...p,
          subjectsTaught: [...p.subjectsTaught, clean],
        }));
      }
    }
    setNewTagInput("");
  }

  function handleRemoveTag(tagToRemove: string) {
    if (isStudent) {
      setStudentDraft((p) => ({
        ...p,
        skills: p.skills.filter((t) => t !== tagToRemove),
      }));
    } else {
      setFacultyDraft((p) => ({
        ...p,
        subjectsTaught: p.subjectsTaught.filter((t) => t !== tagToRemove),
      }));
    }
  }

  function handleSaveProfile() {
    if (isStudent) {
      saveProfileState({
        ...profile,
        student: {
          ...studentDraft,
          skills:
            studentDraft.skills.length > 0 ? studentDraft.skills : ["ORBITO"],
        },
      });
    } else {
      saveProfileState({
        ...profile,
        faculty: {
          ...facultyDraft,
          subjectsTaught:
            facultyDraft.subjectsTaught.length > 0
              ? facultyDraft.subjectsTaught
              : ["Computer Science"],
        },
      });
    }
    setIsEditing(false);
    onToast("✅ Campus Card saved & synced!");
  }

  async function handleShareCard() {
    const shareTitle = isStudent
      ? `${profile.student.fullName} • ORBITO Campus Card`
      : `${profile.faculty.fullNameTitle} • ORBITO Faculty Card`;
    const shareText = isStudent
      ? `${profile.student.fullName} (${profile.student.branchSem}, ${profile.student.college}) — Skills: ${profile.student.skills.join(", ")}`
      : `${profile.faculty.fullNameTitle} (${profile.faculty.department}) — Cabin: ${profile.faculty.cabinLocation}`;
    const url = typeof window !== "undefined" ? window.location.href : "";

    try {
      if (typeof navigator !== "undefined" && navigator.share) {
        await navigator.share({ title: shareTitle, text: shareText, url });
        return;
      }
    } catch {
      // Fallback to clipboard
    }

    try {
      await navigator.clipboard.writeText(`${shareText} | ${url}`);
    } catch {
      // Ignore clipboard permission edge cases
    }
    onToast("✉️ Campus Card link copied to clipboard!");
  }

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          className="fixed inset-0 z-50 flex justify-end bg-slate-950/45"
          onClick={onClose}
        >
          <motion.aside
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            className="flex h-full w-full max-w-md transform-gpu will-change-transform flex-col bg-[#FAFAFC] text-[#18181B] shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            {/* 1. TOP BAR: Handwritten "My Profile" + Underline + Close + Role Switcher */}
            <div className="border-b border-slate-200/80 bg-[#FAFAFC] px-5 pb-3.5 pt-4">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="font-handwritten text-4xl font-bold leading-none text-[#18181B]">
                    My Profile
                  </h2>
                  <svg
                    viewBox="0 0 150 12"
                    fill="none"
                    className="mt-0.5 h-2.5 w-32"
                  >
                    <path
                      d="M2 8 C 40 2, 100 11, 147 4"
                      stroke="#7C3AED"
                      strokeWidth="3.2"
                      strokeLinecap="round"
                    />
                  </svg>
                </div>

                <button
                  type="button"
                  onClick={onClose}
                  className="flex h-9 w-9 items-center justify-center rounded-full bg-white text-slate-700 ring-1 ring-slate-200 transition hover:bg-slate-100"
                  aria-label="Close profile drawer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {/* Minimal Pill Switcher + Customize Toggle */}
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                <div className="inline-flex rounded-full bg-white p-1 ring-1 ring-slate-200">
                  <button
                    type="button"
                    onClick={() => handleRoleSwitch("student")}
                    className={`rounded-full px-3 py-1 text-xs font-extrabold transition ${
                      isStudent
                        ? "bg-[#7C3AED] text-white shadow-sm"
                        : "text-slate-600 hover:text-slate-950"
                    }`}
                  >
                    🎓 Student
                  </button>
                  <button
                    type="button"
                    onClick={() => handleRoleSwitch("faculty")}
                    className={`rounded-full px-3 py-1 text-xs font-extrabold transition ${
                      !isStudent
                        ? "bg-[#5B5BD6] text-white shadow-sm"
                        : "text-slate-600 hover:text-slate-950"
                    }`}
                  >
                    👨‍🏫 Faculty
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() =>
                    isEditing ? setIsEditing(false) : startCustomize()
                  }
                  className={`inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-extrabold transition ${
                    isEditing
                      ? "bg-[#F43F5E] text-white"
                      : "bg-white text-slate-700 ring-1 ring-slate-200 hover:bg-slate-100"
                  }`}
                >
                  <Edit3 className="h-3 w-3" />
                  {isEditing ? "Editing" : "✏️ Customize"}
                </button>
              </div>
            </div>

            {/* Scrollable Stationery Content */}
            <div className="flex-1 space-y-5 overflow-y-auto px-5 py-5">
              {/* 2. STACKED COLORFUL ENVELOPE-CARD HEADER (ID CARD) */}
              <div className="relative pt-4">
                {/* Back Peeking Envelope Layers */}
                <div
                  className={`absolute inset-x-5 top-0 h-8 rounded-t-2xl ${theme.backLayer1}`}
                />
                <div
                  className={`absolute inset-x-2.5 top-2 h-8 rounded-t-2xl ${theme.backLayer2}`}
                />

                {/* Main Front Envelope / Postcard ID */}
                <div
                  className={`relative rounded-3xl p-4 shadow-xl transition-colors duration-200 ${theme.cardBg} ${theme.textColor}`}
                >
                  <div className="flex items-start gap-3.5">
                    {/* Left: Bold-Outlined Illustrated Avatar + Live Status Dot */}
                    <div className="relative shrink-0">
                      <div
                        className={`flex h-16 w-16 items-center justify-center rounded-full border-4 border-white text-3xl shadow-md ${currentData.avatarBg}`}
                      >
                        {currentData.avatarEmoji}
                      </div>
                      <span
                        title={currentData.liveStatus}
                        className={`absolute bottom-0.5 right-0.5 h-4 w-4 rounded-full border-2 border-white ${STATUS_DOT_COLOR[currentData.liveStatus]}`}
                      />
                    </div>

                    {/* Middle: Name, Branch/Dept, College, ID */}
                    <div className="min-w-0 flex-1 pr-2">
                      <span className="inline-flex items-center gap-1 rounded-full bg-white/20 px-2 py-0.5 text-[10px] font-bold">
                        <span
                          className={`h-1.5 w-1.5 rounded-full ${STATUS_DOT_COLOR[currentData.liveStatus]}`}
                        />
                        {currentData.liveStatus}
                      </span>

                      <h3 className="mt-1 truncate text-lg font-extrabold leading-tight">
                        {isStudent
                          ? (isEditing
                              ? studentDraft.fullName
                              : profile.student.fullName)
                          : (isEditing
                              ? facultyDraft.fullNameTitle
                              : profile.faculty.fullNameTitle)}
                      </h3>
                      <p className={`text-xs font-semibold ${theme.subText}`}>
                        {isStudent
                          ? `${isEditing ? studentDraft.branchSem : profile.student.branchSem} • ${isEditing ? studentDraft.college : profile.student.college}`
                          : `${isEditing ? facultyDraft.department : profile.faculty.department}`}
                      </p>
                      <p
                        className={`mt-0.5 font-mono text-[11px] font-bold opacity-90`}
                      >
                        {isStudent
                          ? `ID: ${isEditing ? studentDraft.enrollmentNo : profile.student.enrollmentNo}`
                          : `${isEditing ? facultyDraft.employeeId : profile.faculty.employeeId} • ${isEditing ? facultyDraft.cabinLocation : profile.faculty.cabinLocation}`}
                      </p>
                    </div>
                  </div>

                  {/* Bottom-Right: Tilted White Perforated Postage-Stamp Sticker */}
                  <div className="mt-3 flex items-end justify-between">
                    <span className="font-handwritten text-lg font-bold opacity-90">
                      Campus Card ✦
                    </span>

                    <div className="flex rotate-3 items-center gap-2 rounded-lg border-2 border-dashed border-slate-300 bg-white px-2.5 py-1 text-[#18181B] shadow-md">
                      <div className="flex h-7 w-7 items-center justify-center rounded-full border-2 border-dotted border-[#7C3AED] text-[6px] font-extrabold uppercase leading-tight text-[#7C3AED] text-center">
                        ORBITO
                      </div>
                      <div className="leading-none">
                        <p className="text-[8px] font-extrabold uppercase tracking-wider text-[#7C3AED]">
                          ORBITO • VERIFIED
                        </p>
                        <p className="font-handwritten text-base font-bold text-[#18181B]">
                          {isStudent ? "STUDENT" : "FACULTY"}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* CUSTOMIZE CONTROLS (Shown inline when Customize Mode is active) */}
              {isEditing && (
                <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4">
                  <p className="font-handwritten text-2xl font-bold text-[#7C3AED]">
                    Customize Card &amp; Details
                  </p>

                  {/* Built-in Avatar Presets (6 Illustrated Circular Options) */}
                  <div>
                    <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
                      Illustrated Avatar
                    </span>
                    <div className="mt-1.5 flex flex-wrap gap-2">
                      {BUILTIN_AVATAR_PRESETS.map((av) => {
                        const selected = currentData.avatarEmoji === av.emoji;
                        return (
                          <button
                            key={av.id}
                            type="button"
                            onClick={() =>
                              isStudent
                                ? setStudentDraft((p) => ({
                                    ...p,
                                    avatarEmoji: av.emoji,
                                    avatarBg: av.bg,
                                  }))
                                : setFacultyDraft((p) => ({
                                    ...p,
                                    avatarEmoji: av.emoji,
                                    avatarBg: av.bg,
                                  }))
                            }
                            className={`flex h-10 w-10 items-center justify-center rounded-full border-2 text-lg transition ${av.bg} ${
                              selected
                                ? "scale-110 border-[#18181B] shadow-md"
                                : "border-white opacity-80 hover:opacity-100"
                            }`}
                            title={av.label}
                          >
                            {av.emoji}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Envelope Color + Live Status */}
                  <div className="grid grid-cols-2 gap-2.5">
                    <div>
                      <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
                        Envelope Theme
                      </span>
                      <div className="mt-1.5 flex gap-2">
                        {(["purple", "pink", "yellow"] as const).map((th) => (
                          <button
                            key={th}
                            type="button"
                            onClick={() =>
                              isStudent
                                ? setStudentDraft((p) => ({
                                    ...p,
                                    envelopeTheme: th,
                                  }))
                                : setFacultyDraft((p) => ({
                                    ...p,
                                    envelopeTheme: th,
                                  }))
                            }
                            className={`h-7 w-7 rounded-full border-2 ${ENVELOPE_THEME_MAP[th].swatch} ${
                              currentData.envelopeTheme === th
                                ? "border-[#18181B] scale-110"
                                : "border-white"
                            }`}
                            title={ENVELOPE_THEME_MAP[th].label}
                          />
                        ))}
                      </div>
                    </div>

                    <div>
                      <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
                        Live Status
                      </span>
                      <select
                        value={currentData.liveStatus}
                        onChange={(e) => {
                          const st = e.target.value as CampusLiveStatus;
                          if (isStudent) {
                            setStudentDraft((p) => ({ ...p, liveStatus: st }));
                          } else {
                            setFacultyDraft((p) => ({ ...p, liveStatus: st }));
                          }
                        }}
                        className="mt-1 w-full rounded-xl border border-slate-200 bg-[#FAFAFC] px-2.5 py-1.5 text-xs font-bold"
                      >
                        {LIVE_STATUS_OPTIONS.map((opt) => (
                          <option key={opt} value={opt}>
                            {opt}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {/* Editable Fields */}
                  {isStudent ? (
                    <div className="space-y-2 pt-1">
                      <input
                        type="text"
                        value={studentDraft.fullName}
                        onChange={(e) =>
                          setStudentDraft((p) => ({
                            ...p,
                            fullName: e.target.value,
                          }))
                        }
                        placeholder="Full Name"
                        className="w-full rounded-xl border border-slate-200 bg-[#FAFAFC] px-3 py-2 text-xs font-bold"
                      />
                      <div className="grid grid-cols-2 gap-2">
                        <input
                          type="text"
                          value={studentDraft.enrollmentNo}
                          onChange={(e) =>
                            setStudentDraft((p) => ({
                              ...p,
                              enrollmentNo: e.target.value,
                            }))
                          }
                          placeholder="Roll No."
                          className="rounded-xl border border-slate-200 bg-[#FAFAFC] px-3 py-2 text-xs font-semibold"
                        />
                        <input
                          type="text"
                          value={studentDraft.branchSem}
                          onChange={(e) =>
                            setStudentDraft((p) => ({
                              ...p,
                              branchSem: e.target.value,
                            }))
                          }
                          placeholder="Branch & Sem"
                          className="rounded-xl border border-slate-200 bg-[#FAFAFC] px-3 py-2 text-xs font-semibold"
                        />
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <input
                          type="email"
                          value={studentDraft.email}
                          onChange={(e) =>
                            setStudentDraft((p) => ({
                              ...p,
                              email: e.target.value,
                            }))
                          }
                          placeholder="Email"
                          className="rounded-xl border border-slate-200 bg-[#FAFAFC] px-3 py-2 text-xs font-semibold"
                        />
                        <input
                          type="text"
                          value={studentDraft.phone}
                          onChange={(e) =>
                            setStudentDraft((p) => ({
                              ...p,
                              phone: e.target.value,
                            }))
                          }
                          placeholder="Phone"
                          className="rounded-xl border border-slate-200 bg-[#FAFAFC] px-3 py-2 text-xs font-semibold"
                        />
                      </div>
                      <textarea
                        rows={2}
                        value={studentDraft.bio}
                        onChange={(e) =>
                          setStudentDraft((p) => ({ ...p, bio: e.target.value }))
                        }
                        placeholder="Short handwritten bio..."
                        className="w-full rounded-xl border border-slate-200 bg-[#FAFAFC] p-2.5 text-xs font-medium"
                      />
                    </div>
                  ) : (
                    <div className="space-y-2 pt-1">
                      <input
                        type="text"
                        value={facultyDraft.fullNameTitle}
                        onChange={(e) =>
                          setFacultyDraft((p) => ({
                            ...p,
                            fullNameTitle: e.target.value,
                          }))
                        }
                        placeholder="Full Name & Title"
                        className="w-full rounded-xl border border-slate-200 bg-[#FAFAFC] px-3 py-2 text-xs font-bold"
                      />
                      <div className="grid grid-cols-2 gap-2">
                        <input
                          type="text"
                          value={facultyDraft.employeeId}
                          onChange={(e) =>
                            setFacultyDraft((p) => ({
                              ...p,
                              employeeId: e.target.value,
                            }))
                          }
                          placeholder="Employee ID"
                          className="rounded-xl border border-slate-200 bg-[#FAFAFC] px-3 py-2 text-xs font-semibold"
                        />
                        <input
                          type="text"
                          value={facultyDraft.cabinLocation}
                          onChange={(e) =>
                            setFacultyDraft((p) => ({
                              ...p,
                              cabinLocation: e.target.value,
                            }))
                          }
                          placeholder="Cabin / Office"
                          className="rounded-xl border border-slate-200 bg-[#FAFAFC] px-3 py-2 text-xs font-semibold"
                        />
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <input
                          type="text"
                          value={facultyDraft.department}
                          onChange={(e) =>
                            setFacultyDraft((p) => ({
                              ...p,
                              department: e.target.value,
                            }))
                          }
                          placeholder="Department"
                          className="rounded-xl border border-slate-200 bg-[#FAFAFC] px-3 py-2 text-xs font-semibold"
                        />
                        <input
                          type="text"
                          value={facultyDraft.consultationHours}
                          onChange={(e) =>
                            setFacultyDraft((p) => ({
                              ...p,
                              consultationHours: e.target.value,
                            }))
                          }
                          placeholder="Consultation Hours"
                          className="rounded-xl border border-slate-200 bg-[#FAFAFC] px-3 py-2 text-xs font-semibold"
                        />
                      </div>
                      <textarea
                        rows={2}
                        value={facultyDraft.bio}
                        onChange={(e) =>
                          setFacultyDraft((p) => ({ ...p, bio: e.target.value }))
                        }
                        placeholder="Short handwritten bio..."
                        className="w-full rounded-xl border border-slate-200 bg-[#FAFAFC] p-2.5 text-xs font-medium"
                      />
                    </div>
                  )}
                </div>
              )}

              {/* 3. RULED NOTEBOOK STATIONERY SECTION (BIO & DETAILS) */}
              <div className="relative rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                {/* Decorative Purple Postage Stamp in Top-Right */}
                <div className="absolute right-3.5 top-3.5 flex h-10 w-10 rotate-6 items-center justify-center rounded-md border-2 border-dashed border-[#7C3AED] bg-[#EDE9FE] text-sm">
                  ✉️
                </div>

                <h4 className="font-handwritten text-2xl font-bold text-[#7C3AED]">
                  About Me
                </h4>

                <div
                  className="mt-1.5 min-h-[96px] rounded-xl px-1 py-1"
                  style={{
                    backgroundImage:
                      "repeating-linear-gradient(to bottom, transparent 0px, transparent 27px, #E2E8F0 28px)",
                    lineHeight: "28px",
                  }}
                >
                  <p className="font-handwritten pr-10 text-xl font-semibold text-[#18181B]">
                    {currentData.bio}
                  </p>
                </div>

                <div className="mt-3 space-y-1.5 border-t border-slate-100 pt-3 text-xs text-slate-600">
                  <p className="flex items-center gap-2">
                    <Mail className="h-3.5 w-3.5 text-[#5B5BD6]" />
                    {currentData.email}
                  </p>
                  {isStudent ? (
                    <>
                      <p className="flex items-center gap-2">
                        <Phone className="h-3.5 w-3.5 text-[#F43F5E]" />
                        {profile.student.phone}
                      </p>
                      <p className="flex items-center gap-2 font-bold text-emerald-700">
                        <Check className="h-3.5 w-3.5" />
                        Attendance: {profile.student.attendancePct}%
                      </p>
                    </>
                  ) : (
                    <>
                      <p className="flex items-center gap-2">
                        <MapPin className="h-3.5 w-3.5 text-[#F43F5E]" />
                        {profile.faculty.cabinLocation}
                      </p>
                      <p className="flex items-center gap-2 font-bold text-[#7C3AED]">
                        <Clock className="h-3.5 w-3.5" />
                        Free Consultation: {profile.faculty.consultationHours}
                      </p>
                    </>
                  )}
                </div>

                {/* Live Campus Activity Stats */}
                <div className="mt-3 grid grid-cols-3 gap-2 border-t border-slate-100 pt-3 text-center">
                  <div className="rounded-xl bg-[#FAFAFC] p-2 ring-1 ring-slate-200/80">
                    <BookOpen className="mx-auto h-3.5 w-3.5 text-[#7C3AED]" />
                    <p className="mt-0.5 text-sm font-extrabold text-[#18181B]">
                      {notesCount}
                    </p>
                    <p className="text-[9px] font-bold uppercase text-slate-500">
                      {isStudent ? "Notes Shared" : "Verified Notes"}
                    </p>
                  </div>
                  <div className="rounded-xl bg-[#FAFAFC] p-2 ring-1 ring-slate-200/80">
                    <ShoppingBag className="mx-auto h-3.5 w-3.5 text-[#F43F5E]" />
                    <p className="mt-0.5 text-sm font-extrabold text-[#18181B]">
                      {marketCount}
                    </p>
                    <p className="text-[9px] font-bold uppercase text-slate-500">
                      Items Listed
                    </p>
                  </div>
                  <div className="rounded-xl bg-[#FAFAFC] p-2 ring-1 ring-slate-200/80">
                    {isStudent ? (
                      <Inbox className="mx-auto h-3.5 w-3.5 text-[#5B5BD6]" />
                    ) : (
                      <Wrench className="mx-auto h-3.5 w-3.5 text-[#5B5BD6]" />
                    )}
                    <p className="mt-0.5 text-sm font-extrabold text-[#18181B]">
                      {isStudent ? requestsCount : issuesCount}
                    </p>
                    <p className="text-[9px] font-bold uppercase text-slate-500">
                      {isStudent ? "Mail Requests" : "Issues Fixed"}
                    </p>
                  </div>
                </div>
              </div>

              {/* 4. MIXED FILLED & OUTLINED SKILL / INTEREST PILLS */}
              <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                <h4 className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
                  {isStudent ? "Skills & Interests" : "Subjects Taught"}
                </h4>

                <div className="mt-2.5 flex flex-wrap gap-2">
                  {tags.map((tag, idx) => {
                    const isFilled = idx % 2 === 0;
                    return (
                      <span
                        key={tag}
                        className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold ${
                          isFilled
                            ? "bg-[#5B5BD6] text-white"
                            : "border border-slate-300 bg-white text-slate-700"
                        }`}
                      >
                        {tag}
                        {isEditing && (
                          <button
                            type="button"
                            onClick={() => handleRemoveTag(tag)}
                            className="rounded-full opacity-80 hover:opacity-100"
                            aria-label={`Remove ${tag}`}
                          >
                            <X className="h-3 w-3" />
                          </button>
                        )}
                      </span>
                    );
                  })}
                </div>

                {isEditing && (
                  <div className="mt-3 flex gap-2">
                    <input
                      type="text"
                      value={newTagInput}
                      onChange={(e) => setNewTagInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          handleAddTag();
                        }
                      }}
                      placeholder={
                        isStudent ? "Add skill (e.g., React)" : "Add subject..."
                      }
                      className="flex-1 rounded-full border border-slate-300 bg-[#FAFAFC] px-3.5 py-1.5 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-[#5B5BD6]"
                    />
                    <button
                      type="button"
                      onClick={handleAddTag}
                      className="inline-flex items-center gap-1 rounded-full bg-[#5B5BD6] px-3.5 py-1.5 text-xs font-extrabold text-white"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      Add
                    </button>
                  </div>
                )}
              </div>
            </div>

            {/* 5. PINNED BOTTOM ACTION PILLS */}
            <div className="flex items-center gap-3 border-t border-slate-200 bg-white px-5 py-3.5">
              <button
                type="button"
                onClick={() =>
                  isEditing ? setIsEditing(false) : startCustomize()
                }
                className="flex-1 rounded-full border-2 border-[#F43F5E] py-2.5 text-xs font-extrabold text-[#F43F5E] transition hover:bg-rose-50 active:scale-95"
              >
                {isEditing ? "Cancel" : "Customize"}
              </button>

              <button
                type="button"
                onClick={() =>
                  isEditing ? handleSaveProfile() : void handleShareCard()
                }
                className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-full bg-[#5B5BD6] py-2.5 text-xs font-extrabold text-white shadow-md transition hover:brightness-110 active:scale-95"
              >
                {isEditing ? (
                  <>
                    <Check className="h-3.5 w-3.5" />
                    Save Profile
                  </>
                ) : (
                  <>
                    <Share2 className="h-3.5 w-3.5" />
                    Share Card
                  </>
                )}
              </button>
            </div>
          </motion.aside>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
