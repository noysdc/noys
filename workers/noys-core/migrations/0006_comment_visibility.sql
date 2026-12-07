-- NOYS Core D1 — reversible public visibility controls for approved comments.
-- Additive only: comment content, replies, moderation state and analytics are preserved.
ALTER TABLE comments ADD COLUMN hidden_at INTEGER;
ALTER TABLE comments ADD COLUMN hidden_by TEXT;
