# NOYS Podcast Feed Worker

این Worker فقط فید پادکست NOYS را از RSS فعلی Rabt می‌خواند و فایل‌های همراه اپیزود را از همین مخزن اصلی NOYS دریافت می‌کند.

## مسیرها

- `GET /noys/rabt-feed.xml` — فید Rabt با metadata مربوط به Podcasting 2.0
- `GET /noys/transcripts/{episode}.txt` — نسخهٔ متن سادهٔ فایل Markdown
- `GET /noys/rabt-chapters/{episode}.json` — چپترهای استاندارد Podcasting 2.0
- `GET /noys/subtitles/{episode}.srt` — زیرنویس SRT

## پیکربندی

تنظیمات عمومی در `wrangler.jsonc` قرار دارد. برای دسترسی مطمئن‌تر به GitHub API، می‌توان `GITHUB_TOKEN` را به‌عنوان Worker Secret تعریف کرد؛ مقدار آن نباید وارد مخزن شود.

## استقرار مستقل

این Worker از `workers/noys-core` جداست، دیتابیس ندارد و هیچ Route یا تنظیمی از NOYS Core را تغییر نمی‌دهد. برای استقرار:

```bash
cd workers/noys-podcast-feed
npx wrangler deploy
```

ابتدا با آدرس workers.dev خروجی را بررسی کنید. تا قبل از بررسی و تنظیم آدرس نهایی، فید فعلی NOYS و لینک‌های انتشار موجود را تغییر ندهید.

## آزمون محلی

```bash
npm test
```
