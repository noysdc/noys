-- NOYS Core D1 — isolated website live chat storage.
CREATE TABLE IF NOT EXISTS website_chat_sessions (
 id INTEGER PRIMARY KEY AUTOINCREMENT, token_hash TEXT NOT NULL UNIQUE, name TEXT NOT NULL,
 status TEXT NOT NULL DEFAULT 'open' CHECK(status IN ('open','closed')),
 created_at INTEGER NOT NULL,last_seen_at INTEGER NOT NULL,ip_hash TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_website_chat_sessions_status_seen ON website_chat_sessions(status,last_seen_at DESC);
CREATE TABLE IF NOT EXISTS website_chat_messages (
 id INTEGER PRIMARY KEY AUTOINCREMENT,session_id INTEGER NOT NULL REFERENCES website_chat_sessions(id) ON DELETE CASCADE,
 sender TEXT NOT NULL CHECK(sender IN ('visitor','admin')),body TEXT NOT NULL,created_at INTEGER NOT NULL,
 telegram_notified INTEGER NOT NULL DEFAULT 1 CHECK(telegram_notified IN (0,1)),telegram_update_id INTEGER UNIQUE
);
CREATE INDEX IF NOT EXISTS idx_website_chat_messages_session_id ON website_chat_messages(session_id,id);
CREATE TABLE IF NOT EXISTS website_chat_rate_limits (ip_hash TEXT PRIMARY KEY,window_start INTEGER NOT NULL,request_count INTEGER NOT NULL DEFAULT 0);
