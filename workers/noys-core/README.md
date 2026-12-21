# NOYS Core Worker — noysdc-ir-core

Cloudflare Worker for NOYS privacy-minimized analytics and the private administration area.

## Cloudflare setup
- Worker name: `noysdc-ir-core`
- D1 binding: `DB` → `noys-core-db`
- Worker Secrets:
  - `ADMIN_PIN`: private 8-digit admin PIN
  - `RATE_LIMIT_SECRET`: independent random secret (at least 32 random bytes)
  - `ADS_REPORT_SECRET`: independent random secret shared only with the private NOYS podcast Telegram Worker for monthly advertising reports
  - `TELEGRAM_BOT_TOKEN`: private Telegram bot token used for comment and contact notifications
  - `TELEGRAM_CHAT_ID`: private destination chat ID for comment and contact notifications
  - `COMMENTS_ACTION_SECRET`: independent random secret used to sign time-limited Telegram moderation and contact-request action buttons/links
  - `TELEGRAM_WEBHOOK_SECRET`: independent secret sent by Telegram in the webhook request header
  - `GITHUB_TOKEN`: (required for the admin dossier/series manager to create, edit, reorder, and delete series) fine-grained GitHub token restricted to `noysdc/noys` with Contents: Read and write; stored only as a Cloudflare Worker Secret
  - `GEMINI_API_KEY`: (required for AI social drafts) Google Gemini API key, stored only as a Cloudflare Worker Secret
  - `TELEGRAM_ADMIN_USER_ID`: (recommended) Telegram numeric user ID allowed to issue admin commands; chat ID is also checked
  - `TELEGRAM_CHANNEL_ID`, `TELEGRAM_GROUP_ID`: (plain Worker variables, not secrets) destination IDs for automatic announcements
  - `TELEGRAM_AUTO_PUBLISH`: (plain Worker variable, not a secret) set to `true` only after migration 0008 and destination permissions are ready
  - `GEMINI_MODEL`: (optional plain Worker variable) model name for social draft generation; defaults to `gemini-2.5-flash`

Never put secret values in GitHub, source files, chat, or plaintext Worker variables. For `GITHUB_TOKEN`, add it under Cloudflare Worker → Settings → Variables and Secrets → Add → Secret, using the exact name `GITHUB_TOKEN`; never paste the token into the repository or admin page.

## Database migrations
Apply migrations in order, only to the dedicated NOYS D1 database:
1. `migrations/0001_initial.sql`
2. `migrations/0002_page_views.sql`
3. `migrations/0003_analytics_rate_limits.sql`
4. `migrations/0004_contact_requests.sql`
5. `migrations/0005_comment_replies.sql`
6. `migrations/0006_comment_visibility.sql`
7. `migrations/0007_telegram_admin_audit.sql`
8. `migrations/0008_telegram_publications.sql`
9. `migrations/0009_contact_inbox_upgrade.sql`
10. `migrations/0010_telegram_cadence_moderation.sql`
11. `migrations/0011_distribution_queue.sql`
12. `migrations/0012_substack_drafts.sql`
13. `migrations/0013_distribution_instagram.sql`
14. `migrations/0014_distribution_discovery.sql`
15. `migrations/0015_ad_campaign_manager.sql`
16. `migrations/0016_ad_placement_scheduling.sql`
17. `migrations/0017_telegram_article_backlog.sql`

Migration 0017 is intentionally a no-op retained for migration-history compatibility. It does not promote old article baselines or enqueue the archive. Existing feed entries are recorded as baseline on a destination's first initialization; only entries discovered later are queued automatically. An owner can still publish a selected older entry manually.

Apply migration 0003 before deploying the updated Worker. It adds only a hashed-IP rate-limit table and does not alter or delete existing analytics records.

**Migration 0017 is intentionally a no-op.** It is retained only to preserve the ordered migration history. It does not change publication statuses or release old articles into the queue. The Worker also preserves the first-run baseline: existing feed entries are not auto-published; only later discoveries enter the automatic queue. If an earlier version of migration 0017 was already applied to a production database, inspect its pending article rows before enabling automatic publishing; changing the migration file does not reverse an already-applied migration.


## Comments and contact requests

- Comments are stored in the existing `comments` and `comments_rate_limits` D1 tables. Pending comments are never returned by the public comments API.
- Approved comments can be hidden and restored from the authenticated moderation panel. Hiding never deletes the comment or its reply; the reply becomes visible again when the comment is restored.
- After a comment is approved, the owner receives a separate Telegram message with a signed, time-limited reply button. The reply form only accepts replies while the original comment remains approved; replies are stored in `comments.admin_reply` and shown publicly beneath that comment. Rejected and pending comments cannot receive public replies.
- Comment submissions use a honeypot, a maximum of five submissions per IP hash per hour, and a 24-hour duplicate-content check. IP addresses are HMAC/SHA-256 hashed before storage; raw IPs are not stored.
- Telegram notifications are best-effort: a notification failure does not undo a successfully stored comment or contact request. Delivery failures are logged; contact requests also store a `telegram_notified` flag for the admin inbox.
- Contact requests are stored in `contact_requests`; per-IP limits use `contact_rate_limits`. The new migration is additive and does not modify existing analytics, advertising, podcast, comments, or admin-session rows.
- The five accepted contact types are `topic_suggestion`, `article_error`, `documentary_tip`, `collaboration`, and `general_contact`.
- Contact notifications include signed Telegram buttons to mark a request as reviewed or closed; `/feedback` lists the pending queue and provides the same actions.
- `/comments` lists pending comments with signed approve/reject buttons. Existing comment reply, hide and restore workflows remain available.
- `/start` and `/help` list the owner-only commands. `/stats`, `/top`, `/articles`, `/podcast`, `/traffic`, `/ads`, `/comments`, `/feedback`, and `/health` read the existing analytics, podcast, moderation and contact data.
- `/health` checks the D1 tables, required Telegram settings and registered webhook status. `/stats`, `/top`, `/articles`, `/podcast`, `/traffic`, and `/ads` report the last 30 days.
- Bot commands are restricted to `TELEGRAM_CHAT_ID`; when `TELEGRAM_ADMIN_USER_ID` is configured, the sender's numeric Telegram user ID must also match.
- The additive `telegram_admin_audit` table records command and moderation metadata, including actor, action, target, result and timestamp. It deliberately does not store message bodies, IP addresses or credentials. Apply migration 0007 before expecting the audit check in `/health` to pass.
- Apply migration 0004 to the existing `noys-core-db` before deploying the Worker version that accepts contact requests.
- Apply migration 0005 to the same database before deploying the Worker version that supports public replies to approved comments.
- For Telegram approve/reject links, set `COMMENTS_ACTION_SECRET` to a separate strong random secret. If it is absent, comment notifications still link to the authenticated admin moderation page, but do not contain signed action links.

## Automatic Telegram channel and group publishing

- Set TELEGRAM_AUTO_PUBLISH to true to enable scheduled publishing; it is off unless explicitly enabled.
- Set TELEGRAM_CHANNEL_ID and/or TELEGRAM_GROUP_ID to destination IDs. The bot needs channel administrator/post permission and permission to send messages in the group.
- A 15-minute Cron Trigger checks the public Jekyll Atom feed at https://noysdc.ir/feed.xml so new podcast episodes are detected promptly. The feed and parser each support up to 500 entries. This is a feed check, not a 15-minute article posting schedule. Automatic articles are limited to one per 24 hours per destination; deferred articles remain queued. New podcast episodes bypass the article interval and are announced on the next feed check.
- Manual publishing is available independently of the Cron schedule and does not require TELEGRAM_AUTO_PUBLISH=true. In the authenticated admin panel, open /admin/publishing/ and submit one canonical article URL; in the private bot, send /publish https://noysdc.ir/article/. Both paths publish only that selected feed entry to configured destinations and use the same D1 deduplication records, so already-sent articles are not sent again.
- The first successful poll for each destination records every current feed entry as a baseline without sending it, including articles. Only entries discovered on later polls are queued automatically. An owner can still manually publish one selected older article or episode. This prevents the archive from being released into the channel when publishing is first enabled.
- New entries are published oldest-first. A unique destination/feed-entry key prevents repeats. Status, retry attempts and bounded errors are stored in telegram_publications.
- Announcements include title, an excerpt, optional cover image and canonical NOYS page link. Group announcements include a discussion prompt. Episode announcements never upload audio files; they contain only the announcement and episode-page link. A one-question poll is automatically posted to the group for each new episode.
- Audio files are never uploaded to Telegram; podcast announcements link to the episode page.
- Failed sends receive exponential retry delays (15, 30, 60, 120 and 240 minutes) and a maximum of five automatic attempts. After the fifth failure the item remains failed for owner review; a manual publish can retry it. A conditional D1 update atomically claims each pending item so overlapping Cron/manual runs cannot both claim the same row. Completion updates are guarded by the claim timestamp. If Telegram accepted a message but the Worker stopped before D1 recorded success, a retry after the 15-minute stale-claim window may still cause one duplicate because Telegram does not offer an idempotency key for sendMessage/sendPhoto.
- Group moderation blocks links from everyone except the account configured in TELEGRAM_ADMIN_USER_ID and deletes duplicate messages repeated by the same user within 10 minutes. The bot must be an administrator with Delete Messages permission in the group. If TELEGRAM_ADMIN_USER_ID is unset, links from all users are blocked, including the owner.
- The private admin bot supports `/poll question | option one | option two` for an on-demand group poll. `/publish <url> force` resends a previously published article or episode to both destinations; the authenticated publishing page retains per-destination resend controls.
- The private admin bot also supports `/daily`, `/weekly` and `/monthly` for combined site, podcast, advertising, pending-comments and contact-request summaries. These are on-demand reports covering the last 24 hours, 7 days and 30 days respectively; unavailable metrics are labelled rather than inferred.
- Apply migrations 0008, 0009 and 0010 before deploying this version. Keep the trigger at */15 * * * * to detect new episodes promptly; article publication remains limited to one per 24 hours per destination. Dashboard deployments need the Cron Trigger configured separately.
- Apply migration 0011 for the shared distribution queue, 0012 for Substack drafts, and 0013 to add Instagram as a supported queue destination. Migration 0013 rebuilds only `distribution_queue` and copies all existing rows, statuses, schedules, publication links and metrics before recreating its indexes.
- Instagram captions are generated for manual copy/paste only. The shared distribution queue never publishes to Instagram, Threads or X automatically; every item remains pending until the owner reviews and approves it. The Instagram caption uses a profile-link call to action because ordinary Instagram captions do not provide clickable website links.
- The authenticated `/admin/social/` panel generates source-grounded Persian drafts with Gemini for Threads, X and Instagram. Threads series are generated as distinct narrative posts (450–490 characters including numbering and optional final link); X uses the 280 weighted-unit limit; Instagram captions use the 2,200-character limit. Each generation is one manual Gemini request; no automatic social publishing or scheduled AI generation occurs.
- The social panel reads the full article body or the articles in a dossier rather than relying only on short catalogue descriptions. It validates output length and refuses to invent details when the source is insufficient. Configure `GEMINI_API_KEY` as a Cloudflare Worker Secret before using the generator; the panel reports whether AI generation is configured.
- Migration 0015 adds persistent campaign management. Migration 0016 adds per-placement start/end dates and the individual podcast-episode placement while preserving existing campaign placements, assets and event history. The ads panel lists all seven placements in site order and supports per-campaign enable/disable and independent placement schedules.
- Apply migration 0014 to enable scheduled discovery of new entries in `/social-content.json`. The first scheduled check records the current catalogue as a baseline and deliberately does not backfill old articles or episodes. Later newly detected articles, episodes and dossiers are added as `pending` drafts for Telegram, Threads, Instagram and the newsletter; duplicate source URLs are ignored. Discovery never sends or publishes anything. Substack keeps its separate 15-day draft cadence.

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
- `GET /admin/api/telegram-webhook/setup`: authenticated webhook registration and private Telegram command-menu setup
- `GET /admin/api/analytics/overview?range=30`: authenticated page-view analytics overview
- `GET /admin/api/analytics/podcast?range=30`: authenticated audio starts, unique listeners, active listening seconds, listening milestones, top episodes, and search totals
- `GET /admin/api/analytics/ads?range=30`: authenticated advertising impressions, clicks, CTR, campaign/placement breakdowns, and daily trends
- `GET /admin/api/analytics/ads-monthly?month=YYYY-MM`: authenticated calendar-month advertiser report
- `GET /admin/api/analytics/ads-monthly-export?month=YYYY-MM`: authenticated monthly advertiser CSV download
- `GET /api/v1/internal/ads/monthly?month=YYYY-MM`: private monthly report endpoint for the owner-only Telegram bot; requires `Authorization: Bearer <ADS_REPORT_SECRET>`
- `GET /admin/api/analytics/export?range=30`: authenticated direct CSV download combining page views, podcast/search, and advertising summaries where available
- `GET /admin/api/analytics/ads-export?range=30`: authenticated direct CSV download for advertising totals and campaign/placement/day breakdowns
- `GET /admin/`: live analytics dashboard
- `GET /admin/ads/`: advertising performance dashboard and persistent campaign/placement manager
- `GET /admin/social/`: Gemini-backed social content drafting panel
- `GET /admin/api/social/content`: authenticated catalogue and AI configuration status
- `POST /admin/api/social/draft`: authenticated, source-grounded Gemini draft generation
- `GET /admin/api/ads/campaigns`: authenticated campaign and placement inventory
- `POST /admin/api/ads/campaigns`: create or update a campaign and its placement settings
- `POST /admin/api/ads/campaigns/{id}/status`: activate or pause a campaign
- `POST /admin/api/ads/placements`: update one campaign placement status and date range
- `GET /admin/publishing/`: authenticated manual Telegram publishing page
- `POST /admin/api/telegram/publish`: authenticated immediate publishing of one selected feed article; independent of the Cron schedule
- `GET /admin/content/`: content analytics dashboard
- `GET /admin/podcast/`: podcast listening analytics dashboard
- `GET /admin/sources/`: traffic-source analytics dashboard
- `GET /admin/comments/`: authenticated comment moderation queue
- `GET /admin/requests/`: authenticated contact-request inbox with pending/reviewed/closed states
- `GET /admin/api/comments?status=pending`: authenticated comment queue
- `POST /admin/api/comments/{id}`: approve or reject a pending comment, or hide/restore an approved comment
- `GET /admin/api/requests?status=pending`: authenticated contact-request queue
- `POST /admin/api/requests/{id}`: update a request to pending, reviewed, or closed
- `GET /api/v1/comments?page=/article/`: public list of approved comments for one article
- `POST /api/v1/comments`: submit a moderated comment; CORS is restricted to `https://noysdc.ir`
- `POST /api/v1/comments/action`: confirm a signed, time-limited Telegram approve/reject action or submit a signed public reply to an approved comment
- `POST /api/v1/contact`: submit one of the five public contact request types; CORS is restricted to `https://noysdc.ir`
- `GET /admin/telegram-queue/`: authenticated Telegram publication queue dashboard
- `GET /admin/api/telegram/queue`: authenticated queue counts and publication records by destination and status
- `GET /admin/manifest.webmanifest`: install manifest scoped to the private admin application
- `GET /admin/pwa-sw.js`: network-only service worker scoped to `/admin/`; it does not cache private dashboard responses

## Database backup

The manual production backup workflow reads its encryption passphrase from the GitHub Actions secret `NOYS_D1_BACKUP_PASSPHRASE`, never from a workflow-dispatch input. Before using the workflow, configure that repository secret with a strong passphrase of at least 16 characters and store it safely for restoration. The uploaded artifact contains only the encrypted SQL export; access to a public-repository artifact should still be treated as public, so the encryption passphrase must never be shared or committed.

## Admin PWA

The admin interface can be installed as a home-screen app after the Worker version containing the PWA routes is deployed.

- The manifest starts and remains scoped to `/admin/`; it does not change the public NOYS website.
- The service worker is network-only. It does not cache authenticated pages, API responses, or other private dashboard data.
- The manifest and install icons are served before the login gate so the browser can read installation metadata; the admin pages and APIs remain protected by the normal session checks.
- iPhone/iPad: open the admin login page in Safari, choose Share, then Add to Home Screen.
- Android: open the admin login page in Chrome, open the browser menu, then choose Install app or Add to Home screen (the wording depends on the browser version).

The PWA is a shortcut/installable shell for the existing web panel, not an offline dashboard. A network connection and normal admin sign-in are still required.

## Private Telegram admin commands

| Command | Function |
| --- | --- |
| `/start`, `/help` | Show the command guide |
| `/stats` | 30-day site, podcast, pending-comment and pending-request summary |
| `/top` | Five most-viewed paths |
| `/articles` | Most-viewed article paths, excluding the homepage and podcast routes |
| `/podcast` | Listening totals and top episodes |
| `/traffic` | Traffic-source breakdown |
| `/ads` | Advertising impressions, clicks, CTR and leading campaigns |
| `/publish <article-or-episode-url> [force]` | Immediately publish one selected article or episode; add `force` to resend to both destinations |
| `/poll question \| option one \| option two` | Publish a custom anonymous poll to the group (2–10 options) |
| `/comments` | Pending comment queue with approve/reject buttons |
| `/feedback` | Pending contact requests with reviewed/closed buttons |
| `/health` | D1 table checks, secret configuration and Telegram webhook status |

The setup endpoint also registers the command menu with Telegram. If command-menu registration fails, the webhook can still be active; the setup response reports `commands_configured: false` and commands remain callable by typing them.


## Still pending
- Scheduled reports are not yet implemented. Comment and contact-request notifications are sent to Telegram when `TELEGRAM_BOT_TOKEN` and `TELEGRAM_CHAT_ID` are configured.
- Google Search Console property access for `sc-domain:noysdc.ir` is confirmed through the connected Search Console reporting account. Search performance can be queried; sitemap/index coverage still requires a separate status review.

## Tests

Run the Worker checks from the repository root with Node.js 22:

```bash
node --check workers/noys-core/worker.js
node --check assets/js/noys-ad-manager.js
npm install --prefix /tmp/noys-substack-test-deps --no-save --package-lock=false --ignore-scripts jsdom
JSDOM_PATH=/tmp/noys-substack-test-deps/node_modules/jsdom/lib/api.js node --test workers/noys-core/tests/*.test.mjs
```

The test workflow runs these checks for relevant Worker changes. A successful syntax check is not a substitute for exercising authenticated flows against a staging D1 database and test Telegram destinations.

## Deployment and security

- Production uses the `noysdc-ir-core` Worker, the dedicated `noys-core-db` D1 database, and the 15-minute Cron Trigger defined in `wrangler.jsonc`.
- The repository's manual production deployment workflow verifies Cloudflare identity and D1 visibility, applies every pending migration, and then deploys the Worker. **Review all unapplied migrations before running it**, especially migration 0017 because it releases unsent article backlog rows into the Telegram queue.
- Do not run the production deployment workflow merely to test a code change. Test syntax and unit tests first; use an isolated staging database and test destinations for integration checks.
- Keep secrets in Cloudflare Worker Secrets only. Never put secret values in GitHub, source files, or plaintext Worker variables.
- The admin PWA is network-only and does not make private dashboard data available offline.
