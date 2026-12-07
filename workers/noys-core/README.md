# NOYS Core Worker — noysdc-ir-core

Cloudflare Worker for NOYS privacy-minimized analytics and the private administration area.

## Cloudflare setup
- Worker name: `noysdc-ir-core`
- D1 binding: `DB` → `noys-core-db`
- Worker Secrets:
  - `ADMIN_PIN`: private 8-digit admin PIN
  - `RATE_LIMIT_SECRET`: independent random secret (at least 32 random bytes)\n  - `ADS_REPORT_SECRET`: independent random secret shared only with the private NOYS podcast Telegram Worker for monthly advertising reports

Never put secret values in GitHub, source files, chat, or plaintext Worker variables.

## Database migrations
Apply migrations in order, only to the dedicated NOYS D1 database:
1. `migrations/0001_initial.sql`
2. `migrations/0002_page_views.sql`
3. `migrations/0003_analytics_rate_limits.sql`

Apply migration 0003 before deploying the updated Worker. It adds only a hashed-IP rate-limit table and does not alter or delete existing analytics records.

## Implemented analytics
- `POST /api/v1/analytics/page-view`: accepts privacy-minimized page views from the exact origin `https://noysdc.ir`.
- `OPTIONS /api/v1/analytics/page-view`: CORS preflight.
- `POST /api/v1/analytics/event`: accepts the allowlisted `audio_play`, `audio_progress`, `search_used`, `ad_impression`, and `ad_click` events from the NOYS website.
- `OPTIONS /api/v1/analytics/event`: CORS preflight.
- Event visitor/session identifiers are HMAC-hashed. The collector stores no raw search query, audio URL, IP address, or user-agent.
- Event payloads are size-limited (4 KiB), field-validated, and metadata-allowlisted. Event requests are limited to 90/minute and page views to 180/minute per HMAC-hashed IP; the raw IP is not stored.
- The floating podcast player records one start per playback instance, active listening in 30-second increments, and progress milestones at 25/50/75/90/100%. The listening-time total is an estimate of active playback time, not proof that the audio was heard attentively.
- Search tracking records the number of results and a coarse query-length bucket only; it never sends or stores the search phrase.
- Page-view records contain timestamp, HMAC-hashed visitor/session identifiers, pathname, referrer hostname, and UTM labels (`utm_source`, `utm_medium`, `utm_campaign`).
- Standard UTM campaign-link templates for Telegram, Substack, Threads, and Instagram are maintained in `docs/analytics/utm-links.md`. Google organic traffic is identified through referrer data and Search Console, not manually tagged.
- Raw IP addresses, full referrer URLs, full query strings, and user-agent strings are not stored.
- The website keeps its random anonymous visitor identifier in local storage for up to 365 days; its session identifier is separate and has a 12-hour expiry.
- The authenticated overview API provides totals, distinct visitor hashes, daily counts, top paths, and traffic sources for 7/30/90/365-day ranges.
- Advertising events are counted separately from page views. The authenticated advertising report provides impression/click totals, CTR, campaign and placement breakdowns, and daily trends for 7/30/90/365-day ranges.
- The overview CSV includes page-view, podcast/search, and advertising summaries when their respective reports are available; the advertising CSV includes totals and campaign/placement/day breakdowns.
- Legacy `/podcasts/%` paths are excluded from the current NOYS overview.

## Admin routes
- `GET /admin/login/`: login page
- `POST /admin/api/login`: validates PIN and creates a D1-backed session
- `POST /admin/api/logout`: revokes current session
- `GET /admin/api/me`: session status
- `GET /admin/api/analytics/overview?range=30`: authenticated page-view analytics overview
- `GET /admin/api/analytics/podcast?range=30`: authenticated audio starts, unique listeners, active listening seconds, listening milestones, top episodes, and search totals
- `GET /admin/api/analytics/ads?range=30`: authenticated advertising impressions, clicks, CTR, campaign/placement breakdowns, and daily trends\n- `GET /admin/api/analytics/ads-monthly?month=YYYY-MM`: authenticated calendar-month advertiser report\n- `GET /admin/api/analytics/ads-monthly-export?month=YYYY-MM`: authenticated monthly advertiser CSV download\n- `GET /api/v1/internal/ads/monthly?month=YYYY-MM`: private monthly report endpoint for the owner-only Telegram bot; requires `Authorization: Bearer <ADS_REPORT_SECRET>`
- `GET /admin/api/analytics/export?range=30`: authenticated direct CSV download combining page views, podcast/search, and advertising summaries where available
- `GET /admin/api/analytics/ads-export?range=30`: authenticated direct CSV download for advertising totals and campaign/placement/day breakdowns
- `GET /admin/`: live analytics dashboard
- `GET /admin/ads/`: advertising performance dashboard

## Still pending
- Campaign creation, editing, and persistent campaign management are not yet implemented in the Worker admin UI; campaign configuration remains in the site's `_ads/` files.
- Telegram notifications and scheduled reports are not yet implemented.
- Google Search Console property access for `sc-domain:noysdc.ir` is confirmed through the connected Search Console reporting account. Search performance can be queried; sitemap/index coverage still requires a separate status review.
- Advertising campaign editing, impression/click collection, and campaign persistence are not yet implemented.

## Deployment and security
Test on the `workers.dev` address. Do not attach a production custom-domain route until staging and security tests pass. Keep secrets in Cloudflare Worker Secrets only.
