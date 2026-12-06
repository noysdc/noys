# NOYS Core Worker — noysdc-ir-core

Dedicated Worker for the private NOYS admin area and first-party analytics API. It is independent from PersianPod and Ghotbnama.

## Current state
- Source, admin assets, and initial D1 migration are prepared in this folder.
- Cloudflare Worker name: `noysdc-ir-core`.
- D1 database: `noys-core-db` (database ID is already configured in `wrangler.jsonc`).
- The Worker must still be deployed and tested on its `workers.dev` address; no production route should be configured until authentication and staging tests pass.

## Cloudflare bindings and secrets
D1 binding: `DB` → `noys-core-db`

Required Worker Secrets:
- `ADMIN_PIN`: the owner's fixed 8-digit PIN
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
