# Google Search Console — NOYS

This repository already contains:
- A sitemap generator at `/sitemap.xml`.
- A `robots.txt` file that allows public pages and advertises the sitemap.
- A configurable Google ownership meta tag in `_includes/head.html`, controlled by `google_site_verification` in `_config.yml`.

## Owner-side setup still required

Search Console is tied to the Google account that owns the property, so it cannot be connected or inspected from GitHub alone.

1. Open Google Search Console and add a **Domain** property: `noysdc.ir`.
2. Copy the TXT verification value Google provides.
3. In Cloudflare DNS for `noysdc.ir`, add a TXT record at the root (`@`) with that exact value. TXT records are not proxied.
4. Return to Search Console and verify ownership.
5. Open **Sitemaps** and submit `https://noysdc.ir/sitemap.xml`.
6. Review **Pages / Indexing**, **Sitemaps**, and **Core Web Vitals** after Google has processed the property.

Do not commit a verification token to a public repository unless the chosen verification method explicitly requires a public HTML meta tag. For the DNS method, the token belongs only in the Cloudflare DNS record.

## Current verification boundary

The public site and several article URLs are discoverable through public search results, but that does not replace the account-level Search Console reports. The owner must complete DNS verification and share the resulting status or screenshots before this checklist can be marked complete.
