-- NOYS Core D1 — allow Instagram drafts in the shared distribution queue.
-- Rebuild only this queue table while preserving every existing row and metric.
-- No analytics, comments, Telegram, Substack, or admin-session tables are touched.
CREATE TABLE distribution_queue_next (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  source_kind TEXT NOT NULL CHECK (source_kind IN ('article', 'podcast', 'series')),
  source_url TEXT NOT NULL,
  source_title TEXT NOT NULL,
  platform TEXT NOT NULL CHECK (platform IN ('telegram', 'threads', 'x', 'instagram', 'substack', 'newsletter')),
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'copied', 'scheduled', 'published', 'failed')),
  content_text TEXT NOT NULL DEFAULT '',
  scheduled_at INTEGER,
  published_url TEXT,
  metrics_json TEXT NOT NULL DEFAULT '{}',
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  UNIQUE(source_url, platform)
);
INSERT INTO distribution_queue_next
  (id,source_kind,source_url,source_title,platform,status,content_text,scheduled_at,published_url,metrics_json,created_at,updated_at)
SELECT
  id,source_kind,source_url,source_title,platform,status,content_text,scheduled_at,published_url,metrics_json,created_at,updated_at
FROM distribution_queue;
DROP TABLE distribution_queue;
ALTER TABLE distribution_queue_next RENAME TO distribution_queue;
CREATE INDEX idx_distribution_queue_status_schedule
  ON distribution_queue(status, scheduled_at, updated_at DESC);
CREATE INDEX idx_distribution_queue_platform_updated
  ON distribution_queue(platform, updated_at DESC);
