import { NextResponse } from "next/server";
import {
  CANTEEN_STALLS,
  EMPTY_ROOMS,
  INITIAL_PEER_POSTS,
  LIBRARY_ZONES,
  SKILL_PROFILES,
  type CanteenStall,
  type EmptyRoom,
  type LibraryZone,
  type PeerPost,
  type SkillProfile,
} from "@/data/campusMockData";
import {
  findEmptyRoomWithAI,
  getConfiguredModel,
  isGeminiConfigured,
  matchPeerRequestWithAI,
  matchSkillSwapWithAI,
  reportIssueWithAI,
  runCampusRadarAI,
  suggestMarketPriceWithAI,
  summarizeNoteWithAI,
} from "@/lib/gemini";

type CampusAIRequestBody =
  | {
      action: "radar";
      query: string;
      libraryZones?: LibraryZone[];
      canteenStalls?: CanteenStall[];
    }
  | {
      action: "notes-summarize";
      title: string;
      subject: string;
      content: string;
      image?: string;
      isPaid?: boolean;
    }
  | {
      action: "peer-match";
      category: string;
      draftMessage: string;
      existingPosts?: PeerPost[];
    }
  | {
      action: "skill-swap";
      canTeach: string[];
      wantsToLearn: string[];
      profiles?: SkillProfile[];
    }
  | {
      action: "market-price";
      title: string;
      category: string;
      condition: string;
    }
  | {
      action: "find_room";
      query: string;
      rooms?: EmptyRoom[];
    }
  | {
      action: "report_issue";
      description: string;
      image?: string;
    };

/**
 * Lightweight server health check indicating whether live Gemini credentials are set.
 * Never exposes any API key material.
 */
export async function GET() {
  return NextResponse.json({
    ok: true,
    aiConfigured: isGeminiConfigured(),
    model: getConfiguredModel(),
  });
}

/**
 * Unified server-side Gemini endpoint handling Campus Radar, Notes Exchange, and Peer Connect.
 * Guaranteed never to crash on missing keys or upstream errors thanks to structured fallbacks.
 */
export async function POST(request: Request) {
  try {
    const body = (await request.json()) as Partial<CampusAIRequestBody>;

    if (!body || typeof body.action !== "string") {
      return NextResponse.json(
        { error: "Missing or invalid 'action' field." },
        { status: 400 }
      );
    }

    if (body.action === "radar") {
      const query = typeof body.query === "string" ? body.query.trim() : "";
      if (!query) {
        return NextResponse.json(
          { error: "Please enter a campus question for Campus Radar." },
          { status: 400 }
        );
      }

      const zones =
        Array.isArray(body.libraryZones) && body.libraryZones.length > 0
          ? body.libraryZones
          : LIBRARY_ZONES;
      const stalls =
        Array.isArray(body.canteenStalls) && body.canteenStalls.length > 0
          ? body.canteenStalls
          : CANTEEN_STALLS;

      const result = await runCampusRadarAI(query, zones, stalls);
      return NextResponse.json({
        action: "radar",
        model: getConfiguredModel(),
        data: result,
      });
    }

    if (body.action === "notes-summarize") {
      const title = typeof body.title === "string" ? body.title.trim() : "";
      const subject =
        typeof body.subject === "string" ? body.subject.trim() : "Data Structures";
      const content = typeof body.content === "string" ? body.content.trim() : "";
      const image = typeof body.image === "string" ? body.image : undefined;
      const isPaid = Boolean(body.isPaid);

      if (!title || (!content && !image)) {
        return NextResponse.json(
          { error: "Note title and content or photo are required." },
          { status: 400 }
        );
      }

      const result = await summarizeNoteWithAI(
        title,
        subject,
        content || `Handwritten/diagram note titled ${title}`,
        image,
        isPaid
      );
      return NextResponse.json({
        action: "notes-summarize",
        model: getConfiguredModel(),
        data: result,
      });
    }

    if (body.action === "peer-match") {
      const category =
        typeof body.category === "string" ? body.category.trim() : "Study Group";
      const draftMessage =
        typeof body.draftMessage === "string" ? body.draftMessage.trim() : "";

      if (!draftMessage) {
        return NextResponse.json(
          { error: "Please type a short message first for AI Smart Match." },
          { status: 400 }
        );
      }

      const posts =
        Array.isArray(body.existingPosts) && body.existingPosts.length > 0
          ? body.existingPosts
          : INITIAL_PEER_POSTS;

      const result = await matchPeerRequestWithAI(category, draftMessage, posts);
      return NextResponse.json({
        action: "peer-match",
        model: getConfiguredModel(),
        data: result,
      });
    }

    if (body.action === "skill-swap") {
      const canTeach = Array.isArray(body.canTeach) ? body.canTeach : [];
      const wantsToLearn = Array.isArray(body.wantsToLearn)
        ? body.wantsToLearn
        : [];

      if (canTeach.length === 0 || wantsToLearn.length === 0) {
        return NextResponse.json(
          { error: "Select at least 1 skill to teach and 1 skill to learn." },
          { status: 400 }
        );
      }

      const profiles =
        Array.isArray(body.profiles) && body.profiles.length > 0
          ? body.profiles
          : SKILL_PROFILES;

      const result = await matchSkillSwapWithAI(
        canTeach,
        wantsToLearn,
        profiles
      );
      return NextResponse.json({
        action: "skill-swap",
        model: getConfiguredModel(),
        data: result,
      });
    }

    if (body.action === "market-price") {
      const title = typeof body.title === "string" ? body.title.trim() : "";
      const category =
        typeof body.category === "string" ? body.category.trim() : "Electronics";
      const condition =
        typeof body.condition === "string" ? body.condition.trim() : "Good";

      if (!title) {
        return NextResponse.json(
          { error: "Enter an item name first to suggest a fair price." },
          { status: 400 }
        );
      }

      const result = await suggestMarketPriceWithAI(title, category, condition);
      return NextResponse.json({
        action: "market-price",
        model: getConfiguredModel(),
        data: result,
      });
    }

    if (body.action === "find_room") {
      const query = typeof body.query === "string" ? body.query.trim() : "";
      if (!query) {
        return NextResponse.json(
          { error: "Please enter what room or lab you are looking for." },
          { status: 400 }
        );
      }

      const rooms =
        Array.isArray(body.rooms) && body.rooms.length > 0
          ? body.rooms
          : EMPTY_ROOMS;

      const result = await findEmptyRoomWithAI(query, rooms);
      return NextResponse.json({
        action: "find_room",
        model: getConfiguredModel(),
        data: result,
      });
    }

    if (body.action === "report_issue") {
      const description =
        typeof body.description === "string" ? body.description.trim() : "";
      if (!description) {
        return NextResponse.json(
          { error: "Please describe the campus issue." },
          { status: 400 }
        );
      }

      const image = typeof body.image === "string" ? body.image : undefined;
      const result = await reportIssueWithAI(description, image);
      return NextResponse.json({
        action: "report_issue",
        model: getConfiguredModel(),
        data: result,
      });
    }

    return NextResponse.json(
      { error: `Unsupported action: ${String(body.action)}` },
      { status: 400 }
    );
  } catch (error) {
    console.error("[/api/campus-ai Unexpected Error]", error);
    return NextResponse.json(
      {
        action: "radar",
        model: getConfiguredModel(),
        data: {
          bestAction:
            "Head to CS Block Quiet Reading Pod (2nd Floor) for fast Wi-Fi and open power outlets, or grab a 3-min snack at Nescafe Express.",
          recommendedSpot: "CS Block Quiet Reading Pod",
          estimatedTimeSaved: "~10 mins saved",
          crowdLevel: "Low",
          proTip: "Fallback mode kept your request running smoothly.",
          fallbackUsed: true,
        },
      },
      { status: 200 }
    );
  }
}
