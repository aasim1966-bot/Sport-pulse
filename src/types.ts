export type SportCategory =
  | 'All'
  | 'Cricket'
  | 'Football'
  | 'American Football'
  | 'Tennis'
  | 'Baseball'
  | 'Athletics'
  | 'Basketball'
  | 'Motorsport'
  | 'Other Sports';

export interface Article {
  id: string;
  slug: string;
  title: string;
  summary: string;
  content: string;
  category: SportCategory;
  tags: string[];
  imageUrl: string;
  imageAlt: string;
  imageCredit: string;
  originalSource: string;
  originalUrl: string;
  publishedAt: string; // ISO string
  updatedAt: string;   // ISO string
  ingestedAt: string;  // ISO string
  readTimeMinutes: number;
  isBreaking: boolean;
  isPinned: boolean;
  priority: 'high' | 'medium' | 'low';
  status: 'published' | 'pending' | 'rejected';
  views: number;
  likes: number;
  teamsOrAthletes: string[];
  aiProcessed: boolean;
  tweetId?: string;
  tweetUrl?: string;
  tweetedAt?: string;
}

export interface TwitterTweetLog {
  id: string;
  articleId: string;
  articleTitle: string;
  tweetId?: string;
  tweetUrl?: string;
  tweetText: string;
  timestamp: string;
  status: 'posted' | 'intent_ready' | 'failed';
  isAutomated: boolean;
  error?: string;
}

export interface TwitterSettings {
  autoTweetEnabled: boolean;
  tweetBreakingOnly: boolean;
  includeHashtags: boolean;
  includeLink: boolean;
  configured: boolean;
  username?: string;
}

export interface LiveMatch {
  id: string;
  sport: SportCategory;
  tournament: string;
  homeTeam: string;
  awayTeam: string;
  homeScore: string;
  awayScore: string;
  status: 'LIVE' | 'UPCOMING' | 'FINISHED';
  statusDetail: string; // e.g. "78'", "Innings 2, 42.1 ov", "Q4 02:14", "Set 3", "Lap 45/53", "Top 7th"
  timeOrDate: string;
  venue: string;
  keyStat?: string;
  leaderboard?: { position: number; name: string; gap: string; team: string }[];
}

export interface LeagueStanding {
  position: number;
  team: string;
  played: number;
  won: number;
  drawn?: number;
  lost?: number;
  points?: number;
  winPct?: string;
  form?: string[];
}

export interface AutomationLog {
  id: string;
  timestamp: string;
  type: 'scheduled' | 'manual';
  status: 'success' | 'partial' | 'failed';
  sourcesChecked: number;
  storiesFound: number;
  storiesPublished: number;
  storiesRejected: number;
  storiesRejectedOld: number;
  storiesRejectedDuplicate: number;
  storiesInvalidDate: number;
  errors: string[];
  durationMs: number;
}

export interface FeedSource {
  id: string;
  name: string;
  url: string;
  category: SportCategory;
  enabled: boolean;
  lastChecked?: string;
  status: 'healthy' | 'warning' | 'error';
  lastError?: string;
}

export interface AutomationStatus {
  isRunning: boolean;
  lastRunTime: string | null;
  lastSuccessfulRun?: string | null;
  nextScheduledTime: string;
  intervalMinutes: number;
  totalStoriesProcessed: number;
  totalStoriesPublished: number;
  totalStoriesRejected: number;
  totalStoriesRejectedOld: number;
  totalStoriesRejectedDuplicate: number;
  totalStoriesInvalidDate: number;
  sources: FeedSource[];
  recentLogs: AutomationLog[];
  twitterSettings?: TwitterSettings;
  twitterLogs?: TwitterTweetLog[];
}
