# NOYS Analytics — UTM Link Registry

این فایل مرجع ساخت لینک‌های ورودی NOYS است. سیستم NOYS Core در حال حاضر سه پارامتر `utm_source`، `utm_medium` و `utm_campaign` را ذخیره می‌کند؛ بنابراین لینک‌ها فقط از همین سه پارامتر استفاده می‌کنند.

## لینک‌های پایه برای کانال‌ها

| مسیر | لینک صفحه پادکست |
|---|---|
| Telegram channel | https://noysdc.ir/podcast/?utm_source=telegram&utm_medium=social&utm_campaign=podcast |
| Telegram community | https://noysdc.ir/podcast/?utm_source=telegram_group&utm_medium=community&utm_campaign=podcast |
| Substack | https://noysdc.ir/podcast/?utm_source=substack&utm_medium=referral&utm_campaign=podcast |
| Threads | https://noysdc.ir/podcast/?utm_source=threads&utm_medium=social&utm_campaign=podcast |
| Instagram | https://noysdc.ir/podcast/?utm_source=instagram&utm_medium=social&utm_campaign=podcast |

## الگوی لینک اختصاصی هر مقاله یا اپیزود

آدرس مقصد را با مسیر واقعی محتوا عوض کن و نام کمپین را برای هر انتشار یکتا نگه دار:

```text
https://noysdc.ir/CONTENT-PATH/?utm_source=PLATFORM&utm_medium=MEDIUM&utm_campaign=CONTENT_SLUG
```

نمونه برای انتشار مقاله لوس زتاس در تلگرام:

```text
https://noysdc.ir/los-zetas-cartel/?utm_source=telegram&utm_medium=social&utm_campaign=los_zetas
```

## قواعد ثبت منبع

- `utm_source`: نام پلتفرم یا مسیر ورودی؛ مانند `telegram`، `substack`، `threads` و `instagram`.
- `utm_medium`: نوع مسیر؛ مانند `social`، `community` یا `referral`.
- `utm_campaign`: نام کوتاه و ثابت کمپین یا محتوای منتشرشده؛ حروف کوچک انگلیسی و زیرخط استفاده شود.
- برای هر پلتفرم لینک اختصاصی همان پلتفرم را منتشر کن؛ لینک یکسان را در چند کانال نگذار.
- برای گوگل ارگانیک UTM نساز. ورودی جست‌وجوی گوگل از طریق referrer و Google Search Console بررسی می‌شود.
- UTMها را فقط به لینک مقصد NOYS اضافه کن، نه به لینک خروجی از سایت.
- در حال حاضر `utm_content` و `utm_term` در دیتابیس NOYS Core ذخیره نمی‌شوند؛ از آن‌ها برای گزارش‌گیری استفاده نکن.

## تفکیک منابع

- Google organic: گزارش Google Search Console و referrer گوگل
- Telegram: `utm_source=telegram`
- Telegram community: `utm_source=telegram_group`
- Substack: `utm_source=substack`
- Threads: `utm_source=threads`
- Instagram: `utm_source=instagram`

Page View، شروع پخش پادکست و نمایش/کلیک تبلیغ سه رویداد مستقل‌اند و نباید با هم جمع یا جایگزین شوند.
