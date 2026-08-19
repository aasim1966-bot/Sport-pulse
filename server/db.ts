import fs from "fs";
import path from "path";
import { createClient, SupabaseClient } from "@supabase/supabase-js";
import pg from "pg";
import type {
  Article,
  LiveMatch,
  LeagueStanding,
  AutomationLog,
  FeedSource,
  SportCategory,
  TwitterSettings,
  TwitterTweetLog,
} from "../src/types.js";

const DATA_DIR = path.join(process.cwd(), "data");
const DB_FILE = path.join(DATA_DIR, "sports_db.json");

export interface DatabaseSchema {
  articles: Article[];
  liveMatches: LiveMatch[];
  standings: Record<string, LeagueStanding[]>;
  feedSources: FeedSource[];
  automationLogs: AutomationLog[];
  twitterSettings?: TwitterSettings;
  twitterLogs?: TwitterTweetLog[];
  settings: {
    automationIntervalMinutes: number;
    lastAutomationRun: string | null;
    lastSuccessfulRun?: string | null;
    nextAutomationRun: string;
    totalIngested: number;
    totalPublished: number;
    totalRejected: number;
    totalStoriesRejectedOld: number;
    totalStoriesRejectedDuplicate: number;
    totalStoriesInvalidDate: number;
  };
}

const DEFAULT_SOURCES: FeedSource[] = [
  {
    id: "espncricinfo",
    name: "ESPN Cricinfo",
    url: "https://www.espncricinfo.com/rss/content/story/feeds/0.xml",
    category: "Cricket",
    enabled: true,
    status: "healthy",
  },
  {
    id: "toi-cricket",
    name: "Times of India Cricket",
    url: "https://timesofindia.indiatimes.com/rssfeeds/54829575.cms",
    category: "Cricket",
    enabled: true,
    status: "healthy",
  },
  {
    id: "bbc-top",
    name: "BBC Sport Global",
    url: "https://feeds.bbci.co.uk/sport/rss.xml",
    category: "All",
    enabled: true,
    status: "healthy",
  },
  {
    id: "bbc-cricket",
    name: "BBC Cricket",
    url: "https://feeds.bbci.co.uk/sport/cricket/rss.xml",
    category: "Cricket",
    enabled: true,
    status: "healthy",
  },
  {
    id: "bbc-football",
    name: "BBC Football / Soccer",
    url: "https://feeds.bbci.co.uk/sport/football/rss.xml",
    category: "Football",
    enabled: true,
    status: "healthy",
  },
  {
    id: "bbc-f1",
    name: "BBC Formula 1",
    url: "https://feeds.bbci.co.uk/sport/formula1/rss.xml",
    category: "Motorsport",
    enabled: true,
    status: "healthy",
  },
  {
    id: "bbc-tennis",
    name: "BBC Tennis",
    url: "https://feeds.bbci.co.uk/sport/tennis/rss.xml",
    category: "Tennis",
    enabled: true,
    status: "healthy",
  },
  {
    id: "bbc-athletics",
    name: "BBC Athletics",
    url: "https://feeds.bbci.co.uk/sport/athletics/rss.xml",
    category: "Athletics",
    enabled: true,
    status: "healthy",
  },
  {
    id: "espn-top",
    name: "ESPN Top Headlines",
    url: "https://www.espn.com/espn/rss/news",
    category: "All",
    enabled: true,
    status: "healthy",
  },
  {
    id: "espn-nfl",
    name: "ESPN NFL",
    url: "https://www.espn.com/espn/rss/nfl/news",
    category: "American Football",
    enabled: true,
    status: "healthy",
  },
  {
    id: "espn-nba",
    name: "ESPN NBA",
    url: "https://www.espn.com/espn/rss/nba/news",
    category: "Basketball",
    enabled: true,
    status: "healthy",
  },
  {
    id: "espn-mlb",
    name: "ESPN MLB",
    url: "https://www.espn.com/espn/rss/mlb/news",
    category: "Baseball",
    enabled: true,
    status: "healthy",
  },
  {
    id: "skysports-all",
    name: "Sky Sports News",
    url: "https://www.skysports.com/rss/12040",
    category: "All",
    enabled: true,
    status: "healthy",
  },
  {
    id: "guardian-sport",
    name: "The Guardian Sport",
    url: "https://www.theguardian.com/sport/rss",
    category: "Other Sports",
    enabled: true,
    status: "healthy",
  },
];

const INITIAL_ARTICLES: Article[] = [];

const INITIAL_MATCHES: LiveMatch[] = [
  {
    id: "match-ucl-01",
    sport: "Football",
    tournament: "UEFA Champions League - Semi Final",
    homeTeam: "Real Madrid",
    awayTeam: "Bayern Munich",
    homeScore: "3",
    awayScore: "2",
    status: "FINISHED",
    statusDetail: "Agg: 4-3",
    timeOrDate: "FT",
    venue: "Santiago Bernabéu, Madrid",
    keyStat: "Mbappé 45', 68', 85' | Kane 18', Musiala 72'",
  },
  {
    id: "match-epl-01",
    sport: "Football",
    tournament: "Premier League",
    homeTeam: "Arsenal",
    awayTeam: "Manchester City",
    homeScore: "2",
    awayScore: "1",
    status: "LIVE",
    statusDetail: "78' 2nd Half",
    timeOrDate: "LIVE",
    venue: "Emirates Stadium, London",
    keyStat: "Saka 34', Havertz 62' | Haaland 14'",
  },
  {
    id: "match-cricket-sl-ind-01",
    sport: "Cricket",
    tournament: "India Tour of Sri Lanka 2026 - 1st Test",
    homeTeam: "Sri Lanka",
    awayTeam: "India",
    homeScore: "184/5 (62 ov)",
    awayScore: "512/7d (132 ov)",
    status: "LIVE",
    statusDetail: "Day 3 - Session 2",
    timeOrDate: "LIVE",
    venue: "Galle International Stadium, Galle",
    keyStat: "Padikkal 151(218), Gill 114 | Suthar 3/42, Chandimal 48",
  },
  {
    id: "match-cricket-01",
    sport: "Cricket",
    tournament: "The Hundred Women's Final 2026",
    homeTeam: "Trent Rockets Women",
    awayTeam: "Sunrisers Leeds Women",
    homeScore: "142/3 (100b)",
    awayScore: "118/8 (100b)",
    status: "FINISHED",
    statusDetail: "Rockets won by 24 runs",
    timeOrDate: "FT",
    venue: "Lord's Cricket Ground, London",
    keyStat: "Sciver-Brunt 64*(41) | Gordon 3/14",
  },
  {
    id: "match-cricket-02",
    sport: "Cricket",
    tournament: "One-Day Cup - Semi Final",
    homeTeam: "Middlesex",
    awayTeam: "Somerset",
    homeScore: "284/6 (48.2 ov)",
    awayScore: "281/9 (50 ov)",
    status: "FINISHED",
    statusDetail: "Middlesex won by 4 wkts",
    timeOrDate: "FT",
    venue: "Lord's, London",
    keyStat: "Hollman 92(84), 2/45 | Kohler-Cadmore 88(74)",
  },
  {
    id: "match-nba-01",
    sport: "Basketball",
    tournament: "NBA Regular Season",
    homeTeam: "Boston Celtics",
    awayTeam: "Golden State Warriors",
    homeScore: "118",
    awayScore: "115",
    status: "FINISHED",
    statusDetail: "Final / OT",
    timeOrDate: "FT",
    venue: "TD Garden, Boston",
    keyStat: "Tatum 41 pts, 11 reb | Curry 36 pts, 7 ast",
  },
  {
    id: "match-nfl-01",
    sport: "American Football",
    tournament: "NFL Championship Playoff",
    homeTeam: "Kansas City Chiefs",
    awayTeam: "San Francisco 49ers",
    homeScore: "27",
    awayScore: "24",
    status: "FINISHED",
    statusDetail: "Final",
    timeOrDate: "FT",
    venue: "Arrowhead Stadium, Kansas City",
    keyStat: "Mahomes 342 YDS, 3 TD | Purdy 280 YDS, 2 TD",
  },
  {
    id: "match-f1-01",
    sport: "Motorsport",
    tournament: "Formula 1 - British Grand Prix",
    homeTeam: "Lando Norris (McLaren)",
    awayTeam: "Max Verstappen (Red Bull)",
    homeScore: "P1",
    awayScore: "P2 (+0.82s)",
    status: "FINISHED",
    statusDetail: "52/52 Laps",
    timeOrDate: "Race Finished",
    venue: "Silverstone Circuit, UK",
    leaderboard: [
      { position: 1, name: "L. Norris", gap: "LEADER", team: "McLaren" },
      { position: 2, name: "M. Verstappen", gap: "+0.824s", team: "Red Bull" },
      { position: 3, name: "L. Hamilton", gap: "+3.411s", team: "Ferrari" },
      { position: 4, name: "O. Piastri", gap: "+5.120s", team: "McLaren" },
    ],
  },
  {
    id: "match-tennis-01",
    sport: "Tennis",
    tournament: "Wimbledon - Men's Final",
    homeTeam: "Carlos Alcaraz",
    awayTeam: "Jannik Sinner",
    homeScore: "3",
    awayScore: "2",
    status: "FINISHED",
    statusDetail: "6-7, 6-4, 7-6, 4-6, 6-3",
    timeOrDate: "FT",
    venue: "Centre Court, All England Club",
    keyStat: "Alcaraz 58 winners, 14 aces | Match duration: 4h 40m",
  },
  {
    id: "match-mlb-01",
    sport: "Baseball",
    tournament: "MLB Regular Season",
    homeTeam: "Los Angeles Dodgers",
    awayTeam: "New York Yankees",
    homeScore: "11",
    awayScore: "2",
    status: "FINISHED",
    statusDetail: "Final (9 Innings)",
    timeOrDate: "FT",
    venue: "Dodger Stadium, Los Angeles",
    keyStat: "Ohtani 3 HR, 7 RBI | Betts 2-4, 2 R",
  },
];

const INITIAL_STANDINGS: Record<string, LeagueStanding[]> = {
  "Premier League": [
    { position: 1, team: "Arsenal", played: 28, won: 20, drawn: 5, lost: 3, points: 65, form: ["W", "W", "D", "W", "W"] },
    { position: 2, team: "Manchester City", played: 28, won: 19, drawn: 6, lost: 3, points: 63, form: ["W", "D", "W", "W", "L"] },
    { position: 3, team: "Liverpool", played: 28, won: 18, drawn: 7, lost: 3, points: 61, form: ["D", "W", "W", "W", "W"] },
    { position: 4, team: "Aston Villa", played: 28, won: 16, drawn: 4, lost: 8, points: 52, form: ["W", "L", "W", "L", "W"] },
    { position: 5, team: "Chelsea", played: 28, won: 14, drawn: 7, lost: 7, points: 49, form: ["W", "W", "D", "W", "D"] },
  ],
  "NBA Eastern": [
    { position: 1, team: "Boston Celtics", played: 64, won: 52, lost: 12, winPct: ".813", form: ["W", "W", "W", "L", "W"] },
    { position: 2, team: "Milwaukee Bucks", played: 64, won: 44, lost: 20, winPct: ".688", form: ["W", "L", "W", "W", "W"] },
    { position: 3, team: "Cleveland Cavaliers", played: 64, won: 42, lost: 22, winPct: ".656", form: ["L", "W", "W", "L", "W"] },
    { position: 4, team: "New York Knicks", played: 64, won: 39, lost: 25, winPct: ".609", form: ["W", "W", "L", "W", "L"] },
  ],
  "F1 Drivers": [
    { position: 1, team: "Lando Norris (McLaren)", played: 14, won: 5, points: 284, form: ["P1", "P2", "P1", "P3", "P1"] },
    { position: 2, team: "Max Verstappen (Red Bull)", played: 14, won: 6, points: 278, form: ["P2", "P1", "P2", "P1", "P2"] },
    { position: 3, team: "Charles Leclerc (Ferrari)", played: 14, won: 2, points: 215, form: ["P4", "P3", "P4", "P2", "P5"] },
    { position: 4, team: "Oscar Piastri (McLaren)", played: 14, won: 1, points: 198, form: ["P3", "P4", "P3", "P4", "P4"] },
  ],
  "WTC Cricket": [
    { position: 1, team: "India", played: 12, won: 8, lost: 3, drawn: 1, points: 102, winPct: "68.5%" },
    { position: 2, team: "Australia", played: 14, won: 9, lost: 4, drawn: 1, points: 110, winPct: "62.5%" },
    { position: 3, team: "New Zealand", played: 10, won: 5, lost: 4, drawn: 1, points: 64, winPct: "53.3%" },
    { position: 4, team: "England", played: 16, won: 8, lost: 7, drawn: 1, points: 98, winPct: "48.2%" },
  ],
};

const STOP_WORDS_DB = new Set([
  'a', 'an', 'the', 'and', 'or', 'but', 'in', 'on', 'at', 'to', 'for', 'of', 'with', 'by',
  'from', 'up', 'about', 'into', 'over', 'after', 'is', 'are', 'was', 'were', 'be', 'been',
  'being', 'have', 'has', 'had', 'do', 'does', 'did', 'will', 'would', 'shall', 'should',
  'may', 'might', 'must', 'can', 'could', 'vs', 'v', 'against', 'as', 'it', 'its', 'their',
  'this', 'that', 'these', 'those', 'new', 'live', 'update', 'updates', 'report', 'reports',
]);

function normalizeDbHeadline(str: string): string {
  return (str || '')
    .toLowerCase()
    .replace(/\[[^\]]*\]/g, '')
    .replace(/\([^)]*\)/g, '')
    .replace(/\s*[-|–—]\s*(bbc|espn|sky sports|reuters|ap|the athletic|cricinfo|marca|goal).*$/i, '')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function getDbHeadlineTokens(title: string): Set<string> {
  const norm = normalizeDbHeadline(title);
  const tokens = norm.split(' ').filter((w) => w.length > 2 && !STOP_WORDS_DB.has(w));
  return new Set(tokens);
}

function calculateDbSimilarity(title1: string, title2: string): number {
  const s1 = getDbHeadlineTokens(title1);
  const s2 = getDbHeadlineTokens(title2);
  if (s1.size === 0 || s2.size === 0) return 0;
  let intersect = 0;
  for (const w of s1) {
    if (s2.has(w)) intersect++;
  }
  const union = s1.size + s2.size - intersect;
  return union > 0 ? intersect / union : 0;
}

export function deduplicateArticlesList(articles: Article[]): Article[] {
  if (!Array.isArray(articles) || articles.length === 0) return [];
  const unique: Article[] = [];
  const seenIds = new Set<string>();
  const seenSlugs = new Set<string>();
  const seenNorms = new Set<string>();

  for (const art of articles) {
    if (!art || !art.title) continue;
    const id = art.id || '';
    const slug = (art.slug || '').toLowerCase();
    const norm = normalizeDbHeadline(art.title);

    if (id && seenIds.has(id)) continue;
    if (slug && seenSlugs.has(slug)) continue;
    if (norm && seenNorms.has(norm)) continue;

    // Check fuzzy similarity against unique
    let isDupe = false;
    for (const ex of unique) {
      if (
        (art.originalUrl && ex.originalUrl && !art.originalUrl.includes('sportspulse.network') && art.originalUrl === ex.originalUrl) ||
        (norm && normalizeDbHeadline(ex.title) === norm) ||
        calculateDbSimilarity(ex.title, art.title) >= 0.50
      ) {
        isDupe = true;
        break;
      }
    }

    if (!isDupe) {
      if (id) seenIds.add(id);
      if (slug) seenSlugs.add(slug);
      if (norm) seenNorms.add(norm);
      unique.push(art);
    }
  }

  return unique;
}

class PersistentDatabase {
  private data: DatabaseSchema;
  private supabase: SupabaseClient | null = null;
  private pgPool: pg.Pool | null = null;
  private isConnectedToCloud = false;
  private cloudProvider: "supabase" | "postgres" | "local" = "local";
  private syncInProgress = false;

  constructor() {
    this.ensureDataDir();
    this.data = this.loadLocal();
    this.initCloudClient();
  }

  private ensureDataDir() {
    if (!fs.existsSync(DATA_DIR)) {
      try {
        fs.mkdirSync(DATA_DIR, { recursive: true });
      } catch (e) {
        // Ephemeral runtime is fine
      }
    }
  }

  private initCloudClient() {
    const supabaseUrl = process.env.SUPABASE_URL;
    const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_KEY;
    const dbUrl = process.env.DATABASE_URL || process.env.POSTGRES_URL;

    if (supabaseUrl && supabaseKey) {
      try {
        this.supabase = createClient(supabaseUrl, supabaseKey, {
          auth: { persistSession: false },
        });
        this.cloudProvider = "supabase";
        this.isConnectedToCloud = true;
        console.log("[DB Engine] Connected to hosted Supabase cloud database.");
        this.syncFromCloud().catch(() => {});
        return;
      } catch (err) {
        console.warn("[DB Engine] Supabase init notice:", (err as Error).message);
      }
    }

    if (dbUrl) {
      try {
        const { Pool } = pg;
        this.pgPool = new Pool({
          connectionString: dbUrl,
          ssl: dbUrl.includes("localhost") ? false : { rejectUnauthorized: false },
          max: 5,
        });
        this.cloudProvider = "postgres";
        this.isConnectedToCloud = true;
        console.log("[DB Engine] Connected to hosted PostgreSQL database.");
        this.syncFromCloud().catch(() => {});
        return;
      } catch (err) {
        console.warn("[DB Engine] Postgres init notice:", (err as Error).message);
      }
    }

    this.cloudProvider = "local";
    console.log("[DB Engine] Running with structured resilient persistence cache.");
  }

  private loadLocal(): DatabaseSchema {
    try {
      if (fs.existsSync(DB_FILE)) {
        const raw = fs.readFileSync(DB_FILE, "utf-8");
        const parsed = JSON.parse(raw);
        const articles = deduplicateArticlesList(parsed.articles || INITIAL_ARTICLES);
        return {
          articles,
          liveMatches: parsed.liveMatches || INITIAL_MATCHES,
          standings: parsed.standings || INITIAL_STANDINGS,
          feedSources: parsed.feedSources || DEFAULT_SOURCES,
          automationLogs: parsed.automationLogs || [],
          twitterSettings: parsed.twitterSettings || {
            autoTweetEnabled: process.env.TWITTER_AUTO_TWEET_ENABLED === "true",
            tweetBreakingOnly: false,
            includeHashtags: true,
            includeLink: true,
            configured: false,
          },
          twitterLogs: parsed.twitterLogs || [],
          settings: parsed.settings || {
            automationIntervalMinutes: 15,
            lastAutomationRun: new Date().toISOString(),
            nextAutomationRun: new Date(Date.now() + 15 * 60 * 1000).toISOString(),
            totalIngested: 0,
            totalPublished: 0,
            totalRejected: 0,
            totalStoriesRejectedOld: 0,
            totalStoriesRejectedDuplicate: 0,
            totalStoriesInvalidDate: 0,
          },
        };
      }
    } catch (err) {
      console.warn("[DB Engine] Notice loading local cache, using defaults.");
    }

    const initial: DatabaseSchema = {
      articles: deduplicateArticlesList(INITIAL_ARTICLES),
      liveMatches: INITIAL_MATCHES,
      standings: INITIAL_STANDINGS,
      feedSources: DEFAULT_SOURCES,
      automationLogs: [
        {
          id: "init-log",
          timestamp: new Date().toISOString(),
          type: "scheduled",
          status: "success",
          sourcesChecked: DEFAULT_SOURCES.length,
          storiesFound: 0,
          storiesPublished: 0,
          storiesRejected: 0,
          storiesRejectedOld: 0,
          storiesRejectedDuplicate: 0,
          storiesInvalidDate: 0,
          errors: [],
          durationMs: 1200,
        },
      ],
      twitterSettings: {
        autoTweetEnabled: process.env.TWITTER_AUTO_TWEET_ENABLED === "true",
        tweetBreakingOnly: false,
        includeHashtags: true,
        includeLink: true,
        configured: false,
      },
      twitterLogs: [],
      settings: {
        automationIntervalMinutes: 15,
        lastAutomationRun: new Date().toISOString(),
        nextAutomationRun: new Date(Date.now() + 15 * 60 * 1000).toISOString(),
        totalIngested: 0,
        totalPublished: 0,
        totalRejected: 0,
        totalStoriesRejectedOld: 0,
        totalStoriesRejectedDuplicate: 0,
        totalStoriesInvalidDate: 0,
      },
    };

    this.saveDirectLocal(initial);
    return initial;
  }

  private saveDirectLocal(data: DatabaseSchema) {
    try {
      this.ensureDataDir();
      data.articles = deduplicateArticlesList(data.articles || []);
      const tmpFile = `${DB_FILE}.tmp`;
      fs.writeFileSync(tmpFile, JSON.stringify(data, null, 2), "utf-8");
      fs.renameSync(tmpFile, DB_FILE);
    } catch (err) {
      try {
        data.articles = deduplicateArticlesList(data.articles || []);
        fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2), "utf-8");
      } catch (e) {
        // Ephemeral serverless container fallback
      }
    }
  }

  public save() {
    this.saveDirectLocal(this.data);
  }

  /**
   * Sync latest items from hosted Supabase / PostgreSQL into fast memory cache
   */
  public async syncFromCloud() {
    if (this.syncInProgress) return;
    this.syncInProgress = true;

    try {
      if (this.cloudProvider === "supabase" && this.supabase) {
        // 1. Fetch articles
        const { data: dbArticles } = await this.supabase
          .from("articles")
          .select("*")
          .order("published_at", { ascending: false })
          .limit(100);

        if (dbArticles && dbArticles.length > 0) {
          const mappedArticles: Article[] = dbArticles.map((row: any) => ({
            id: row.id,
            slug: row.slug,
            title: row.title,
            summary: row.summary || "",
            content: row.content || "",
            category: row.category as SportCategory,
            tags: Array.isArray(row.tags) ? row.tags : [],
            imageUrl: row.image_url || "",
            imageAlt: row.image_alt || "",
            imageCredit: row.image_credit || "",
            originalSource: row.original_source || row.source_name || "Sports Pulse",
            originalUrl: row.original_url || "",
            publishedAt: row.published_at,
            updatedAt: row.updated_at || row.published_at,
            ingestedAt: row.ingested_at || row.published_at,
            readTimeMinutes: row.read_time_minutes || 3,
            isBreaking: Boolean(row.is_breaking),
            isPinned: Boolean(row.is_pinned),
            priority: row.priority || "medium",
            status: row.status || "published",
            views: row.views || 0,
            likes: row.likes || 0,
            teamsOrAthletes: Array.isArray(row.teams_or_athletes) ? row.teams_or_athletes : [],
            aiProcessed: Boolean(row.ai_processed),
          }));

          // Merge without losing un-synced items
          const existingMap = new Map(this.data.articles.map((a) => [a.id, a]));
          for (const a of mappedArticles) {
            existingMap.set(a.id, a);
          }
          this.data.articles = Array.from(existingMap.values()).sort(
            (a, b) => new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime()
          );
        }

        // 2. Fetch logs
        const { data: dbLogs } = await this.supabase
          .from("automation_logs")
          .select("*")
          .order("timestamp", { ascending: false })
          .limit(20);

        if (dbLogs && dbLogs.length > 0) {
          this.data.automationLogs = dbLogs.map((r: any) => ({
            id: r.id,
            timestamp: r.timestamp,
            type: r.type || "scheduled",
            status: r.status || "success",
            sourcesChecked: r.sources_checked || 0,
            storiesFound: r.stories_found || 0,
            storiesPublished: r.stories_published || 0,
            storiesRejected: r.stories_rejected || 0,
            storiesRejectedOld: r.stories_rejected_old || 0,
            storiesRejectedDuplicate: r.stories_rejected_duplicate || 0,
            storiesInvalidDate: r.stories_invalid_date || 0,
            errors: Array.isArray(r.errors) ? r.errors : [],
            durationMs: r.duration_ms || 0,
          }));
        }

        this.saveDirectLocal(this.data);
      } else if (this.cloudProvider === "postgres" && this.pgPool) {
        const client = await this.pgPool.connect();
        try {
          const res = await client.query(
            "SELECT * FROM articles ORDER BY published_at DESC LIMIT 100"
          );
          if (res.rows && res.rows.length > 0) {
            const mappedArticles: Article[] = res.rows.map((row: any) => ({
              id: row.id,
              slug: row.slug,
              title: row.title,
              summary: row.summary || "",
              content: row.content || "",
              category: row.category as SportCategory,
              tags: typeof row.tags === "string" ? JSON.parse(row.tags) : row.tags || [],
              imageUrl: row.image_url || "",
              imageAlt: row.image_alt || "",
              imageCredit: row.image_credit || "",
              originalSource: row.original_source || row.source_name || "Sports Pulse",
              originalUrl: row.original_url || "",
              publishedAt: row.published_at,
              updatedAt: row.updated_at || row.published_at,
              ingestedAt: row.ingested_at || row.published_at,
              readTimeMinutes: row.read_time_minutes || 3,
              isBreaking: Boolean(row.is_breaking),
              isPinned: Boolean(row.is_pinned),
              priority: row.priority || "medium",
              status: row.status || "published",
              views: row.views || 0,
              likes: row.likes || 0,
              teamsOrAthletes:
                typeof row.teams_or_athletes === "string"
                  ? JSON.parse(row.teams_or_athletes)
                  : row.teams_or_athletes || [],
              aiProcessed: Boolean(row.ai_processed),
            }));

            const existingMap = new Map(this.data.articles.map((a) => [a.id, a]));
            for (const a of mappedArticles) {
              existingMap.set(a.id, a);
            }
            this.data.articles = Array.from(existingMap.values()).sort(
              (a, b) => new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime()
            );
            this.saveDirectLocal(this.data);
          }
        } finally {
          client.release();
        }
      }
    } catch (err) {
      console.warn("[DB Engine] Sync from cloud notice:", (err as Error).message);
    } finally {
      this.syncInProgress = false;
    }
  }

  // Article queries & mutations
  public getArticles(filter?: {
    category?: SportCategory | "All";
    search?: string;
    isBreaking?: boolean;
    status?: "published" | "pending" | "rejected";
    limit?: number;
    tag?: string;
  }): Article[] {
    let result = [...this.data.articles];

    // Filter by freshness threshold: articles within 30 days
    const STALE_THRESHOLD_MS = 30 * 24 * 60 * 60 * 1000;
    const now = Date.now();
    result = result.filter(
      (a) => now - new Date(a.publishedAt).getTime() <= STALE_THRESHOLD_MS
    );

    if (filter?.status) {
      result = result.filter((a) => a.status === filter.status);
    } else {
      result = result.filter((a) => a.status === "published");
    }

    if (filter?.category && filter.category !== "All") {
      result = result.filter(
        (a) => a.category.toLowerCase() === filter.category!.toLowerCase()
      );
    }

    if (filter?.isBreaking !== undefined) {
      result = result.filter((a) => a.isBreaking === filter.isBreaking);
    }

    if (filter?.tag) {
      const tagLower = filter.tag.toLowerCase();
      result = result.filter((a) => a.tags.some((t) => t.toLowerCase() === tagLower));
    }

    if (filter?.search) {
      const q = filter.search.toLowerCase();
      result = result.filter(
        (a) =>
          a.title.toLowerCase().includes(q) ||
          a.summary.toLowerCase().includes(q) ||
          a.tags.some((t) => t.toLowerCase().includes(q)) ||
          a.teamsOrAthletes.some((t) => t.toLowerCase().includes(q))
      );
    }

    // Sort pinned first, then newest publishedAt
    result.sort((a, b) => {
      if (a.isPinned && !b.isPinned) return -1;
      if (!a.isPinned && b.isPinned) return 1;
      return new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime();
    });

    // Deduplicate to guarantee no identical stories are returned
    const seenIds = new Set<string>();
    const seenSlugs = new Set<string>();
    const seenTitleKeys = new Set<string>();
    const uniqueResult: Article[] = [];

    for (const art of result) {
      const key = normalizeDbHeadline(art.title);
      if (!seenIds.has(art.id) && !seenSlugs.has(art.slug) && (!key || !seenTitleKeys.has(key))) {
        seenIds.add(art.id);
        seenSlugs.add(art.slug);
        if (key) seenTitleKeys.add(key);
        uniqueResult.push(art);
      }
    }
    result = uniqueResult;

    if (filter?.limit && filter.limit > 0) {
      result = result.slice(0, filter.limit);
    }

    return result;
  }

  public getArticleBySlug(slug: string): Article | undefined {
    return this.data.articles.find((a) => a.slug === slug || a.id === slug);
  }

  public getArticleById(id: string): Article | undefined {
    return this.data.articles.find((a) => a.id === id || a.slug === id);
  }

  public addArticle(article: Article): Article {
    // 1. Add to in-memory state with deduplication
    const newKey = normalizeDbHeadline(article.title);
    const existingIdx = this.data.articles.findIndex(
      (a) => a.id === article.id || a.slug === article.slug || (newKey && normalizeDbHeadline(a.title) === newKey)
    );
    if (existingIdx >= 0) {
      this.data.articles[existingIdx] = {
        ...this.data.articles[existingIdx],
        ...article,
        id: this.data.articles[existingIdx].id, // keep canonical id
      };
    } else {
      this.data.articles.unshift(article);
    }
    this.save();

    // 2. Persist asynchronously to hosted cloud DB if available
    this.persistArticleToCloud(existingIdx >= 0 ? this.data.articles[existingIdx] : article).catch((err) => {
      console.warn("[DB Cloud Persist Warning]:", err.message);
    });

    return existingIdx >= 0 ? this.data.articles[existingIdx] : article;
  }

  private async persistArticleToCloud(article: Article) {
    if (this.cloudProvider === "supabase" && this.supabase) {
      const row = {
        id: article.id,
        slug: article.slug,
        title: article.title,
        summary: article.summary,
        content: article.content,
        category: article.category,
        source_name: article.originalSource,
        original_source: article.originalSource,
        original_url: article.originalUrl,
        image_url: article.imageUrl,
        image_alt: article.imageAlt,
        image_credit: article.imageCredit,
        published_at: article.publishedAt,
        ingested_at: article.ingestedAt,
        updated_at: article.updatedAt,
        is_breaking: article.isBreaking,
        is_pinned: article.isPinned,
        priority: article.priority,
        read_time_minutes: article.readTimeMinutes,
        views: article.views,
        likes: article.likes,
        tags: article.tags,
        teams_or_athletes: article.teamsOrAthletes,
        ai_processed: article.aiProcessed,
        status: article.status,
      };

      await this.supabase.from("articles").upsert(row, { onConflict: "id" });
    } else if (this.cloudProvider === "postgres" && this.pgPool) {
      const client = await this.pgPool.connect();
      try {
        const query = `
          INSERT INTO articles (
            id, slug, title, summary, content, category, original_source, original_url,
            image_url, image_alt, image_credit, published_at, ingested_at, updated_at,
            is_breaking, is_pinned, priority, read_time_minutes, views, likes,
            tags, teams_or_athletes, ai_processed, status
          ) VALUES (
            $1, $2, $3, $4, $5, $6, $7, $8,
            $9, $10, $11, $12, $13, $14,
            $15, $16, $17, $18, $19, $20,
            $21, $22, $23, $24
          )
          ON CONFLICT (id) DO UPDATE SET
            title = EXCLUDED.title,
            summary = EXCLUDED.summary,
            content = EXCLUDED.content,
            views = EXCLUDED.views,
            likes = EXCLUDED.likes,
            updated_at = EXCLUDED.updated_at
        `;
        await client.query(query, [
          article.id,
          article.slug,
          article.title,
          article.summary,
          article.content,
          article.category,
          article.originalSource,
          article.originalUrl,
          article.imageUrl,
          article.imageAlt,
          article.imageCredit,
          article.publishedAt,
          article.ingestedAt,
          article.updatedAt,
          article.isBreaking,
          article.isPinned,
          article.priority,
          article.readTimeMinutes,
          article.views,
          article.likes,
          JSON.stringify(article.tags),
          JSON.stringify(article.teamsOrAthletes),
          article.aiProcessed,
          article.status,
        ]);
      } finally {
        client.release();
      }
    }
  }

  public updateArticle(id: string, updates: Partial<Article>): Article | null {
    const idx = this.data.articles.findIndex((a) => a.id === id);
    if (idx === -1) return null;
    this.data.articles[idx] = {
      ...this.data.articles[idx],
      ...updates,
      updatedAt: new Date().toISOString(),
    };
    this.save();
    this.persistArticleToCloud(this.data.articles[idx]).catch(() => {});
    return this.data.articles[idx];
  }

  public deleteArticle(id: string): boolean {
    const initialLen = this.data.articles.length;
    this.data.articles = this.data.articles.filter((a) => a.id !== id);
    if (this.data.articles.length !== initialLen) {
      this.save();
      if (this.cloudProvider === "supabase" && this.supabase) {
        Promise.resolve(this.supabase.from("articles").delete().eq("id", id)).catch(() => {});
      }
      return true;
    }
    return false;
  }

  public incrementViews(id: string) {
    const article = this.data.articles.find((a) => a.id === id);
    if (article) {
      article.views = (article.views || 0) + 1;
      this.save();
    }
  }

  public incrementLikes(id: string): number {
    const article = this.data.articles.find((a) => a.id === id);
    if (article) {
      article.likes = (article.likes || 0) + 1;
      this.save();
      return article.likes;
    }
    return 0;
  }

  public getLiveMatches(): LiveMatch[] {
    return this.data.liveMatches;
  }

  public updateLiveMatches(matches: LiveMatch[]) {
    this.data.liveMatches = matches;
    this.save();
  }

  public getStandings(): Record<string, LeagueStanding[]> {
    return this.data.standings;
  }

  public getFeedSources(): FeedSource[] {
    return this.data.feedSources;
  }

  public updateFeedSource(id: string, updates: Partial<FeedSource>) {
    const src = this.data.feedSources.find((s) => s.id === id);
    if (src) {
      Object.assign(src, updates);
      this.save();
    }
  }

  public getAutomationLogs(limit = 20): AutomationLog[] {
    return (this.data.automationLogs || []).slice(0, limit);
  }

  public addAutomationLog(log: AutomationLog) {
    if (!this.data.automationLogs) this.data.automationLogs = [];
    this.data.automationLogs.unshift(log);
    if (this.data.automationLogs.length > 100) {
      this.data.automationLogs = this.data.automationLogs.slice(0, 100);
    }
    this.save();

    // Persist log to cloud
    if (this.cloudProvider === "supabase" && this.supabase) {
      Promise.resolve(
        this.supabase.from("automation_logs").insert({
          id: log.id,
          timestamp: log.timestamp,
          type: log.type,
          status: log.status,
          sources_checked: log.sourcesChecked,
          stories_found: log.storiesFound,
          stories_published: log.storiesPublished,
          stories_rejected: log.storiesRejected,
          stories_rejected_old: log.storiesRejectedOld,
          stories_rejected_duplicate: log.storiesRejectedDuplicate,
          stories_invalid_date: log.storiesInvalidDate,
          errors: log.errors,
          duration_ms: log.durationMs,
        })
      ).catch(() => {});
    }
  }

  public getTwitterSettings(): TwitterSettings {
    if (!this.data.twitterSettings) {
      this.data.twitterSettings = {
        autoTweetEnabled: process.env.TWITTER_AUTO_TWEET_ENABLED === "true",
        tweetBreakingOnly: false,
        includeHashtags: true,
        includeLink: true,
        configured: Boolean(
          (process.env.TWITTER_API_KEY && process.env.TWITTER_ACCESS_TOKEN) ||
          process.env.TWITTER_BEARER_TOKEN
        ),
      };
    }
    return this.data.twitterSettings;
  }

  public updateTwitterSettings(updates: Partial<TwitterSettings>) {
    this.data.twitterSettings = {
      ...this.getTwitterSettings(),
      ...updates,
    };
    this.save();
  }

  public getTwitterLogs(limit = 30): TwitterTweetLog[] {
    return (this.data.twitterLogs || []).slice(0, limit);
  }

  public addTwitterLog(log: TwitterTweetLog) {
    if (!this.data.twitterLogs) {
      this.data.twitterLogs = [];
    }
    this.data.twitterLogs.unshift(log);
    // Keep max 100 logs
    if (this.data.twitterLogs.length > 100) {
      this.data.twitterLogs = this.data.twitterLogs.slice(0, 100);
    }
    this.save();
  }

  public getSettings() {
    return this.data.settings;
  }

  public getLastSuccessfulSync(): string | null {
    if (this.data.settings.lastSuccessfulRun) {
      return this.data.settings.lastSuccessfulRun;
    }
    const successfulLog = this.data.automationLogs?.find(
      (l) => l.status === "success" || (l.storiesPublished && l.storiesPublished > 0)
    );
    return successfulLog ? successfulLog.timestamp : this.data.settings.lastAutomationRun;
  }

  public updateSettings(updates: Partial<DatabaseSchema["settings"]>) {
    this.data.settings = { ...this.data.settings, ...updates };
    this.save();
  }

  public getCloudProvider(): string {
    return this.cloudProvider;
  }
}

export const db = new PersistentDatabase();
