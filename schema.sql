-- Sports Pulse Production Database Schema
-- Compatible with Supabase / PostgreSQL

-- 1. Articles Table
CREATE TABLE IF NOT EXISTS articles (
  id TEXT PRIMARY KEY,
  slug TEXT UNIQUE NOT NULL,
  title TEXT NOT NULL,
  summary TEXT,
  content TEXT NOT NULL,
  category TEXT NOT NULL,
  subcategory TEXT,
  source_name TEXT NOT NULL,
  source_id TEXT,
  original_url TEXT NOT NULL,
  image_url TEXT,
  image_caption TEXT,
  image_alt TEXT,
  image_credit TEXT,
  original_source TEXT,
  author TEXT,
  published_at TIMESTAMPTZ NOT NULL,
  ingested_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  is_breaking BOOLEAN DEFAULT FALSE,
  is_pinned BOOLEAN DEFAULT FALSE,
  priority TEXT DEFAULT 'medium',
  read_time_minutes INT DEFAULT 3,
  views INT DEFAULT 0,
  likes INT DEFAULT 0,
  key_takeaways JSONB DEFAULT '[]'::jsonb,
  tags JSONB DEFAULT '[]'::jsonb,
  teams_or_athletes JSONB DEFAULT '[]'::jsonb,
  ai_processed BOOLEAN DEFAULT TRUE,
  status TEXT DEFAULT 'published'
);

CREATE INDEX IF NOT EXISTS idx_articles_published_at ON articles (published_at DESC);
CREATE INDEX IF NOT EXISTS idx_articles_category ON articles (category);
CREATE INDEX IF NOT EXISTS idx_articles_slug ON articles (slug);
CREATE INDEX IF NOT EXISTS idx_articles_status ON articles (status);

-- 2. Feed Sources Table
CREATE TABLE IF NOT EXISTS feed_sources (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  url TEXT NOT NULL,
  category TEXT NOT NULL,
  enabled BOOLEAN DEFAULT TRUE,
  last_checked TIMESTAMPTZ,
  status TEXT DEFAULT 'healthy',
  last_error TEXT
);

-- 3. Live Matches Table
CREATE TABLE IF NOT EXISTS live_matches (
  id TEXT PRIMARY KEY,
  sport TEXT NOT NULL,
  tournament TEXT NOT NULL,
  home_team TEXT NOT NULL,
  away_team TEXT NOT NULL,
  home_score TEXT,
  away_score TEXT,
  status TEXT NOT NULL,
  status_detail TEXT,
  time_or_date TEXT,
  venue TEXT,
  key_stat TEXT,
  leaderboard JSONB,
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 4. Standings Table
CREATE TABLE IF NOT EXISTS standings (
  league_name TEXT PRIMARY KEY,
  data JSONB NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 5. Automation Logs Table
CREATE TABLE IF NOT EXISTS automation_logs (
  id TEXT PRIMARY KEY,
  timestamp TIMESTAMPTZ NOT NULL,
  type TEXT NOT NULL,
  status TEXT NOT NULL,
  sources_checked INT DEFAULT 0,
  stories_found INT DEFAULT 0,
  stories_published INT DEFAULT 0,
  stories_rejected INT DEFAULT 0,
  stories_rejected_old INT DEFAULT 0,
  stories_rejected_duplicate INT DEFAULT 0,
  stories_invalid_date INT DEFAULT 0,
  errors JSONB DEFAULT '[]'::jsonb,
  duration_ms INT DEFAULT 0
);

CREATE INDEX IF NOT EXISTS idx_automation_logs_timestamp ON automation_logs (timestamp DESC);

-- 6. Settings Table
CREATE TABLE IF NOT EXISTS settings (
  key TEXT PRIMARY KEY,
  value JSONB NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT NOW()
);
