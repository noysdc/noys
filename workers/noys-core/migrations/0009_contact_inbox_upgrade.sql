-- NOYS Core D1 — unified contact inbox upgrade.
-- Rebuild only contact_requests while preserving every existing request and rate-limit record.
PRAGMA foreign_keys = OFF;
BEGIN TRANSACTION;

ALTER TABLE contact_requests RENAME TO contact_requests_legacy;

CREATE TABLE contact_requests (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  request_type TEXT NOT NULL CHECK (request_type IN (
    'topic_suggestion',
    'article_error',
    'documentary_tip',
    'collaboration',
    'general_contact'
  )),
  topic TEXT,
  name TEXT NOT NULL,
  email TEXT,
  telegram TEXT,
  subject TEXT,
  message TEXT NOT NULL,
  page_path TEXT,
  metadata_json TEXT,
  admin_note TEXT,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'in_progress', 'answered', 'archived')),
  ip_hash TEXT NOT NULL,
  content_hash TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  telegram_notified INTEGER NOT NULL DEFAULT 0 CHECK (telegram_notified IN (0, 1))
);

INSERT INTO contact_requests (
  id, request_type, topic, name, email, telegram, subject, message, page_path,
  metadata_json, admin_note, status, ip_hash, content_hash, created_at, telegram_notified
)
SELECT
  id, request_type, NULL, name, email, telegram, subject, message, page_path,
  NULL, NULL,
  CASE status WHEN 'reviewed' THEN 'in_progress' WHEN 'closed' THEN 'archived' ELSE 'pending' END,
  ip_hash, content_hash, created_at, telegram_notified
FROM contact_requests_legacy;

DROP TABLE contact_requests_legacy;

CREATE INDEX idx_contact_requests_status_created
  ON contact_requests(status, created_at DESC);
CREATE INDEX idx_contact_requests_type_status_created
  ON contact_requests(request_type, status, created_at DESC);
CREATE INDEX idx_contact_requests_ip_content_created
  ON contact_requests(ip_hash, content_hash, created_at);

COMMIT;
PRAGMA foreign_keys = ON;
