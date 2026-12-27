-- Extend editorial boxes so editors can target every magazine page or a specific page.
-- Existing records remain homepage-only to preserve their current placement and avoid repetition.
ALTER TABLE editorial_boxes
  ADD COLUMN page_scope TEXT NOT NULL DEFAULT 'homepage'
  CHECK (page_scope IN ('homepage', 'all', 'specific'));

ALTER TABLE editorial_boxes
  ADD COLUMN page_number INTEGER NOT NULL DEFAULT 1
  CHECK (page_number BETWEEN 1 AND 10000);

CREATE INDEX IF NOT EXISTS idx_editorial_boxes_page_target
  ON editorial_boxes (enabled, page_scope, page_number, position_after, sort_order, created_at);
