-- NOYS Core D1 — intentionally retained as a no-op for migration history.
-- The first-run publisher records the existing feed as baseline instead of
-- releasing the article archive into the automatic Telegram queue.
-- New feed entries are queued normally; an owner can still publish one selected
-- archive entry manually from the authenticated publishing panel.
SELECT 1;
