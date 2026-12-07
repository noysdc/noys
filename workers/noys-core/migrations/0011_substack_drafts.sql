-- NOYS Core D1 — Substack editorial drafts.
-- Additive migration: existing analytics, comments, Telegram and admin data remain untouched.
PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS substack_drafts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  title TEXT NOT NULL,
  subtitle TEXT NOT NULL DEFAULT '',
  body_html TEXT NOT NULL DEFAULT '',
  cover_image TEXT,
  source_url TEXT UNIQUE,
  source_title TEXT,
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published', 'archived')),
  auto_generated INTEGER NOT NULL DEFAULT 0 CHECK (auto_generated IN (0, 1)),
  scheduled_for INTEGER,
  published_url TEXT,
  published_at INTEGER,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_substack_drafts_status_updated
  ON substack_drafts(status, updated_at DESC);
CREATE INDEX IF NOT EXISTS idx_substack_drafts_auto_created
  ON substack_drafts(auto_generated, created_at DESC);
