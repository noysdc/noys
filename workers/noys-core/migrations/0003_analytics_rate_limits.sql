-- NOYS Core D1 — analytics event rate limiting
-- Additive migration; does not alter or delete existing analytics data.
CREATE TABLE IF NOT EXISTS analytics_rate_limits (
  ip_hash TEXT PRIMARY KEY,
  window_start INTEGER NOT NULL,
  request_count INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS idx_analytics_rate_limits_window ON analytics_rate_limits(window_start);
