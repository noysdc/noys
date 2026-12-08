PRAGMA foreign_keys = ON;

-- Rebuild only the placement table to add the legacy podcast-page slot and
-- per-placement scheduling. Existing campaign and asset records are preserved.
ALTER TABLE ad_campaign_placements RENAME TO ad_campaign_placements_old;

CREATE TABLE ad_campaign_placements (
 campaign_id TEXT NOT NULL REFERENCES ad_campaigns(campaign_id) ON DELETE CASCADE,
 placement_id TEXT NOT NULL CHECK(placement_id IN(
  'homepage-feed','article-middle','article-after','podcast-directory',
  'podcast-page','case-page','footer-banner'
 )),
 enabled INTEGER NOT NULL DEFAULT 0 CHECK(enabled IN(0,1)),
 start_date TEXT,
 end_date TEXT,
 image_url TEXT,
 asset_id TEXT REFERENCES ad_assets(asset_id) ON DELETE SET NULL,
 image_alt TEXT NOT NULL DEFAULT '',
 updated_at INTEGER NOT NULL,
 PRIMARY KEY(campaign_id,placement_id),
 CHECK(start_date IS NULL OR length(start_date)=10),
 CHECK(end_date IS NULL OR length(end_date)=10)
);

INSERT INTO ad_campaign_placements(
 campaign_id,placement_id,enabled,start_date,end_date,image_url,asset_id,image_alt,updated_at
)
SELECT campaign_id,placement_id,enabled,NULL,NULL,image_url,asset_id,image_alt,updated_at
FROM ad_campaign_placements_old;

DROP TABLE ad_campaign_placements_old;

CREATE INDEX IF NOT EXISTS idx_ad_placements_enabled
 ON ad_campaign_placements(placement_id,enabled);

-- Make every known position visible in existing campaigns, initially disabled.
INSERT OR IGNORE INTO ad_campaign_placements(
 campaign_id,placement_id,enabled,start_date,end_date,image_url,asset_id,image_alt,updated_at
)
SELECT campaign_id,'podcast-page',0,NULL,NULL,NULL,NULL,'',unixepoch()
FROM ad_campaigns;
