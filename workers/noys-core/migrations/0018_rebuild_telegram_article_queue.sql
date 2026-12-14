-- Rebuild the two Telegram article ledgers after destination-ID normalization.
-- Keep only the canonical group ledger, preserving all other tables and podcast rows.
-- The operator has an explicit backup and has accepted re-publication of these articles.

DELETE FROM telegram_publications
WHERE destination_type = 'group'
  AND destination_id <> TRIM(destination_id)
  AND TRIM(destination_id) = '-1005754922105'
  AND EXISTS (
    SELECT 1
    FROM telegram_publications AS canonical
    WHERE canonical.destination_id = TRIM(telegram_publications.destination_id)
      AND canonical.destination_type = 'group'
      AND canonical.entry_key = telegram_publications.entry_key
  );

-- If any padded group row has no canonical counterpart, normalize it rather than
-- discarding its delivery history.
UPDATE telegram_publications
SET destination_id = TRIM(destination_id),
    updated_at = unixepoch()
WHERE destination_type = 'group'
  AND destination_id <> TRIM(destination_id)
  AND TRIM(destination_id) = '-1005754922105';

-- Requeue the known article archive in both canonical destination ledgers.
-- Sent history is intentionally reset because the owner approved replay.
UPDATE telegram_publications
SET status = 'pending',
    attempts = 0,
    last_error = NULL,
    sent_at = NULL,
    entry_kind = 'article',
    updated_at = unixepoch()
WHERE destination_id IN ('-1003988499957', '-1005754922105')
  AND (
    (destination_id = '-1003988499957' AND destination_type = 'channel')
    OR
    (destination_id = '-1005754922105' AND destination_type = 'group')
  )
  AND entry_key IN (
    'https://noysdc.ir/global-organ-trade',
    'https://noysdc.ir/goat-days-book',
    'https://noysdc.ir/gulf-visa-trade',
    'https://noysdc.ir/gurkhas-in-iraq-and-afghanistan',
    'https://noysdc.ir/kafala-system-history',
    'https://noysdc.ir/kerala-gulf-migration',
    'https://noysdc.ir/malayalam-hindi-dravidian-indo-european',
    'https://noysdc.ir/najeeb-muhammad',
    'https://noysdc.ir/red-zone-five-bloody-years-baghdad',
    'https://noysdc.ir/saudi-detention-centres'
  );
