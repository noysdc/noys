-- NOYS Core D1 — Telegram channel/group publication deduplication and delivery log.
-- Additive only: does not modify existing analytics, comments, contacts, or admin records.
CREATE TABLE IF NOT EXISTS telegram_publications (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  destination_id TEXT NOT NULL,
  destination_type TEXT NOT NULL CHECK (destination_type IN ('channel', 'group')),
  entry_key TEXT NOT NULL,
  entry_url TEXT NOT NULL,
  entry_title TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('baseline', 'pending', 'sending', 'sent', 'failed')),
  attempts INTEGER NOT NULL DEFAULT 0,
  last_error TEXT,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  sent_at INTEGER,
  UNIQUE(destination_id, entry_key)
);
CREATE INDEX IF NOT EXISTS idx_telegram_publications_status_updated ON telegram_publications(status, updated_at DESC);
CREATE INDEX IF NOT EXISTS idx_telegram_publications_destination_sent ON telegram_publications(destination_id, sent_at DESC);
