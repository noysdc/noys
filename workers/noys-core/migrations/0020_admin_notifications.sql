-- Persistent read cursors for admin sidebar notifications.
-- Seed current maxima so historical items do not appear as new.
CREATE TABLE IF NOT EXISTS admin_notification_state (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  chat_last_seen_message_id INTEGER NOT NULL DEFAULT 0,
  request_last_seen_id INTEGER NOT NULL DEFAULT 0,
  updated_at INTEGER NOT NULL
);
INSERT OR IGNORE INTO admin_notification_state (
  id, chat_last_seen_message_id, request_last_seen_id, updated_at
)
SELECT
  1,
  COALESCE((SELECT MAX(id) FROM website_chat_messages WHERE sender='visitor'), 0),
  COALESCE((SELECT MAX(id) FROM contact_requests), 0),
  CAST(strftime('%s','now') AS INTEGER);
