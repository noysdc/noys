-- NOYS Core D1 — shared manual content distribution queue.
-- Additive only: keeps Telegram delivery logs and Substack drafts intact.
CREATE TABLE IF NOT EXISTS distribution_queue (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  source_kind TEXT NOT NULL CHECK (source_kind IN ('article', 'podcast', 'series')),
  source_url TEXT NOT NULL,
  source_title TEXT NOT NULL,
  platform TEXT NOT NULL CHECK (platform IN ('telegram', 'threads', 'x', 'substack', 'newsletter')),
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'copied', 'scheduled', 'published', 'failed')),
  content_text TEXT NOT NULL DEFAULT '',
  scheduled_at INTEGER,
  published_url TEXT,
  metrics_json TEXT NOT NULL DEFAULT '{}',
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  UNIQUE(source_url, platform)
);
CREATE INDEX IF NOT EXISTS idx_distribution_queue_status_schedule
  ON distribution_queue(status, scheduled_at, updated_at DESC);
CREATE INDEX IF NOT EXISTS idx_distribution_queue_platform_updated
  ON distribution_queue(platform, updated_at DESC);
