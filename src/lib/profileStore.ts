export type ProfileRole = "student" | "faculty";
export type EnvelopeTheme = "purple" | "pink" | "yellow";
export type CampusLiveStatus =
  | "In Library"
  | "At Canteen"
  | "Coding in Lab"
  | "Open to Study";

export interface StudentProfileData {
  fullName: string;
  avatarEmoji: string;
  avatarBg: string;
  liveStatus: CampusLiveStatus;
  envelopeTheme: EnvelopeTheme;
  bio: string;
  enrollmentNo: string;
  college: string;
  branchSem: string;
  email: string;
  phone: string;
  skills: string[];
  attendancePct: number;
}

export interface FacultyProfileData {
  fullNameTitle: string;
  avatarEmoji: string;
  avatarBg: string;
  liveStatus: CampusLiveStatus;
  envelopeTheme: EnvelopeTheme;
  bio: string;
  employeeId: string;
  department: string;
  designation: string;
  cabinLocation: string;
  consultationHours: string;
  subjectsTaught: string[];
  email: string;
}

export interface OrbitoProfileState {
  activeRole: ProfileRole;
  student: StudentProfileData;
  faculty: FacultyProfileData;
}

export const BUILTIN_AVATAR_PRESETS = [
  { id: "av-1", emoji: "🦊", bg: "bg-[#FACC15]", label: "Fox" },
  { id: "av-2", emoji: "🧑‍💻", bg: "bg-[#86EFAC]", label: "Coder" },
  { id: "av-3", emoji: "🦉", bg: "bg-[#DDD6FE]", label: "Scholar" },
  { id: "av-4", emoji: "🚀", bg: "bg-[#FECDD3]", label: "Builder" },
  { id: "av-5", emoji: "🎨", bg: "bg-[#FEF08A]", label: "Designer" },
  { id: "av-6", emoji: "⚡", bg: "bg-[#C7D2FE]", label: "Spark" },
] as const;

export const LIVE_STATUS_OPTIONS: CampusLiveStatus[] = [
  "In Library",
  "At Canteen",
  "Coding in Lab",
  "Open to Study",
];

const PROFILE_STORAGE_KEY = "orbito_user_profile_v1";
const PROFILE_SYNC_EVENT = "orbito-profile-sync";

export const DEFAULT_PROFILE_STATE: OrbitoProfileState = {
  activeRole: "student",
  student: {
    fullName: "Aarav Sharma",
    avatarEmoji: "🦊",
    avatarBg: "bg-[#FACC15]",
    liveStatus: "In Library",
    envelopeTheme: "purple",
    bio: "Building AI campus tools, sketching UI wireframes, and always down for DSA whiteboard drills near the library!",
    enrollmentNo: "0187CS231042",
    college: "JNCT Bhopal",
    branchSem: "B.Tech CSE • 3rd Sem",
    email: "aarav.sharma@jnct.edu.in",
    phone: "+91 98260 44120",
    skills: ["Java", "DSA", "Unity 3D", "Figma", "Hackathons"],
    attendancePct: 88,
  },
  faculty: {
    fullNameTitle: "Prof. Vikram Joshi",
    avatarEmoji: "🦉",
    avatarBg: "bg-[#DDD6FE]",
    liveStatus: "Open to Study",
    envelopeTheme: "pink",
    bio: "Teaching Digital Systems & OS at JNCT Bhopal. Drop by Block A Room 104 for K-Map doubts or project mentoring!",
    employeeId: "JNCT-FAC-208",
    department: "Computer Science & Engineering",
    designation: "Associate Professor",
    cabinLocation: "Block A • Room 104",
    consultationHours: "2:00 PM – 4:00 PM",
    subjectsTaught: ["Digital Systems", "Operating Systems", "DBMS", "COA"],
    email: "v.joshi@jnct.edu.in",
  },
};

let cachedProfileRaw: string | null = null;
let cachedProfileState: OrbitoProfileState = DEFAULT_PROFILE_STATE;

export function subscribeProfile(cb: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  window.addEventListener("storage", cb);
  window.addEventListener(PROFILE_SYNC_EVENT, cb);
  return () => {
    window.removeEventListener("storage", cb);
    window.removeEventListener(PROFILE_SYNC_EVENT, cb);
  };
}

export function getProfileSnapshot(): OrbitoProfileState {
  if (typeof window === "undefined") return DEFAULT_PROFILE_STATE;
  try {
    const raw = window.localStorage.getItem(PROFILE_STORAGE_KEY);
    if (!raw) {
      cachedProfileRaw = null;
      cachedProfileState = DEFAULT_PROFILE_STATE;
      return cachedProfileState;
    }
    if (raw === cachedProfileRaw) return cachedProfileState;
    const parsed = JSON.parse(raw) as Partial<OrbitoProfileState>;
    cachedProfileRaw = raw;
    cachedProfileState = {
      activeRole: parsed.activeRole === "faculty" ? "faculty" : "student",
      student: { ...DEFAULT_PROFILE_STATE.student, ...(parsed.student ?? {}) },
      faculty: { ...DEFAULT_PROFILE_STATE.faculty, ...(parsed.faculty ?? {}) },
    };
    return cachedProfileState;
  } catch {
    return DEFAULT_PROFILE_STATE;
  }
}

export function getProfileServerSnapshot(): OrbitoProfileState {
  return DEFAULT_PROFILE_STATE;
}

export function saveProfileState(next: OrbitoProfileState) {
  if (typeof window === "undefined") return;
  try {
    const serialized = JSON.stringify(next);
    window.localStorage.setItem(PROFILE_STORAGE_KEY, serialized);
    cachedProfileRaw = serialized;
    cachedProfileState = next;
    window.dispatchEvent(new Event(PROFILE_SYNC_EVENT));
  } catch {
    // Ignore storage quota errors
  }
}

export function getActiveIdentity(state: OrbitoProfileState): {
  name: string;
  roleLabel: "Student" | "Faculty";
  departmentOrBranch: string;
  email: string;
  initials: string;
} {
  const isFaculty = state.activeRole === "faculty";
  const name = isFaculty
    ? state.faculty.fullNameTitle
    : state.student.fullName;
  const initials = name
    .replace(/^(Prof\.|Dr\.|Mr\.|Ms\.)\s*/i, "")
    .split(" ")
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return {
    name,
    roleLabel: isFaculty ? "Faculty" : "Student",
    departmentOrBranch: isFaculty
      ? state.faculty.department
      : state.student.branchSem,
    email: isFaculty ? state.faculty.email : state.student.email,
    initials: initials || "OR",
  };
}
