# راهنمای لینک‌های UTM برای NOYS

این فایل استاندارد ثابت لینک‌سازی برای اندازه‌گیری ورودی‌های سایت است. کد آمار NOYS در حال حاضر `utm_source`، `utm_medium` و `utm_campaign` را از آدرس صفحه فرود می‌خواند و همراه با بازدید همان صفحه در NOYS Core ثبت می‌کند.

## قواعد ثابت

- آدرس مقصد را همان صفحه‌ای بگذار که می‌خواهی مخاطب وارد آن شود؛ صفحه اصلی، مقاله یا صفحه پادکست.
- نام منبع را همیشه با همین املای انگلیسی و حروف کوچک بنویس.
- برای یک محتوای مشخص، مقدار `utm_campaign` را در تمام شبکه‌ها یکسان نگه دار تا بتوانی عملکرد کانال‌ها را مقایسه کنی.
- برای هر انتشار، نام کمپین کوتاه و بدون فاصله باشد؛ نمونه: `ep04_kafala` یا `los_zetas_article`.
- لینک را پیش از انتشار باز کن و مطمئن شو صفحه مقصد درست بارگذاری می‌شود.

## الگوی لینک‌ها

به‌جای `TARGET-PATH` مسیر صفحه مقصد و به‌جای `CAMPAIGN` شناسه کمپین را قرار بده.

| مسیر ورودی | الگوی UTM |
|---|---|
| تلگرام | `https://noysdc.ir/TARGET-PATH/?utm_source=telegram&utm_medium=social&utm_campaign=CAMPAIGN` |
| Substack | `https://noysdc.ir/TARGET-PATH/?utm_source=substack&utm_medium=newsletter&utm_campaign=CAMPAIGN` |
| Threads | `https://noysdc.ir/TARGET-PATH/?utm_source=threads&utm_medium=social&utm_campaign=CAMPAIGN` |
| Instagram | `https://noysdc.ir/TARGET-PATH/?utm_source=instagram&utm_medium=social&utm_campaign=CAMPAIGN` |

نمونه برای انتشار اپیزود چهارم در تلگرام:

`https://noysdc.ir/podcast/?utm_source=telegram&utm_medium=social&utm_campaign=ep04_kafala`

نمونه برای معرفی مقاله کفاله در Substack:

`https://noysdc.ir/kafala-system-history/?utm_source=substack&utm_medium=newsletter&utm_campaign=ep04_kafala`

## ورودی گوگل

برای جست‌وجوی ارگانیک گوگل روی لینک‌های سایت UTM دستی نگذار. ورودی گوگل از دامنه ارجاع‌دهنده در NOYS Core ثبت می‌شود و کلیک‌ها، نمایش‌ها، عبارت‌های جست‌وجو و میانگین جایگاه از Google Search Console بررسی می‌شوند.

## تفسیر آمار

- `utm_source`: نام کانال ورودی
- `utm_medium`: نوع کانال
- `utm_campaign`: کمپین یا محتوای تبلیغ‌شده
- گزارش NOYS Core تعداد بازدیدهای صفحه فرود را نشان می‌دهد، نه تعداد کلیک‌های داخل خود شبکه اجتماعی.
- یک بازدید صفحه با یک شنونده یا یک شروع پخش برابر نیست؛ رویدادهای پادکست جداگانه ثبت می‌شوند.
- اگر کاربر مرورگر یا افزونه‌ای داشته باشد که ردیابی را مسدود کند، ممکن است بازدید ثبت نشود. تنظیمات حریم خصوصی کاربر دور زده نمی‌شوند.
