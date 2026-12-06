# NOYS Core Worker

Dedicated Worker for the private NOYS admin area and first-party analytics API. It is independent from PersianPod and Ghotbnama.

## Current state
- Source and initial D1 migration are prepared.
- Not deployed; no Cloudflare Worker or D1 resource has been created by these files.
- Replace the placeholder D1 database ID in `wrangler.jsonc` only after creating the dedicated `noys-core-db`.
- Do not configure a production route until authentication and staging tests pass.

## Cloudflare bindings and secrets
D1 binding: `DB` → `noys-core-db`

Required Worker Secrets:
- `ADMIN_PIN`: the owner's fixed 8-digit PIN
- `SESSION_SECRET`: independent random secret, at least 32 random bytes
- `RATE_LIMIT_SECRET`: another independent random secret, at least 32 random bytes

Never put secret values in GitHub, source files, chat, or plaintext Worker variables.

## Initial endpoints
- `GET /admin/login/`: login page
- `POST /admin/api/login`: validates PIN and creates a D1-backed session
- `POST /admin/api/logout`: revokes current session
- `GET /admin/api/me`: session status
- Other `/admin/*` requests require a valid session before static assets are served.

## First migration
Apply `migrations/0001_initial.sql` to the dedicated D1 database before deploying the Worker.

## Planned route
After staging validation, attach the Worker to `noysdc.ir/admin*` so the public GitHub Pages site remains unchanged outside the admin path. Do not attach this route yet.
