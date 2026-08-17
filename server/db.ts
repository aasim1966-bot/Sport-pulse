import fs from "fs";
import path from "path";
import type { Article, LiveMatch, LeagueStanding, AutomationLog, FeedSource, SportCategory } from "../src/types.js";

const DATA_DIR = path.join(process.cwd(), "data");
const DB_FILE = path.join(DATA_DIR, "sports_db.json");

export interface DatabaseSchema {
  articles: Article[];
  liveMatches: LiveMatch[];
  standings: Record<string, LeagueStanding[]>;
  feedSources: FeedSource[];
  automationLogs: AutomationLog[];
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

class Database {
  private data: DatabaseSchema;

  constructor() {
    this.ensureDataDir();
    this.data = this.load();
  }

  private ensureDataDir() {
    if (!fs.existsSync(DATA_DIR)) {
      try {
        fs.mkdirSync(DATA_DIR, { recursive: true });
      } catch (e) {
        console.error("Failed to create data dir:", e);
      }
    }
  }

  private load(): DatabaseSchema {
    try {
      if (fs.existsSync(DB_FILE)) {
        const raw = fs.readFileSync(DB_FILE, "utf-8");
        const parsed = JSON.parse(raw);
        return {
          articles: parsed.articles || INITIAL_ARTICLES,
          liveMatches: parsed.liveMatches || INITIAL_MATCHES,
          standings: parsed.standings || INITIAL_STANDINGS,
          feedSources: parsed.feedSources || DEFAULT_SOURCES,
          automationLogs: parsed.automationLogs || [],
          settings: parsed.settings || {
            automationIntervalMinutes: 15,
            lastAutomationRun: new Date().toISOString(),
            nextAutomationRun: new Date(Date.now() + 15 * 60 * 1000).toISOString(),
            totalIngested: INITIAL_ARTICLES.length,
            totalPublished: INITIAL_ARTICLES.length,
            totalRejected: 0,
            totalStoriesRejectedOld: 0,
            totalStoriesRejectedDuplicate: 0,
            totalStoriesInvalidDate: 0,
          },
        };
      }
    } catch (err) {
      console.error("[DB load error, initializing fresh defaults]:", err);
    }

    const initial: DatabaseSchema = {
      articles: INITIAL_ARTICLES,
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
          storiesFound: INITIAL_ARTICLES.length,
          storiesPublished: INITIAL_ARTICLES.length,
          storiesRejected: 0,
          storiesRejectedOld: 0,
          storiesRejectedDuplicate: 0,
          storiesInvalidDate: 0,
          errors: [],
          durationMs: 1420,
        },
      ],
      settings: {
        automationIntervalMinutes: 15,
        lastAutomationRun: new Date().toISOString(),
        nextAutomationRun: new Date(Date.now() + 15 * 60 * 1000).toISOString(),
        totalIngested: INITIAL_ARTICLES.length,
        totalPublished: INITIAL_ARTICLES.length,
        totalRejected: 0,
        totalStoriesRejectedOld: 0,
        totalStoriesRejectedDuplicate: 0,
        totalStoriesInvalidDate: 0,
      },
    };

    this.saveDirect(initial);
    return initial;
  }

  public save() {
    // Keep DB clean: delete articles older than 48 hours to prevent infinite growth
    // (We use 48h here to have a slight buffer, while getArticles returns 24h)
    const PRUNE_THRESHOLD_MS = 48 * 60 * 60 * 1000;
    const now = Date.now();
    this.data.articles = this.data.articles.filter(
      (a) => now - new Date(a.publishedAt).getTime() <= PRUNE_THRESHOLD_MS
    );
    this.saveDirect(this.data);
  }

  private saveDirect(data: DatabaseSchema) {
    try {
      this.ensureDataDir();
      const tmpFile = `${DB_FILE}.tmp`;
      fs.writeFileSync(tmpFile, JSON.stringify(data, null, 2), "utf-8");
      fs.renameSync(tmpFile, DB_FILE);
    } catch (err) {
      console.error("[DB save error]:", err);
      try {
        fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2), "utf-8");
      } catch (fallbackErr) {
        console.error("[DB direct fallback write error]:", fallbackErr);
      }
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

    // HARD CUTOFF: Never return stories older than 24 hours
    const STALE_THRESHOLD_MS = 24 * 60 * 60 * 1000;
    const now = Date.now();
    result = result.filter(a => now - new Date(a.publishedAt).getTime() <= STALE_THRESHOLD_MS);

    if (filter?.status) {
      result = result.filter((a) => a.status === filter.status);
    } else {
      // Default to published articles for standard visitors
      result = result.filter((a) => a.status === "published");
    }

    if (filter?.category && filter.category !== "All") {
      result = result.filter((a) => a.category.toLowerCase() === filter.category!.toLowerCase());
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

    if (filter?.limit && filter.limit > 0) {
      result = result.slice(0, filter.limit);
    }

    return result;
  }

  public getArticleBySlug(slug: string): Article | undefined {
    return this.data.articles.find((a) => a.slug === slug || a.id === slug);
  }

  public addArticle(article: Article): Article {
    this.data.articles.unshift(article);
    this.save();
    return article;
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
    return this.data.articles[idx];
  }

  public deleteArticle(id: string): boolean {
    const initialLen = this.data.articles.length;
    this.data.articles = this.data.articles.filter((a) => a.id !== id);
    if (this.data.articles.length !== initialLen) {
      this.save();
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
    // Keep max 100 logs
    if (this.data.automationLogs.length > 100) {
      this.data.automationLogs = this.data.automationLogs.slice(0, 100);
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
}

export const db = new Database();
