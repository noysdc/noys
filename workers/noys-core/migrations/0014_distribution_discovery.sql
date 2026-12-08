-- NOYS Core D1 — baseline and deduplicate automatic discovery of newly published content.
-- Discovery only creates pending drafts; it never publishes to any platform.
CREATE TABLE IF NOT EXISTS distribution_discovery_state (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  initialized INTEGER NOT NULL DEFAULT 0 CHECK (initialized IN (0, 1)),
  updated_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS distribution_discovery_items (
  source_url TEXT PRIMARY KEY,
  source_kind TEXT NOT NULL CHECK (source_kind IN ('article', 'podcast', 'series')),
  first_seen_at INTEGER NOT NULL,
  auto_queued INTEGER NOT NULL DEFAULT 0 CHECK (auto_queued IN (0, 1))
);
CREATE INDEX IF NOT EXISTS idx_distribution_discovery_kind_seen
  ON distribution_discovery_items(source_kind, first_seen_at DESC);
