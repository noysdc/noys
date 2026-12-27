CREATE TABLE IF NOT EXISTS editorial_boxes (
  id TEXT PRIMARY KEY,
  box_type TEXT NOT NULL CHECK (box_type IN ('question','short_note')),
  title TEXT NOT NULL,
  body TEXT NOT NULL DEFAULT '',
  placement TEXT NOT NULL DEFAULT 'homepage_feed' CHECK (placement IN ('homepage_feed')),
  position_after INTEGER NOT NULL CHECK (position_after BETWEEN 1 AND 12),
  sort_order INTEGER NOT NULL DEFAULT 0,
  enabled INTEGER NOT NULL DEFAULT 1 CHECK (enabled IN (0,1)),
  links_json TEXT NOT NULL DEFAULT '[]',
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_editorial_boxes_public_order ON editorial_boxes (enabled, placement, position_after, sort_order, created_at);
