-- NOYS Core D1 — additive contact request storage.
-- Does not alter comments, analytics, ads, podcast or admin session tables.
PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS contact_requests (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  request_type TEXT NOT NULL CHECK (request_type IN (
    'topic_suggestion',
    'article_error',
    'documentary_tip',
    'collaboration',
    'general_contact'
  )),
  name TEXT NOT NULL,
  email TEXT,
  telegram TEXT,
  subject TEXT,
  message TEXT NOT NULL,
  page_path TEXT,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'reviewed', 'closed')),
  ip_hash TEXT NOT NULL,
  content_hash TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  telegram_notified INTEGER NOT NULL DEFAULT 0 CHECK (telegram_notified IN (0, 1))
);

CREATE INDEX IF NOT EXISTS idx_contact_requests_status_created
  ON contact_requests(status, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_contact_requests_ip_content_created
  ON contact_requests(ip_hash, content_hash, created_at);

CREATE TABLE IF NOT EXISTS contact_rate_limits (
  ip_hash TEXT PRIMARY KEY,
  window_start INTEGER NOT NULL,
  request_count INTEGER NOT NULL DEFAULT 0
);

CREATE INDEX IF NOT EXISTS idx_contact_rate_limits_window
  ON contact_rate_limits(window_start);
