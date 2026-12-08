import type {
  CampusTicket,
  CanteenStall,
  EmptyRoom,
  LibraryZone,
  MarketPriceSuggestion,
  NoteSummaryResult,
  PeerMatchResult,
  PeerPost,
  RadarRecommendation,
  RoomMatchResult,
  SkillProfile,
  SkillSwapMatchResult,
} from "@/data/campusMockData";

export type CampusAIAction =
  | "radar"
  | "notes-summarize"
  | "peer-match"
  | "skill-swap"
  | "market-price"
  | "find_room"
  | "report_issue";

export interface CampusAIPayloadMap {
  radar: {
    query: string;
    libraryZones?: LibraryZone[];
    canteenStalls?: CanteenStall[];
  };
  "notes-summarize": {
    title: string;
    subject: string;
    content: string;
    image?: string;
    isPaid?: boolean;
  };
  "peer-match": {
    category: string;
    draftMessage: string;
    existingPosts?: PeerPost[];
  };
  "skill-swap": {
    canTeach: string[];
    wantsToLearn: string[];
    profiles?: SkillProfile[];
  };
  "market-price": {
    title: string;
    category: string;
    condition: string;
  };
  find_room: {
    query: string;
    rooms?: EmptyRoom[];
  };
  report_issue: {
    description: string;
    image?: string;
  };
}

export interface CampusAIResultMap {
  radar: RadarRecommendation;
  "notes-summarize": NoteSummaryResult;
  "peer-match": PeerMatchResult;
  "skill-swap": SkillSwapMatchResult;
  "market-price": MarketPriceSuggestion;
  find_room: RoomMatchResult;
  report_issue: CampusTicket;
}

/**
 * Clean client-side Gemini AI bridge connecting to /api/campus-ai
 * with instant structured mock fallbacks so UI flows never stall or crash.
 */
export async function callGeminiAI<A extends CampusAIAction>(
  action: A,
  payload: CampusAIPayloadMap[A]
): Promise<CampusAIResultMap[A]> {
  try {
    const response = await fetch("/api/campus-ai", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action, ...payload }),
    });

    const json = (await response.json()) as {
      data?: CampusAIResultMap[A];
    };

    if (json?.data) {
      return json.data;
    }
  } catch {
    // Fall through to instant client mock below
  }

  if (action === "radar") {
    const p = payload as CampusAIPayloadMap["radar"];
    const q = p.query.toLowerCase();
    if (/(room|khali|projector|baje|hall|classroom)/i.test(q)) {
      const roomFallback: RadarRecommendation = {
        bestAction:
          "CS-204 (2nd Floor CSE Block) is free 1:30–3:30 PM with Projector + AC.",
        recommendedSpot: "CS-204 • 2ND FLOOR",
        estimatedTimeSaved: "~10 mins saved",
        crowdLevel: "Empty Room",
        proTip: "Seminar Hall B (Ground Floor) is also free now with Mic + Projector.",
        fallbackUsed: true,
      };
      return roomFallback as CampusAIResultMap[A];
    }

    const isFood = /\b(snack|food|canteen|coffee|chai|dosa|min)\b/i.test(q);
    const fallback: RadarRecommendation = isFood
      ? {
          bestAction:
            "Head straight to Nescafé Express Kiosk outside CS Courtyard for Iced Mocha or Peri-Peri Maggi.",
          recommendedSpot: "NESCAFÉ KIOSK • 3 MIN WAIT",
          estimatedTimeSaved: "~14 mins saved",
          crowdLevel: "Low (3m wait)",
          proTip: "Beat the Central Mess rush by 13+ minutes.",
          fallbackUsed: true,
        }
      : {
          bestAction:
            "Walk 1 min to CS Block Quiet Reading Pod (2nd Floor East) — 19 free seats with USB-C + AC outlets at every desk.",
          recommendedSpot: "CS BLOCK POD • 1 MIN WALK",
          estimatedTimeSaved: "~12 mins saved",
          crowdLevel: "Low (19 free)",
          proTip: "Silent zone freshly cleared after Algorithms lab.",
          fallbackUsed: true,
        };
    return fallback as CampusAIResultMap[A];
  }

  if (action === "notes-summarize") {
    const p = payload as CampusAIPayloadMap["notes-summarize"];
    const fallback: NoteSummaryResult = {
      tldrSummary: [
        `Core ${p.subject} takeaways structured around ${p.title}.`,
        "Highlights key definitions, complexity, and exam edge cases.",
        "Formatted for 2-minute pre-quiz revision.",
      ],
      examImportance: "Must-Know Exam Topic",
      suggestedPriceINR: p.isPaid ? 49 : 0,
      fallbackUsed: true,
    };
    return fallback as CampusAIResultMap[A];
  }

  if (action === "peer-match") {
    const p = payload as CampusAIPayloadMap["peer-match"];
    const fallback: PeerMatchResult = {
      polishedMessage: `${p.draftMessage.trim()} — Ping me if you're on campus!`,
      suggestedTags: [p.category, "On Campus", "Quick Team-Up"],
      matches: [
        {
          postId: "peer-hack-1",
          author: "Siddharth Rao",
          title: "Need 1 Frontend + Pitch Wizard for Smart Campus Hackathon!",
          category: "Hackathon Partner",
          reason: "Active right now near CS Block seeking a teammate.",
          icebreaker:
            "Hey Siddharth! Down to team up for the Smart Campus sprint?",
        },
      ],
      fallbackUsed: true,
    };
    return fallback as CampusAIResultMap[A];
  }

  if (action === "market-price") {
    const p = payload as CampusAIPayloadMap["market-price"];
    const fallbackMarket: MarketPriceSuggestion = {
      fairPriceINR: 420,
      suggestedDescription: `${p.condition} ${p.title.trim()} ready for quick campus pickup near CSE Block or Central Library.`,
      quickTip: "Student items priced around 55% below MRP sell fastest.",
      fallbackUsed: true,
    };
    return fallbackMarket as CampusAIResultMap[A];
  }

  if (action === "find_room") {
    const p = payload as CampusAIPayloadMap["find_room"];
    const isLab = /lab|pc|computer/i.test(p.query);
    const fallbackRoom: RoomMatchResult = isLab
      ? {
          matchedRoomId: "room-cse-lab3",
          roomName: "CSE Lab 3",
          floor: "1st Floor • CSE Academic Block",
          availableWindow: "Free 2:00–4:00 PM",
          amenities: ["Lab PCs", "40 Workstations", "AC", "1Gbps LAN"],
          reason: "40 workstations with 1Gbps LAN open during the afternoon slot.",
          fallbackUsed: true,
        }
      : {
          matchedRoomId: "room-cs-204",
          roomName: "CS-204",
          floor: "2nd Floor • CSE Academic Block",
          availableWindow: "Free 1:30–3:30 PM",
          amenities: ["Projector", "AC", "Smart Podium"],
          reason: "Has working Projector + AC and stays free until 3:30 PM.",
          fallbackUsed: true,
        };
    return fallbackRoom as CampusAIResultMap[A];
  }

  if (action === "report_issue") {
    const p = payload as CampusAIPayloadMap["report_issue"];
    const fallbackTicket: CampusTicket = {
      ticketId: "ORB-409",
      category: /wi-?fi|pc|lab/i.test(p.description) ? "IT" : "Electrical",
      priority: "High",
      location: "CS-204 • 2nd Floor",
      actionSummary:
        "Dispatched campus support crew to inspect and resolve immediately.",
      description: p.description,
      hasPhoto: Boolean(p.image),
      createdAt: "Just now",
      fallbackUsed: true,
    };
    return fallbackTicket as CampusAIResultMap[A];
  }

  const fallbackSwap: SkillSwapMatchResult = {
    matches: [
      {
        profileId: "skill-1",
        name: "Ananya Verma",
        matchScore: 98,
        mutualSwapSummary:
          "Perfect 2-way swap: Ananya teaches UI/UX & Figma while you share C++ & DSA.",
        suggestedSessionPlan:
          "45-min swap: 20m Figma critique + 20m DSA drill + 5m Q&A.",
      },
    ],
    studyTip: "Keep each half to 20 minutes for maximum energy.",
    fallbackUsed: true,
  };
  return fallbackSwap as CampusAIResultMap[A];
}
