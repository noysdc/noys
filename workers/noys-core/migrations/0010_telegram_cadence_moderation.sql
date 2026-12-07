-- NOYS Core D1 — Telegram publishing cadence, episode polls and group moderation.
-- Additive migration: preserves all existing publication and admin records.
ALTER TABLE telegram_publications ADD COLUMN entry_kind TEXT NOT NULL DEFAULT 'unknown'
  CHECK (entry_kind IN ('article', 'podcast', 'unknown'));
ALTER TABLE telegram_publications ADD COLUMN poll_sent_at INTEGER;
CREATE INDEX IF NOT EXISTS idx_telegram_publications_kind_sent
  ON telegram_publications(destination_id, entry_kind, status, sent_at DESC);

CREATE TABLE IF NOT EXISTS telegram_group_moderation (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  chat_id TEXT NOT NULL,
  user_id TEXT NOT NULL,
  content_hash TEXT NOT NULL,
  created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_telegram_group_moderation_duplicate
  ON telegram_group_moderation(chat_id, user_id, content_hash, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_telegram_group_moderation_created
  ON telegram_group_moderation(created_at);
