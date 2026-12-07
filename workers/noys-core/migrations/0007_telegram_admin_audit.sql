-- NOYS Core D1 — private Telegram administration audit trail.
-- Additive only: records command and moderation metadata without storing message bodies,
-- raw IP addresses, bot tokens, webhook secrets, or other credentials.
CREATE TABLE IF NOT EXISTS telegram_admin_audit (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  update_id INTEGER UNIQUE,
  action TEXT NOT NULL,
  actor_user_id TEXT,
  chat_id TEXT,
  target_type TEXT,
  target_id TEXT,
  outcome TEXT NOT NULL DEFAULT 'ok',
  details_json TEXT,
  created_at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_telegram_admin_audit_created
  ON telegram_admin_audit(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_telegram_admin_audit_action_created
  ON telegram_admin_audit(action, created_at DESC);
