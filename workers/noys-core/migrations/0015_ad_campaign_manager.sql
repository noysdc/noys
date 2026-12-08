PRAGMA foreign_keys = ON;
CREATE TABLE IF NOT EXISTS ad_campaigns (
 campaign_id TEXT PRIMARY KEY, advertiser TEXT NOT NULL, label TEXT NOT NULL DEFAULT 'تبلیغ', eyebrow TEXT NOT NULL DEFAULT '',
 title TEXT NOT NULL, description TEXT NOT NULL DEFAULT '', cta TEXT NOT NULL DEFAULT '', target_url TEXT NOT NULL,
 active INTEGER NOT NULL DEFAULT 0 CHECK(active IN(0,1)), priority INTEGER NOT NULL DEFAULT 10, start_date TEXT, end_date TEXT,
 total_impression_cap INTEGER, daily_impression_cap INTEGER, notes TEXT NOT NULL DEFAULT '',
 created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_ad_campaigns_active_priority ON ad_campaigns(active,priority DESC);
CREATE TABLE IF NOT EXISTS ad_assets (
 asset_id TEXT PRIMARY KEY, campaign_id TEXT NOT NULL REFERENCES ad_campaigns(campaign_id) ON DELETE CASCADE,
 mime_type TEXT NOT NULL CHECK(mime_type IN('image/jpeg','image/png','image/webp','image/gif')),
 data_base64 TEXT NOT NULL, byte_size INTEGER NOT NULL, created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_ad_assets_campaign ON ad_assets(campaign_id);
CREATE TABLE IF NOT EXISTS ad_campaign_placements (
 campaign_id TEXT NOT NULL REFERENCES ad_campaigns(campaign_id) ON DELETE CASCADE,
 placement_id TEXT NOT NULL CHECK(placement_id IN('homepage-feed','article-middle','article-after','podcast-directory','case-page','footer-banner')),
 enabled INTEGER NOT NULL DEFAULT 0 CHECK(enabled IN(0,1)), image_url TEXT, asset_id TEXT REFERENCES ad_assets(asset_id) ON DELETE SET NULL,
 image_alt TEXT NOT NULL DEFAULT '', updated_at INTEGER NOT NULL, PRIMARY KEY(campaign_id,placement_id)
);
CREATE INDEX IF NOT EXISTS idx_ad_placements_enabled ON ad_campaign_placements(placement_id,enabled);
CREATE TABLE IF NOT EXISTS ad_campaign_audit (
 id INTEGER PRIMARY KEY AUTOINCREMENT, campaign_id TEXT NOT NULL, action TEXT NOT NULL, occurred_at INTEGER NOT NULL, details_json TEXT NOT NULL DEFAULT '{}'
);
CREATE INDEX IF NOT EXISTS idx_ad_campaign_audit_campaign ON ad_campaign_audit(campaign_id,occurred_at DESC);
INSERT OR IGNORE INTO ad_campaigns(campaign_id,advertiser,label,eyebrow,title,description,cta,target_url,active,priority,created_at,updated_at)
VALUES('persianpod-intro','پرشین‌پاد','تبلیغ','خانه‌ی پادکست‌های فارسی','دنبال یه پادکست خوب می‌گردی؟','توی پرشین‌پاد بین کلی پادکست فارسی بگرد، موضوعی که دوست داری رو پیدا کن و پادکست بعدیت رو انتخاب کن.','بریم پرشین‌پاد','https://noysdc.ir/ads/persianpod/',1,10,unixepoch(),unixepoch());
INSERT OR IGNORE INTO ad_campaign_placements(campaign_id,placement_id,enabled,image_url,image_alt,updated_at) VALUES
('persianpod-intro','homepage-feed',1,'https://persianpod.ir/assets/img/persianpod-logo-fa-animated.svg','لوگوی پرشین‌پاد',unixepoch()),
('persianpod-intro','article-middle',1,'https://persianpod.ir/assets/img/persianpod-logo-fa-animated.svg','لوگوی پرشین‌پاد',unixepoch()),
('persianpod-intro','article-after',1,'https://persianpod.ir/assets/img/persianpod-logo-fa-animated.svg','لوگوی پرشین‌پاد',unixepoch()),
('persianpod-intro','podcast-directory',1,'https://persianpod.ir/assets/img/persianpod-logo-fa-animated.svg','لوگوی پرشین‌پاد',unixepoch());
