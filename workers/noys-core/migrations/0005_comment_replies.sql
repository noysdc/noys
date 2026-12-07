-- NOYS Core D1 — public admin replies to approved comments.
-- Additive migration; does not change existing comment status or content.
ALTER TABLE comments ADD COLUMN admin_reply TEXT;
ALTER TABLE comments ADD COLUMN admin_replied_at INTEGER;
ALTER TABLE comments ADD COLUMN admin_replied_by TEXT;
