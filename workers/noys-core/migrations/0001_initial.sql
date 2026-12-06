-- NOYS Core D1 — initial schema
-- Apply only to the dedicated NOYS database.
PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS admin_sessions (
  token_hash TEXT PRIMARY KEY,
  created_at INTEGER NOT NULL,
  expires_at INTEGER NOT NULL,
  last_seen_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_admin_sessions_expiry ON admin_sessions(expires_at);

CREATE TABLE IF NOT EXISTS auth_attempts (
  scope TEXT NOT NULL CHECK (scope IN ('ip', 'global')),
  key_hash TEXT NOT NULL,
  window_start INTEGER NOT NULL,
  attempts INTEGER NOT NULL DEFAULT 0,
  locked_until INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (scope, key_hash)
);
CREATE INDEX IF NOT EXISTS idx_auth_attempts_lock ON auth_attempts(locked_until);

CREATE TABLE IF NOT EXISTS events (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  event_type TEXT NOT NULL CHECK (event_type IN ('audio_play', 'audio_progress', 'search_used', 'ad_impression', 'ad_click')),
  occurred_at INTEGER NOT NULL,
  content_id TEXT,
  campaign_id TEXT,
  placement TEXT,
  progress_percent INTEGER,
  result_count INTEGER,
  visitor_hash TEXT,
  session_hash TEXT,
  metadata_json TEXT
);
CREATE INDEX IF NOT EXISTS idx_events_time_type ON events(occurred_at, event_type);
CREATE INDEX IF NOT EXISTS idx_events_content_time ON events(content_id, occurred_at);
CREATE INDEX IF NOT EXISTS idx_events_campaign_time ON events(campaign_id, placement, occurred_at);
CREATE INDEX IF NOT EXISTS idx_events_visitor_time ON events(visitor_hash, occurred_at);
