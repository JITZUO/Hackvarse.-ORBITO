import {
  createLocalId,
  INITIAL_CAMPUS_REQUESTS,
  type CampusRequest,
  type RequestStatus,
} from "@/data/campusMockData";

const REQUESTS_STORAGE_KEY = "campus_pulse_requests_v1";
const REQUESTS_SYNC_EVENT = "campus-pulse-requests-sync";

const SERVER_REQUESTS: CampusRequest[] = INITIAL_CAMPUS_REQUESTS;
let cachedRaw: string | null = null;
let cachedList: CampusRequest[] = SERVER_REQUESTS;

export function subscribeRequests(cb: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  window.addEventListener("storage", cb);
  window.addEventListener(REQUESTS_SYNC_EVENT, cb);
  return () => {
    window.removeEventListener("storage", cb);
    window.removeEventListener(REQUESTS_SYNC_EVENT, cb);
  };
}

export function getRequestsSnapshot(): CampusRequest[] {
  if (typeof window === "undefined") return SERVER_REQUESTS;
  try {
    const raw = window.localStorage.getItem(REQUESTS_STORAGE_KEY);
    if (!raw) {
      cachedRaw = null;
      cachedList = SERVER_REQUESTS;
      return cachedList;
    }
    if (raw === cachedRaw) return cachedList;
    const parsed = JSON.parse(raw) as CampusRequest[];
    if (Array.isArray(parsed) && parsed.length > 0) {
      cachedRaw = raw;
      cachedList = parsed;
      return cachedList;
    }
    return SERVER_REQUESTS;
  } catch {
    return SERVER_REQUESTS;
  }
}

export function getRequestsServerSnapshot(): CampusRequest[] {
  return SERVER_REQUESTS;
}

function writeRequests(next: CampusRequest[]) {
  if (typeof window === "undefined") return;
  try {
    const serialized = JSON.stringify(next);
    window.localStorage.setItem(REQUESTS_STORAGE_KEY, serialized);
    cachedRaw = serialized;
    cachedList = next;
    window.dispatchEvent(new Event(REQUESTS_SYNC_EVENT));
  } catch {
    // Ignore storage quota errors
  }
}

export function addSentRequest(input: {
  kind: CampusRequest["kind"];
  personName: string;
  summary: string;
  detail: string;
  itemId?: string;
  amountLabel?: string;
}) {
  const current = getRequestsSnapshot();
  const initials = input.personName
    .split(" ")
    .map((p) => p[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  const nextReq: CampusRequest = {
    id: createLocalId("req-sent"),
    direction: "sent",
    kind: input.kind,
    personName: input.personName,
    personInitials: initials || "CP",
    summary: input.summary,
    detail: input.detail,
    itemId: input.itemId,
    amountLabel: input.amountLabel,
    status: "Pending",
    unread: true,
    createdAt: "Just now",
  };

  writeRequests([nextReq, ...current]);
}

export function updateRequestStatus(
  id: string,
  status: RequestStatus,
  replyNote?: string
) {
  const current = getRequestsSnapshot();
  const next = current.map((req) =>
    req.id === id
      ? {
          ...req,
          status,
          unread: false,
          replyNote: replyNote ?? req.replyNote,
        }
      : req
  );
  writeRequests(next);
}

export function addQuickReplyToRequest(id: string, replyNote: string) {
  const current = getRequestsSnapshot();
  const next = current.map((req) =>
    req.id === id
      ? {
          ...req,
          unread: false,
          replyNote,
        }
      : req
  );
  writeRequests(next);
}
