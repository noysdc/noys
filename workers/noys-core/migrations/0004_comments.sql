-- NOYS Core D1 — moderated article comments
-- Additive migration; existing analytics and admin records are untouched.
PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS comments (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  page_path TEXT NOT NULL,
  author_name TEXT NOT NULL,
  body TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  content_hash TEXT NOT NULL,
  ip_hash TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  moderated_at INTEGER,
  moderated_by TEXT
);

CREATE INDEX IF NOT EXISTS idx_comments_page_status_time
  ON comments(page_path, status, created_at);
CREATE INDEX IF NOT EXISTS idx_comments_status_time
  ON comments(status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_comments_duplicate
  ON comments(content_hash, ip_hash, created_at);

CREATE TABLE IF NOT EXISTS comments_rate_limits (
  ip_hash TEXT PRIMARY KEY,
  window_start INTEGER NOT NULL,
  request_count INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS idx_comments_rate_limits_window
  ON comments_rate_limits(window_start);
