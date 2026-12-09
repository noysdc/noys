-- NOYS Core D1 — release the existing article archive into the Telegram cadence.
-- Only unsent article baseline rows are promoted. Already-sent entries stay sent;
-- podcast baseline rows stay protected from bulk publication.
UPDATE telegram_publications
SET status = 'pending', updated_at = unixepoch()
WHERE status = 'baseline' AND entry_kind = 'article';
