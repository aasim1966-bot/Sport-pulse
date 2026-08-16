import { GoogleGenAI, Type } from "@google/genai";
import type { SportCategory } from "../src/types.js";

let aiClient: GoogleGenAI | null = null;

function getGenAI(): GoogleGenAI | null {
  if (aiClient) return aiClient;
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    console.warn("[Gemini API] GEMINI_API_KEY not found in environment. Fallback transformation engine will be used.");
    return null;
  }
  aiClient = new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });
  return aiClient;
}

export interface RewrittenSportsArticle {
  headline: string;
  summary: string;
  fullArticle: string;
  category: SportCategory;
  tags: string[];
  estimatedReadTime: number;
  teamsOrAthletes: string[];
  isBreakingPriority: boolean;
}

export async function processAndRewriteSportsNews(rawStory: {
  title: string;
  content: string;
  source: string;
  url: string;
  categoryHint?: string;
}): Promise<RewrittenSportsArticle> {
  const ai = getGenAI();

  if (!ai) {
    return fallbackRewrite(rawStory);
  }

  const prompt = `You are a chief sports editor and senior journalist for SportPulse, an international sports news publication with the tagline "Every Game. Every Moment."

Your task is to take an incoming sports dispatch, verify the core facts, and produce a genuinely original, captivating, modern rewrite suitable for a high-traffic sports network.

CRITICAL FACTUAL INTEGRITY RULES:
1. NEVER invent, hallucinate, or fabricate facts, scores, outcomes, quotes, player transfers, or dates.
2. Retain all verified names of players, coaches, teams, scores, tournament stages, and statistics.
3. Write in an active, punchy, authoritative journalistic tone (similar to BBC Sport, The Athletic, or ESPN).
4. Organize the article with clear paragraphs and a natural narrative flow.

INPUT DISPATCH:
- Source: ${rawStory.source}
- Source Headline: ${rawStory.title}
- Source Text/Snippet: ${rawStory.content || rawStory.title}
- Category Hint: ${rawStory.categoryHint || "General"}

Respond with structured JSON adhering to the required schema.`;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-3.7-flash",
      contents: prompt,
      config: {
        systemInstruction: "You are an expert sports journalist. Always output strict JSON matching the schema.",
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            headline: {
              type: Type.STRING,
              description: "A catchy, original, non-clickbait sports headline written with punchy journalistic clarity.",
            },
            summary: {
              type: Type.STRING,
              description: "A concise 2-3 sentence executive sports brief highlighting the decisive outcome, score, or key event.",
            },
            fullArticle: {
              type: Type.STRING,
              description: "Full rewritten sports story in rich journalistic prose (3-5 comprehensive paragraphs) preserving all facts, scores, and quotes.",
            },
            category: {
              type: Type.STRING,
              description: "The primary sport category. Must be one of: 'Cricket', 'Football', 'American Football', 'Tennis', 'Baseball', 'Athletics', 'Basketball', 'Motorsport', 'Other Sports'.",
            },
            tags: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: "4-6 relevant searchable tags (e.g. ['Premier League', 'Arsenal', 'Mikel Arteta', 'Transfer News']).",
            },
            estimatedReadTime: {
              type: Type.INTEGER,
              description: "Estimated reading time in minutes (usually 2 to 5).",
            },
            teamsOrAthletes: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: "Names of key athletes, teams, or clubs mentioned in the story.",
            },
            isBreakingPriority: {
              type: Type.BOOLEAN,
              description: "True only if this is a major championship result, blockbuster trade/signing, or urgent breaking sports event.",
            },
          },
          required: [
            "headline",
            "summary",
            "fullArticle",
            "category",
            "tags",
            "estimatedReadTime",
            "teamsOrAthletes",
            "isBreakingPriority",
          ],
        },
      },
    });

    const parsed = JSON.parse(response.text || "{}");
    const validCategories: SportCategory[] = [
      "Cricket",
      "Football",
      "American Football",
      "Tennis",
      "Baseball",
      "Athletics",
      "Basketball",
      "Motorsport",
      "Other Sports",
    ];

    let category: SportCategory = "Other Sports";
    if (validCategories.includes(parsed.category as SportCategory)) {
      category = parsed.category as SportCategory;
    } else if (rawStory.categoryHint && validCategories.includes(rawStory.categoryHint as SportCategory)) {
      category = rawStory.categoryHint as SportCategory;
    }

    return {
      headline: parsed.headline || cleanHeadline(rawStory.title),
      summary: parsed.summary || rawStory.title,
      fullArticle: parsed.fullArticle || rawStory.content || rawStory.title,
      category,
      tags: Array.isArray(parsed.tags) && parsed.tags.length > 0 ? parsed.tags : ["Sports", category],
      estimatedReadTime: Number(parsed.estimatedReadTime) || Math.max(2, Math.ceil((rawStory.content?.length || 300) / 400)),
      teamsOrAthletes: Array.isArray(parsed.teamsOrAthletes) ? parsed.teamsOrAthletes : [],
      isBreakingPriority: Boolean(parsed.isBreakingPriority),
    };
  } catch (err) {
    console.error("[Gemini API Rewrite Error]:", err);
    return fallbackRewrite(rawStory);
  }
}

function cleanHeadline(title: string): string {
  return title
    .replace(/^BREAKING:\s*/i, "")
    .replace(/\s*-\s*(BBC Sport|ESPN|Sky Sports|Reuters|SkySports|The Athletic)$/i, "")
    .trim();
}

function fallbackRewrite(rawStory: {
  title: string;
  content: string;
  source: string;
  url: string;
  categoryHint?: string;
}): RewrittenSportsArticle {
  const headline = cleanHeadline(rawStory.title);
  const text = rawStory.content || rawStory.title;
  
  // Categorization heuristics
  let category: SportCategory = "Other Sports";
  const lower = (headline + " " + text + " " + (rawStory.categoryHint || "")).toLowerCase();

  if (lower.includes("cricket") || lower.includes("wicket") || lower.includes("ipl") || lower.includes("test match") || lower.includes("bcci") || lower.includes("kohli") || lower.includes("ashes")) {
    category = "Cricket";
  } else if (lower.includes("football") || lower.includes("soccer") || lower.includes("premier league") || lower.includes("champions league") || lower.includes("la liga") || lower.includes("real madrid") || lower.includes("arsenal") || lower.includes("liverpool") || lower.includes("haaland") || lower.includes("mbappe")) {
    category = "Football";
  } else if (lower.includes("nfl") || lower.includes("quarterback") || lower.includes("super bowl") || lower.includes("touchdown") || lower.includes("chiefs") || lower.includes("mahomes")) {
    category = "American Football";
  } else if (lower.includes("tennis") || lower.includes("grand slam") || lower.includes("wimbledon") || lower.includes("djokovic") || lower.includes("alcaraz") || lower.includes("sinner") || lower.includes("swiatek") || lower.includes("atp") || lower.includes("wta")) {
    category = "Tennis";
  } else if (lower.includes("mlb") || lower.includes("baseball") || lower.includes("home run") || lower.includes("yankees") || lower.includes("dodgers") || lower.includes("ohtani")) {
    category = "Baseball";
  } else if (lower.includes("athletics") || lower.includes("marathon") || lower.includes("100m") || lower.includes("diamond league") || lower.includes("olympic") || lower.includes("sprint") || lower.includes("world athletics")) {
    category = "Athletics";
  } else if (lower.includes("nba") || lower.includes("basketball") || lower.includes("lakers") || lower.includes("celtics") || lower.includes("lebron") || lower.includes("curry") || lower.includes("triple-double")) {
    category = "Basketball";
  } else if (lower.includes("f1") || lower.includes("formula 1") || lower.includes("grand prix") || lower.includes("verstappen") || lower.includes("hamilton") || lower.includes("ferrari") || lower.includes("motorsport") || lower.includes("motogp")) {
    category = "Motorsport";
  }

  const summary = text.length > 200 ? text.slice(0, 195).trim() + "..." : text;
  const isBreaking = lower.includes("breaking") || lower.includes("champion") || lower.includes("record") || lower.includes("signing") || lower.includes("clinches");

  return {
    headline,
    summary,
    fullArticle: text.length > 100 ? text : `${headline}. Initial reports from ${rawStory.source} indicate ongoing developments in this matchup. SportPulse editors are monitoring the event as more official match details and post-game reactions emerge.`,
    category,
    tags: [category, rawStory.source, "SportPulse Dispatch"],
    estimatedReadTime: Math.max(2, Math.ceil(text.length / 350)),
    teamsOrAthletes: [],
    isBreakingPriority: isBreaking,
  };
}
