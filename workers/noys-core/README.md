# NOYS Core Worker — noysdc-ir-core

A single-file Cloudflare Worker for the private NOYS admin area. The login page, overview page, and advertising page are embedded in `worker.js`; no separate static-assets binding is required.

## Cloudflare setup
- Worker name: `noysdc-ir-core`
- D1 binding: `DB` → `noys-core-db`
- Worker Secrets:
  - `ADMIN_PIN`: the owner's fixed 8-digit PIN
  - `RATE_LIMIT_SECRET`: independent random secret (at least 32 random bytes)

Never put secret values in GitHub, source files, chat, or plaintext Worker variables.

## Required database
Apply `migrations/0001_initial.sql` first, then `migrations/0002_page_views.sql` to the dedicated D1 database. The second migration is additive and preserves the existing `events` table.

## Routes
- `POST /api/v1/analytics/page-view`: accepts privacy-minimized page-view events from `https://persianpod.ir` only; stores HMAC identifiers, page path, referrer hostname, and UTM labels (never raw IP or full URL)
- `OPTIONS /api/v1/analytics/page-view`: CORS preflight
- `GET /admin/login/`: login page
- `POST /admin/api/login`: validates PIN and creates a D1-backed session
- `POST /admin/api/logout`: revokes current session
- `GET /admin/api/me`: session status
- `GET /admin/`: admin overview
- `GET /admin/ads/`: advertising overview

## Important current limitation
The overview and advertising pages are still design previews and do not yet display live analytics, edit campaigns, or save changes. The page-view collection endpoint is implemented but requires migration `0002_page_views.sql` and a test event before it is considered operational. Test on the `workers.dev` address first; do not attach a production custom-domain route until staging and security tests pass.
