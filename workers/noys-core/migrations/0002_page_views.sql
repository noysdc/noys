-- NOYS Core D1 — privacy-first page-view analytics
-- Additive migration: preserves the existing events table and its data.
PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS page_views (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  occurred_at INTEGER NOT NULL,
  visitor_hash TEXT NOT NULL,
  session_hash TEXT NOT NULL,
  path TEXT NOT NULL,
  referrer_host TEXT,
  utm_source TEXT,
  utm_medium TEXT,
  utm_campaign TEXT
);

CREATE INDEX IF NOT EXISTS idx_page_views_time ON page_views(occurred_at);
CREATE INDEX IF NOT EXISTS idx_page_views_path_time ON page_views(path, occurred_at);
CREATE INDEX IF NOT EXISTS idx_page_views_visitor_time ON page_views(visitor_hash, occurred_at);
CREATE INDEX IF NOT EXISTS idx_page_views_source_time ON page_views(utm_source, occurred_at);
