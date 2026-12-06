# NOYS Core Worker — noysdc-ir-core

Cloudflare Worker for NOYS privacy-minimized analytics and the private administration area.

## Cloudflare setup
- Worker name: `noysdc-ir-core`
- D1 binding: `DB` → `noys-core-db`
- Worker Secrets:
  - `ADMIN_PIN`: private 8-digit admin PIN
  - `RATE_LIMIT_SECRET`: independent random secret (at least 32 random bytes)

Never put secret values in GitHub, source files, chat, or plaintext Worker variables.

## Database migrations
Apply migrations in order, only to the dedicated NOYS D1 database:
1. `migrations/0001_initial.sql`
2. `migrations/0002_page_views.sql`

Migration 0002 is additive and preserves the existing `events` table.

## Implemented analytics
- `POST /api/v1/analytics/page-view`: accepts privacy-minimized page views from the exact origin `https://noysdc.ir`.
- `OPTIONS /api/v1/analytics/page-view`: CORS preflight.
- Page-view records contain timestamp, HMAC-hashed visitor/session identifiers, pathname, referrer hostname, and UTM labels.
- Raw IP addresses, full referrer URLs, full query strings, and user-agent strings are not stored.
- The website keeps its random anonymous visitor identifier in local storage for up to 365 days; its session identifier is separate and has a 12-hour expiry.
- The authenticated overview API provides totals, distinct visitor hashes, daily counts, top paths, and traffic sources for 7/30/90/365-day ranges.
- Legacy `/podcasts/%` paths are excluded from the current NOYS overview.

## Admin routes
- `GET /admin/login/`: login page
- `POST /admin/api/login`: validates PIN and creates a D1-backed session
- `POST /admin/api/logout`: revokes current session
- `GET /admin/api/me`: session status
- `GET /admin/api/analytics/overview?range=30`: authenticated analytics overview
- `GET /admin/`: admin dashboard
- `GET /admin/ads/`: advertising dashboard preview

## Not implemented yet
- The `events` table is reserved for audio, search, and advertising events; those event collectors and reporting APIs are not yet implemented.
- Telegram notifications and scheduled reports are not yet implemented.
- Advertising campaign editing, impression/click collection, and campaign persistence are not yet implemented.

## Deployment and security
Test on the `workers.dev` address. Do not attach a production custom-domain route until staging and security tests pass. Keep secrets in Cloudflare Worker Secrets only.
