import { GoogleGenAI, Type, type Schema } from "@google/genai";
import {
  EMPTY_ROOMS,
  INITIAL_MARKET_ITEMS,
  INITIAL_NOTES,
  type CampusTicket,
  type CanteenStall,
  type EmptyRoom,
  type LibraryZone,
  type MarketPriceSuggestion,
  type NoteSummaryResult,
  type PeerMatchItem,
  type PeerMatchResult,
  type PeerPost,
  type RadarRecommendation,
  type RoomMatchResult,
  type SkillProfile,
  type SkillSwapMatchResult,
  type SkillSwapRecommendation,
  type TicketCategory,
  type TicketPriority,
} from "@/data/campusMockData";

const DEFAULT_GEMINI_MODEL = "gemini-4-hydrogen";

/**
 * Checks whether a real Gemini API key is configured on the server.
 */
export function isGeminiConfigured(): boolean {
  const key = process.env.GEMINI_API_KEY?.trim() ?? "";
  if (!key) return false;
  const lower = key.toLowerCase();
  if (
    lower.includes("your_") ||
    lower.includes("placeholder") ||
    lower.includes("replace")
  ) {
    return false;
  }
  return key.length > 15;
}

/**
 * Returns the configured Gemini model from .env.local, defaulting to gemini-4-hydrogen.
 */
export function getConfiguredModel(): string {
  return process.env.GEMINI_MODEL?.trim() || DEFAULT_GEMINI_MODEL;
}

/**
 * Safely parses JSON returned by Gemini, stripping code fences if present.
 */
function safeParseJson<T>(rawText: string | undefined): T | null {
  if (!rawText) return null;
  const cleaned = rawText
    .trim()
    .replace(/^```json\s*/i, "")
    .replace(/^```\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();
  try {
    return JSON.parse(cleaned) as T;
  } catch {
    return null;
  }
}

type MultimodalContent =
  | string
  | Array<{ text: string } | { inlineData: { data: string; mimeType: string } }>;

/**
 * Runs a structured JSON generation request via the official @google/genai SDK.
 * Supports both text-only and multimodal image+text inputs.
 * Never throws; returns null on missing key, API error, or parse failure.
 */
async function generateStructuredJson<T>(
  systemInstruction: string,
  contents: MultimodalContent,
  responseSchema: Schema
): Promise<T | null> {
  if (!isGeminiConfigured()) {
    return null;
  }

  try {
    const apiKey = process.env.GEMINI_API_KEY!.trim();
    const ai = new GoogleGenAI({ apiKey });

    const response = await ai.models.generateContent({
      model: getConfiguredModel(),
      contents,
      config: {
        systemInstruction,
        responseMimeType: "application/json",
        responseSchema,
        temperature: 0.35,
      },
    });

    return safeParseJson<T>(response.text);
  } catch (error) {
    console.error("[Orbito Gemini Error]", error);
    return null;
  }
}

/**
 * Deterministic, telemetry-aware fallback for Campus Radar queries.
 */
function buildRadarFallback(
  query: string,
  libraryZones: LibraryZone[],
  canteenStalls: CanteenStall[]
): RadarRecommendation {
  const q = query.toLowerCase();
  const isRoomQuery = /\b(room|khali|classroom|projector|baje|hall|seminar|lecture)\b/i.test(
    q
  );
  if (isRoomQuery) {
    const roomMatch = buildEmptyRoomFallback(query, EMPTY_ROOMS);
    return {
      bestAction: `${roomMatch.roomName} (${roomMatch.floor}) is ${roomMatch.availableWindow}. ${roomMatch.reason}`,
      recommendedSpot: `${roomMatch.roomName} • ${roomMatch.floor}`,
      estimatedTimeSaved: "~10 mins saved",
      crowdLevel: "Empty Room",
      proTip: `Amenities: ${roomMatch.amenities.join(", ")}.`,
      fallbackUsed: true,
    };
  }

  const isMarketQuery = /\b(buy|sell|price|casio|calculator|arduino|drafter|coat|keyboard|market)\b/i.test(
    q
  );
  if (isMarketQuery) {
    const matchedItem =
      INITIAL_MARKET_ITEMS.find((item) =>
        q
          .split(/\s+/)
          .some((w) => w.length > 3 && item.title.toLowerCase().includes(w))
      ) ?? INITIAL_MARKET_ITEMS[0];
    return {
      bestAction: `${matchedItem.seller} is selling ${matchedItem.title} (${matchedItem.condition}) for ₹${matchedItem.priceINR}.`,
      recommendedSpot: `${matchedItem.meetupSpot} • ₹${matchedItem.priceINR}`,
      estimatedTimeSaved: `Save ₹${matchedItem.originalPriceINR - matchedItem.priceINR}`,
      crowdLevel: "Available",
      proTip: "Open the 🛒 MARKET node on the Arc Dial to send a buy request!",
      fallbackUsed: true,
    };
  }

  const isSeatQuery = /\b(seat|library|study|quiet|silent|charger|charging|plug|outlet|whiteboard|pod|desk)\b/i.test(
    q
  );
  const isFoodQuery =
    !isSeatQuery &&
    /\b(snack|food|eat|hungry|canteen|coffee|chai|dosa|lunch|breakfast|drink|maggi|fast|queue|wait)\b|under\s*\d+\s*min/i.test(
      q
    );

  if (isFoodQuery && canteenStalls.length > 0) {
    const openStalls = canteenStalls.filter((s) => s.isOpen);
    const sorted = [...(openStalls.length ? openStalls : canteenStalls)].sort(
      (a, b) =>
        a.waitTimeMinutes + a.avgPrepMinutes - (b.waitTimeMinutes + b.avgPrepMinutes)
    );
    const best = sorted[0];
    const slowest = sorted[sorted.length - 1];
    const savedMins = Math.max(
      4,
      slowest.waitTimeMinutes - best.waitTimeMinutes + 2
    );

    return {
      bestAction: `Skip the ${slowest.waitTimeMinutes}-min main dining rush and head straight to ${best.name} for ${best.popularItems[0]} or ${best.popularItems[1]}.`,
      recommendedSpot: `${best.name} (${best.location})`,
      estimatedTimeSaved: `~${savedMins} mins saved`,
      crowdLevel: `${best.crowdLevel} (${best.waitTimeMinutes} min wait)`,
      proTip: `Total wait + prep is roughly ${best.waitTimeMinutes + best.avgPrepMinutes} mins (${best.priceRange}). Order ahead while walking over!`,
      fallbackUsed: true,
    };
  }

  const wantsQuiet = /(quiet|silent|focus|alone|solo|pin-drop|exam)/i.test(q);
  const wantsPower = /(charger|plug|power|outlet|laptop|socket)/i.test(q);
  const wantsGroup = /(group|team|whiteboard|collab|project|friends|discuss)/i.test(q);
  const wantsCS = /(cs|computer|coding|turing|lab)/i.test(q);

  const scoredZones = libraryZones
    .map((zone) => {
      let score = zone.availableSeats * 0.5 - zone.walkMinutes * 2;
      if (wantsQuiet && zone.noiseLevel === "Pin-Drop") score += 25;
      if (wantsPower && zone.powerOutlets === "Every Seat") score += 25;
      if (wantsPower && zone.powerOutlets === "Most Seats") score += 10;
      if (
        wantsGroup &&
        (zone.noiseLevel === "Collaborative" ||
          zone.amenities.some((a) => a.toLowerCase().includes("whiteboard")))
      ) {
        score += 30;
      }
      if (wantsCS && zone.nearBlock.toLowerCase().includes("cs")) score += 22;
      if (zone.availableSeats <= 0) score -= 100;
      return { zone, score };
    })
    .sort((a, b) => b.score - a.score);

  const bestZone = scoredZones[0]?.zone;
  if (!bestZone) {
    return {
      bestAction: "Check Central Library 3rd Floor Quiet Wing for newly vacated seats.",
      recommendedSpot: "Central Library — Quiet Wing",
      estimatedTimeSaved: "~10 mins saved",
      crowdLevel: "Moderate",
      proTip: "Window pillars usually have spare multi-plug sockets.",
      fallbackUsed: true,
    };
  }

  const occupancyPct = Math.round(
    ((bestZone.totalSeats - bestZone.availableSeats) / bestZone.totalSeats) * 100
  );
  const crowdLabel =
    occupancyPct < 55 ? "Low" : occupancyPct < 80 ? "Moderate" : "Busy";

  return {
    bestAction: `Walk ${bestZone.walkMinutes} min to ${bestZone.name} (${bestZone.floor}) — ${bestZone.availableSeats} of ${bestZone.totalSeats} seats are open with ${bestZone.powerOutlets.toLowerCase()} power access.`,
    recommendedSpot: `${bestZone.name} • ${bestZone.building}`,
    estimatedTimeSaved: "~12 mins saved",
    crowdLevel: `${crowdLabel} (${bestZone.availableSeats} seats free)`,
    proTip: `${bestZone.statusNote}. Amenities: ${bestZone.amenities.slice(0, 3).join(", ")}.`,
    fallbackUsed: true,
  };
}

/**
 * Feature 1: Campus Radar AI Query
 */
export async function runCampusRadarAI(
  query: string,
  libraryZones: LibraryZone[],
  canteenStalls: CanteenStall[]
): Promise<RadarRecommendation> {
  const schema: Schema = {
    type: Type.OBJECT,
    properties: {
      bestAction: {
        type: Type.STRING,
        description:
          "Clear, actionable 1-2 sentence recommendation directly answering the student's query using live campus telemetry.",
      },
      recommendedSpot: {
        type: Type.STRING,
        description: "Exact campus spot name and building/location.",
      },
      estimatedTimeSaved: {
        type: Type.STRING,
        description: "Short metric such as '~11 mins saved'.",
      },
      crowdLevel: {
        type: Type.STRING,
        description: "Crowd level label with brief live metric, e.g. 'Low (19 seats free)'.",
      },
      proTip: {
        type: Type.STRING,
        description: "Practical insider campus tip for this spot.",
      },
    },
    required: [
      "bestAction",
      "recommendedSpot",
      "estimatedTimeSaved",
      "crowdLevel",
      "proTip",
    ],
  };

  const telemetryContext = JSON.stringify({
    libraryZones,
    canteenStalls,
    emptyRooms: EMPTY_ROOMS,
    marketplaceHighlights: INITIAL_MARKET_ITEMS.map((i) => ({
      title: i.title,
      priceINR: i.priceINR,
      meetupSpot: i.meetupSpot,
    })),
    notesCount: INITIAL_NOTES.length,
  });
  const systemInstruction =
    "You are ORBI, the upbeat AI Campus Assistant for ORBITO (JNCT Smart Campus). Students may ask in English or Hinglish about library seats, canteen queues, empty classrooms/labs, notes, or marketplace items. Use ONLY the provided campus telemetry and return a concrete, actionable JSON recommendation.";
  const prompt = `Student Query: "${query}"\n\nLive Campus Telemetry:\n${telemetryContext}`;

  const aiResult = await generateStructuredJson<Omit<RadarRecommendation, "fallbackUsed">>(
    systemInstruction,
    prompt,
    schema
  );

  if (
    aiResult &&
    aiResult.bestAction &&
    aiResult.recommendedSpot &&
    aiResult.estimatedTimeSaved &&
    aiResult.crowdLevel &&
    aiResult.proTip
  ) {
    return { ...aiResult, fallbackUsed: false };
  }

  return buildRadarFallback(query, libraryZones, canteenStalls);
}

/**
 * Deterministic fallback for Note Summarization & Exam Importance tagging.
 */
function buildNoteSummaryFallback(
  title: string,
  subject: string,
  content: string,
  isPaid = false
): NoteSummaryResult {
  const sentences = content
    .split(/(?<=[.!?])\s+|\n+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 18);

  const tldrSummary: string[] = [];
  for (let i = 0; i < 3; i++) {
    if (sentences[i]) {
      const clipped =
        sentences[i].length > 135
          ? `${sentences[i].slice(0, 132).trim()}...`
          : sentences[i];
      tldrSummary.push(clipped);
    }
  }

  while (tldrSummary.length < 3) {
    if (tldrSummary.length === 0) {
      tldrSummary.push(`Covers core ${subject} concepts around ${title}.`);
    } else if (tldrSummary.length === 1) {
      tldrSummary.push(
        `Focus on definitions, complexity/trade-offs, and edge cases for ${subject}.`
      );
    } else {
      tldrSummary.push(
        "Review worked examples and past-year questions before mid-sem exams."
      );
    }
  }

  const combined = `${title} ${content}`.toLowerCase();
  let examImportance = "High-Yield Concept";
  if (/(exam|mid-sem|theorem|rotation|k-map|dp|knapsack|complexity|polymorphism)/i.test(combined)) {
    examImportance = "Must-Know Exam Topic";
  } else if (/(formula|cheat|revision|summary|quick)/i.test(combined)) {
    examImportance = "Quick Revision";
  } else if (/(intro|basic|fundamental|foundation|pillar)/i.test(combined)) {
    examImportance = "Core Foundation";
  }

  const suggestedPriceINR = isPaid
    ? content.length > 260
      ? 79
      : 49
    : 0;

  return {
    tldrSummary,
    examImportance,
    suggestedPriceINR,
    fallbackUsed: true,
  };
}

/**
 * Feature 2: Notes Exchange AI TL;DR + Exam Importance + Fair Price Generator
 * Supports optional uploaded handwritten note/diagram image (multimodal).
 */
export async function summarizeNoteWithAI(
  title: string,
  subject: string,
  content: string,
  imageDataUrl?: string,
  isPaid = false
): Promise<NoteSummaryResult> {
  const schema: Schema = {
    type: Type.OBJECT,
    properties: {
      tldrSummary: {
        type: Type.ARRAY,
        items: { type: Type.STRING },
        description: "Exactly 3 crisp, exam-focused bullet points summarizing the note.",
      },
      examImportance: {
        type: Type.STRING,
        description:
          "One short badge label: 'Must-Know Exam Topic', 'High-Yield Concept', 'Core Foundation', or 'Quick Revision'.",
      },
      suggestedPriceINR: {
        type: Type.INTEGER,
        description:
          "Fair student price in INR (between 29 and 129 if paid, or 0 if free).",
      },
    },
    required: ["tldrSummary", "examImportance", "suggestedPriceINR"],
  };

  const systemInstruction =
    "You are an academic B.Tech CSE study assistant. Analyze the student's lecture notes and optional handwritten/diagram photo to generate exactly 3 ultra-clear, high-yield bullet points (each under 140 characters), classify exam importance as one of: 'Must-Know Exam Topic', 'High-Yield Concept', 'Core Foundation', or 'Quick Revision', and suggest a fair student price in INR (29-129 if isPaid=true, or 0 if free).";
  const textPrompt = `Subject: ${subject}\nTitle: ${title}\nisPaid: ${String(isPaid)}\n\nNotes:\n${content}`;

  let contents: MultimodalContent = textPrompt;
  if (imageDataUrl && imageDataUrl.startsWith("data:")) {
    const match = imageDataUrl.match(/^data:([^;]+);base64,(.+)$/);
    if (match) {
      contents = [
        { inlineData: { mimeType: match[1], data: match[2] } },
        { text: textPrompt },
      ];
    }
  }

  const aiResult = await generateStructuredJson<Omit<NoteSummaryResult, "fallbackUsed">>(
    systemInstruction,
    contents,
    schema
  );

  if (
    aiResult &&
    Array.isArray(aiResult.tldrSummary) &&
    aiResult.tldrSummary.length > 0 &&
    aiResult.examImportance
  ) {
    return {
      tldrSummary: aiResult.tldrSummary.slice(0, 3),
      examImportance: aiResult.examImportance,
      suggestedPriceINR: isPaid
        ? Math.max(19, Math.min(199, Math.round(aiResult.suggestedPriceINR || 49)))
        : 0,
      fallbackUsed: false,
    };
  }

  return buildNoteSummaryFallback(title, subject, content, isPaid);
}

/**
 * Deterministic fallback for Peer Connect Smart Match & Message Polish.
 */
function buildPeerMatchFallback(
  category: string,
  draftMessage: string,
  existingPosts: PeerPost[]
): PeerMatchResult {
  const trimmed = draftMessage.trim();
  const capitalized =
    trimmed.length > 0
      ? trimmed.charAt(0).toUpperCase() + trimmed.slice(1)
      : `Looking to connect for ${category}!`;
  const endsWithPunct = /[.!?]$/.test(capitalized);
  const polishedMessage = `${capitalized}${endsWithPunct ? "" : "."} Drop a reply if you're on campus and want to team up!`;

  const words = trimmed
    .toLowerCase()
    .split(/[^a-z0-9+.#-]+/)
    .filter((w) => w.length >= 3);

  const tagSet = new Set<string>([category]);
  const techHints: Record<string, string> = {
    react: "React",
    next: "Next.js",
    tailwind: "Tailwind",
    python: "Python",
    gemini: "Gemini AI",
    dsa: "DSA",
    tree: "Trees",
    graph: "Graphs",
    kmap: "K-Map",
    oop: "OOP",
    metro: "Metro",
    cab: "Cab Share",
    mouse: "Lost Item",
    charger: "Charger",
    hackathon: "Hackathon",
  };
  for (const word of words) {
    for (const [needle, label] of Object.entries(techHints)) {
      if (word.includes(needle)) tagSet.add(label);
    }
  }
  const suggestedTags = Array.from(tagSet).slice(0, 4);

  const ranked = existingPosts
    .map((post) => {
      let score = post.category === category ? 15 : 0;
      const haystack = `${post.title} ${post.message} ${post.tags.join(" ")}`.toLowerCase();
      for (const word of words) {
        if (haystack.includes(word)) score += 6;
      }
      return { post, score };
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, 2);

  const matches: PeerMatchItem[] = ranked.map(({ post }) => ({
    postId: post.id,
    author: post.author,
    title: post.title,
    category: post.category,
    reason:
      post.category === category
        ? `Same ${category} track with overlapping goals (${post.tags.slice(0, 2).join(", ")}).`
        : `Complementary campus thread with active peers (${post.yearBranch}).`,
    icebreaker: `Hey ${post.author.split(" ")[0]}! Saw your "${post.title}" post — want to coordinate?`,
  }));

  return {
    polishedMessage,
    suggestedTags,
    matches,
    fallbackUsed: true,
  };
}

/**
 * Feature 3: Peer Connect AI Smart Match + Message Polisher
 */
export async function matchPeerRequestWithAI(
  category: string,
  draftMessage: string,
  existingPosts: PeerPost[]
): Promise<PeerMatchResult> {
  const schema: Schema = {
    type: Type.OBJECT,
    properties: {
      polishedMessage: {
        type: Type.STRING,
        description:
          "A clear, friendly, energetic rewritten version of the student's campus post (1-3 sentences).",
      },
      suggestedTags: {
        type: Type.ARRAY,
        items: { type: Type.STRING },
        description: "2 to 4 concise tags (1-2 words each).",
      },
      matches: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            postId: { type: Type.STRING },
            author: { type: Type.STRING },
            title: { type: Type.STRING },
            category: { type: Type.STRING },
            reason: {
              type: Type.STRING,
              description: "Why this peer thread is a strong match.",
            },
            icebreaker: {
              type: Type.STRING,
              description: "Friendly 1-sentence reply the student can send.",
            },
          },
          required: [
            "postId",
            "author",
            "title",
            "category",
            "reason",
            "icebreaker",
          ],
        },
        description: "Top 1 to 2 matching threads from existingPosts.",
      },
    },
    required: ["polishedMessage", "suggestedTags", "matches"],
  };

  const compactPosts = existingPosts.map((p) => ({
    postId: p.id,
    author: p.author,
    yearBranch: p.yearBranch,
    category: p.category,
    title: p.title,
    message: p.message,
    tags: p.tags,
  }));

  const systemInstruction =
    "You are Smart Campus Peer Match AI. Polish a student's draft post so it sounds clear, upbeat, and easy to respond to, suggest up to 4 concise tags, and pick the best 1-2 matching existing campus threads from the provided list with a specific reason and friendly icebreaker.";
  const prompt = `Category: ${category}\nDraft Message: "${draftMessage}"\n\nExisting Campus Threads:\n${JSON.stringify(compactPosts)}`;

  const aiResult = await generateStructuredJson<Omit<PeerMatchResult, "fallbackUsed">>(
    systemInstruction,
    prompt,
    schema
  );

  if (
    aiResult &&
    aiResult.polishedMessage &&
    Array.isArray(aiResult.suggestedTags) &&
    Array.isArray(aiResult.matches)
  ) {
    return {
      polishedMessage: aiResult.polishedMessage,
      suggestedTags: aiResult.suggestedTags.slice(0, 4),
      matches: aiResult.matches.slice(0, 2),
      fallbackUsed: false,
    };
  }

  return buildPeerMatchFallback(category, draftMessage, existingPosts);
}

/**
 * Deterministic mutual-complementarity matcher for Skill Swap.
 */
function buildSkillSwapFallback(
  canTeach: string[],
  wantsToLearn: string[],
  profiles: SkillProfile[]
): SkillSwapMatchResult {
  const teachSet = new Set(canTeach.map((s) => s.toLowerCase()));
  const learnSet = new Set(wantsToLearn.map((s) => s.toLowerCase()));

  const scored = profiles
    .map((profile) => {
      const theyTeachMatchesUser = profile.canTeach.filter((s) =>
        learnSet.has(s.toLowerCase())
      );
      const userTeachesMatchesThem = profile.wantsToLearn.filter((s) =>
        teachSet.has(s.toLowerCase())
      );

      const rawScore =
        62 +
        theyTeachMatchesUser.length * 16 +
        userTeachesMatchesThem.length * 16 +
        Math.round(profile.rating * 2);

      const matchScore = Math.min(99, rawScore);

      const teachBack =
        userTeachesMatchesThem[0] ?? canTeach[0] ?? "peer coding tips";
      const learnFrom =
        theyTeachMatchesUser[0] ?? profile.canTeach[0] ?? "core skills";

      const isMutual =
        theyTeachMatchesUser.length > 0 && userTeachesMatchesThem.length > 0;

      const mutualSwapSummary = isMutual
        ? `Perfect 2-way swap: ${profile.name.split(" ")[0]} teaches ${learnFrom} while you share ${teachBack}.`
        : `${profile.name.split(" ")[0]} can mentor you on ${learnFrom} (${profile.availability}).`;

      return {
        profileId: profile.id,
        name: profile.name,
        matchScore,
        mutualSwapSummary,
        suggestedSessionPlan: `45-min swap: 20m ${learnFrom} walkthrough + 20m ${teachBack} practice + 5m Q&A.`,
      } satisfies SkillSwapRecommendation;
    })
    .sort((a, b) => b.matchScore - a.matchScore)
    .slice(0, 3);

  return {
    matches: scored,
    studyTip:
      "Start with a 45-minute micro-session: 20 minutes teaching each way keeps both peers engaged.",
    fallbackUsed: true,
  };
}

/**
 * Feature 4: CampusVerse Skill Swap AI Matcher
 */
export async function matchSkillSwapWithAI(
  canTeach: string[],
  wantsToLearn: string[],
  profiles: SkillProfile[]
): Promise<SkillSwapMatchResult> {
  const schema: Schema = {
    type: Type.OBJECT,
    properties: {
      matches: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            profileId: { type: Type.STRING },
            name: { type: Type.STRING },
            matchScore: { type: Type.INTEGER },
            mutualSwapSummary: { type: Type.STRING },
            suggestedSessionPlan: { type: Type.STRING },
          },
          required: [
            "profileId",
            "name",
            "matchScore",
            "mutualSwapSummary",
            "suggestedSessionPlan",
          ],
        },
      },
      studyTip: { type: Type.STRING },
    },
    required: ["matches", "studyTip"],
  };

  const systemInstruction =
    "You are CampusVerse Skill Swap AI. Given a student's skills they can teach and skills they want to learn, rank the top 2-3 matching student profiles from the provided list, prioritizing mutual two-way skill swaps (Student A teaches what Student B wants and vice versa). Give each match a compatibility score (70-99), a concise mutualSwapSummary, and a practical 45-minute session plan.";
  const prompt = `Student Can Teach: ${JSON.stringify(canTeach)}\nStudent Wants To Learn: ${JSON.stringify(wantsToLearn)}\n\nCandidate Peers:\n${JSON.stringify(profiles)}`;

  const aiResult = await generateStructuredJson<
    Omit<SkillSwapMatchResult, "fallbackUsed">
  >(systemInstruction, prompt, schema);

  if (
    aiResult &&
    Array.isArray(aiResult.matches) &&
    aiResult.matches.length > 0 &&
    aiResult.studyTip
  ) {
    return {
      matches: aiResult.matches.slice(0, 3),
      studyTip: aiResult.studyTip,
      fallbackUsed: false,
    };
  }

  return buildSkillSwapFallback(canTeach, wantsToLearn, profiles);
}

/**
 * Deterministic fair-price & listing description fallback for Campus Marketplace.
 */
function buildMarketPriceFallback(
  title: string,
  category: string,
  condition: string
): MarketPriceSuggestion {
  const lower = title.toLowerCase();
  let basePrice = 380;
  if (/(keyboard|mechanical|mouse|monitor|headphones)/i.test(lower)) {
    basePrice = 950;
  } else if (/(arduino|raspberry|esp32|kit|multimeter)/i.test(lower)) {
    basePrice = 680;
  } else if (/(casio|calculator|fx-)/i.test(lower)) {
    basePrice = 450;
  } else if (/(drafter|coat|apron|goggles)/i.test(lower)) {
    basePrice = 240;
  } else if (/(book|dsa|textbook|notes|guide)/i.test(lower)) {
    basePrice = 320;
  } else if (category === "Electronics") {
    basePrice = 600;
  } else if (category === "Accessories") {
    basePrice = 500;
  }

  const multiplier =
    condition === "Like New" ? 1.1 : condition === "Gently Used" ? 0.85 : 1;
  const fairPriceINR = Math.round((basePrice * multiplier) / 10) * 10;

  return {
    fairPriceINR,
    suggestedDescription: `${condition} ${title.trim()} ideal for B.Tech coursework & labs. Tested and ready for quick campus handoff near CSE Block or Library.`,
    quickTip: "Pricing 50–65% below MRP usually gets a buyer within 2 hours.",
    fallbackUsed: true,
  };
}

/**
 * Feature 5: Campus Marketplace Fair-Price & Description Generator
 */
export async function suggestMarketPriceWithAI(
  title: string,
  category: string,
  condition: string
): Promise<MarketPriceSuggestion> {
  const schema: Schema = {
    type: Type.OBJECT,
    properties: {
      fairPriceINR: {
        type: Type.INTEGER,
        description:
          "Fair second-hand student price in Indian Rupees (INR), typically 150 to 2500.",
      },
      suggestedDescription: {
        type: Type.STRING,
        description:
          "Clean, trustworthy 1-2 sentence student marketplace listing description.",
      },
      quickTip: {
        type: Type.STRING,
        description: "Short pricing or handoff tip for the student seller.",
      },
    },
    required: ["fairPriceINR", "suggestedDescription", "quickTip"],
  };

  const systemInstruction =
    "You are Campus Pulse Marketplace Pricing AI for Indian engineering college students. Suggest a realistic second-hand student price in INR (integer), write a concise 1-2 sentence trustworthy listing description, and give a short selling tip.";
  const prompt = `Item Title: "${title}"\nCategory: ${category}\nCondition: ${condition}`;

  const aiResult = await generateStructuredJson<
    Omit<MarketPriceSuggestion, "fallbackUsed">
  >(systemInstruction, prompt, schema);

  if (
    aiResult &&
    typeof aiResult.fairPriceINR === "number" &&
    aiResult.fairPriceINR > 0 &&
    aiResult.suggestedDescription
  ) {
    return {
      fairPriceINR: Math.round(aiResult.fairPriceINR),
      suggestedDescription: aiResult.suggestedDescription,
      quickTip: aiResult.quickTip || "Meet at a public campus spot like CSE Pod.",
      fallbackUsed: false,
    };
  }

  return buildMarketPriceFallback(title, category, condition);
}

/**
 * Deterministic Empty Classroom & Lab finder supporting Hinglish & English queries.
 */
function buildEmptyRoomFallback(
  query: string,
  rooms: EmptyRoom[]
): RoomMatchResult {
  const q = query.toLowerCase();
  const wantsProjector = /projector|slides|ppt|screen/i.test(q);
  const wantsAc = /\bac\b|cool|air/i.test(q);
  const wantsLabPcs = /lab|pc|computer|gpu|workstation/i.test(q);
  const wantsFreeNow = /now|abhi|immediately|urgent/i.test(q);
  const wantsTwoPm = /2\s*baje|2\s*pm|2:00|afternoon|1:30/i.test(q);

  const scored = rooms
    .map((room) => {
      let score = room.isFreeNow ? 10 : 4;
      const amenStr = room.amenities.join(" ").toLowerCase();
      const winStr = room.freeWindow.toLowerCase();

      if (wantsProjector && amenStr.includes("projector")) score += 30;
      if (wantsAc && amenStr.includes("ac")) score += 20;
      if (wantsLabPcs && amenStr.includes("lab pcs")) score += 35;
      if (wantsFreeNow && room.isFreeNow) score += 28;
      if (wantsTwoPm && /(1:30|2:00|12:30|now)/.test(winStr)) score += 24;
      if (q.includes(room.name.toLowerCase())) score += 50;

      return { room, score };
    })
    .sort((a, b) => b.score - a.score);

  const best = scored[0]?.room ?? rooms[0];
  return {
    matchedRoomId: best.id,
    roomName: best.name,
    floor: `${best.floor} • ${best.building}`,
    availableWindow: best.freeWindow,
    amenities: best.amenities,
    reason: `Matches your requirements with ${best.amenities.slice(0, 3).join(", ")} (Next class: ${best.nextClassAt}).`,
    fallbackUsed: true,
  };
}

/**
 * Feature 6: Empty Classroom & Lab Finder AI
 */
export async function findEmptyRoomWithAI(
  query: string,
  rooms: EmptyRoom[]
): Promise<RoomMatchResult> {
  const schema: Schema = {
    type: Type.OBJECT,
    properties: {
      matchedRoomId: { type: Type.STRING },
      roomName: { type: Type.STRING },
      floor: { type: Type.STRING },
      availableWindow: { type: Type.STRING },
      amenities: {
        type: Type.ARRAY,
        items: { type: Type.STRING },
      },
      reason: { type: Type.STRING },
    },
    required: [
      "matchedRoomId",
      "roomName",
      "floor",
      "availableWindow",
      "amenities",
      "reason",
    ],
  };

  const systemInstruction =
    "You are ORBITO Room Finder AI. Students may query in English or Hinglish (e.g., '2 baje projector wala khali room?'). Match the single best room or lab from the provided timetable JSON and return exact fields.";
  const prompt = `Query: "${query}"\n\nTimetable JSON:\n${JSON.stringify(rooms)}`;

  const aiResult = await generateStructuredJson<
    Omit<RoomMatchResult, "fallbackUsed">
  >(systemInstruction, prompt, schema);

  if (aiResult && aiResult.matchedRoomId && aiResult.roomName) {
    return { ...aiResult, fallbackUsed: false };
  }

  return buildEmptyRoomFallback(query, rooms);
}

/**
 * Deterministic fallback for Multimodal Campus Issue Reporter.
 */
function buildIssueTicketFallback(
  description: string,
  hasPhoto: boolean
): CampusTicket {
  const d = description.toLowerCase();
  let category: TicketCategory = "Maintenance";
  let priority: TicketPriority = "Medium";
  let location = "Campus Main Block";

  if (/(wi-?fi|network|internet|pc|computer|lab|projector|lan|software)/i.test(d)) {
    category = "IT";
  } else if (/(ac|air|power|socket|plug|light|fan|spark|wire|electrical)/i.test(d)) {
    category = "Electrical";
  }

  if (/(spark|fire|smoke|shock|broken ac|leaking|dead zone|flood)/i.test(d)) {
    priority = "Urgent";
  } else if (/(faulty|crash|not working|wifi|wi-fi|projector|lab)/i.test(d)) {
    priority = "High";
  }

  const roomMatch = description.match(/\b(CS-\d+|EC-\d+|Lab\s*\d+|Library[^,.]*|Canteen[^,.]*)\b/i);
  if (roomMatch) {
    location = roomMatch[0];
  } else if (/library/i.test(d)) {
    location = "Central Library • 3rd Floor";
  } else if (/lab\s*3/i.test(d)) {
    location = "CSE Lab 3 • 1st Floor";
  }

  const ticketNum = 405 + (description.length % 89);

  return {
    ticketId: `ORB-${ticketNum}`,
    category,
    priority,
    location,
    actionSummary: `Assigned ${category} rapid-response crew to ${location}${hasPhoto ? " with attached photo evidence" : ""} for immediate inspection.`,
    description: description.trim(),
    hasPhoto,
    createdAt: "Just now",
    fallbackUsed: true,
  };
}

/**
 * Feature 7: Multimodal Campus Issue Reporter (Photo + Text -> JSON Ticket)
 */
export async function reportIssueWithAI(
  description: string,
  imageDataUrl?: string
): Promise<CampusTicket> {
  const schema: Schema = {
    type: Type.OBJECT,
    properties: {
      ticketId: {
        type: Type.STRING,
        description: "Ticket code in format ORB-XXX (e.g., ORB-409).",
      },
      category: {
        type: Type.STRING,
        description: "Must be exactly one of: IT, Electrical, Maintenance.",
      },
      priority: {
        type: Type.STRING,
        description: "Must be exactly one of: Urgent, High, Medium, Low.",
      },
      location: {
        type: Type.STRING,
        description: "Specific campus room, lab, floor, or zone.",
      },
      actionSummary: {
        type: Type.STRING,
        description: "1-sentence actionable dispatch summary for campus ops.",
      },
    },
    required: [
      "ticketId",
      "category",
      "priority",
      "location",
      "actionSummary",
    ],
  };

  const systemInstruction =
    "You are ORBITO Campus Maintenance Dispatch AI. Analyze the student's issue description and optional uploaded photo to generate a structured support ticket. Use category strictly from 'IT', 'Electrical', or 'Maintenance', and priority strictly from 'Urgent', 'High', 'Medium', or 'Low'.";

  const textPrompt = `Student Issue Description: "${description}"\nGenerate a structured ORB-XXX campus support ticket.`;

  let contents: MultimodalContent = textPrompt;
  let hasPhoto = false;

  if (imageDataUrl && imageDataUrl.startsWith("data:")) {
    const match = imageDataUrl.match(/^data:([^;]+);base64,(.+)$/);
    if (match) {
      hasPhoto = true;
      contents = [
        { inlineData: { mimeType: match[1], data: match[2] } },
        { text: textPrompt },
      ];
    }
  }

  const aiResult = await generateStructuredJson<{
    ticketId: string;
    category: TicketCategory;
    priority: TicketPriority;
    location: string;
    actionSummary: string;
  }>(systemInstruction, contents, schema);

  if (
    aiResult &&
    aiResult.ticketId &&
    aiResult.category &&
    aiResult.priority &&
    aiResult.location &&
    aiResult.actionSummary
  ) {
    const validCat: TicketCategory = ["IT", "Electrical", "Maintenance"].includes(
      aiResult.category
    )
      ? aiResult.category
      : "Maintenance";
    const validPri: TicketPriority = ["Urgent", "High", "Medium", "Low"].includes(
      aiResult.priority
    )
      ? aiResult.priority
      : "High";

    return {
      ticketId: aiResult.ticketId,
      category: validCat,
      priority: validPri,
      location: aiResult.location,
      actionSummary: aiResult.actionSummary,
      description: description.trim(),
      hasPhoto,
      createdAt: "Just now",
      fallbackUsed: false,
    };
  }

  return buildIssueTicketFallback(description, hasPhoto);
}
