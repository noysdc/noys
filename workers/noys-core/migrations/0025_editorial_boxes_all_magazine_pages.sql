-- Complete the editorial-box coverage of every published NOYS magazine article.
-- The first eight homepage boxes are retargeted to page-one stories.
-- Pages 2–4 receive page-specific boxes. Existing IDs and ad placements remain untouched.
-- Each page uses curated boxes that link to every magazine article on that page.

UPDATE editorial_boxes SET
  title='اپستین و ترامپ؛ مرز میان ارتباط و اثبات کجاست؟',
  body='اسنادِ ارتباط اجتماعی را باید از اتهام و جرمِ اثبات‌شده جدا کرد. این پرونده دقیقاً در همین مرز به بررسی دقیق نیاز دارد.',
  links_json='[{"title":"اپستین و ترامپ؛ اسناد و مناقشه بر سر حقیقت","url":"/trump-epstein-files-and-veto/"},{"title":"جفری اپستین؛ شبکهٔ سوءاستفاده چگونه شکل گرفت؟","url":"/jeffrey-epstein-network-and-crimes/"}]',
  updated_at=unixepoch()
WHERE id='a1000000000000000000000000000001';

UPDATE editorial_boxes SET
  title='یک رأی چگونه می‌تواند تصمیم چهارده کشور را متوقف کند؟',
  body='حق وتو امتیازی محدود به پنج عضو دائم شورای امنیت است؛ سازوکاری که هم برای حفظ توازن قدرت طراحی شد و هم بارها تصمیم‌گیری جهانی را متوقف کرده است.',
  links_json='[{"title":"حق وتو چیست؟","url":"/what-is-veto-power/"}]',
  updated_at=unixepoch()
WHERE id='a1000000000000000000000000000002';

UPDATE editorial_boxes SET
  title='جزیرهٔ اپستین چه چیزی را روشن می‌کند و چه چیزی را نه؟',
  body='یک مکان می‌تواند به نماد یک پرونده تبدیل شود؛ اما برای فهم آنچه رخ داده، باید موقعیت جزیره را کنار اسناد قضایی و شهادت‌ها گذاشت.',
  links_json='[{"title":"جزیرهٔ اپستین؛ پشت درهای بسته چه می‌گذشت؟","url":"/little-saint-james-epstein-island/"},{"title":"جفری اپستین؛ شبکهٔ سوءاستفاده چگونه شکل گرفت؟","url":"/jeffrey-epstein-network-and-crimes/"}]',
  updated_at=unixepoch()
WHERE id='a1000000000000000000000000000003';

UPDATE editorial_boxes SET
  title='در یک پروندهٔ پرنفوذ، نام‌ها به‌تنهایی چه چیزی را ثابت می‌کنند؟',
  body='عکس، آشنایی یا حضور در یک سند، به‌خودی‌خود اثبات مشارکت در جرم نیست. اعتبار هر ادعا به نوع سند و زمینهٔ آن بستگی دارد.',
  links_json='[{"title":"اپستین و ترامپ؛ اسناد و مناقشه بر سر حقیقت","url":"/trump-epstein-files-and-veto/"},{"title":"جفری اپستین؛ شبکهٔ سوءاستفاده چگونه شکل گرفت؟","url":"/jeffrey-epstein-network-and-crimes/"}]',
  updated_at=unixepoch()
WHERE id='a1000000000000000000000000000004';

UPDATE editorial_boxes SET
  title='سیلک‌رود چطور شبیه یک فروشگاه معمولی شد؟',
  body='امتیاز کاربران، پرداخت و ناشناس‌ماندن، ظاهری آشنا به بازاری غیرقانونی دادند. پشت این ظاهر، چه کسی قواعد بازی را تعیین می‌کرد؟',
  links_json='[{"title":"سیلک‌رود؛ تاریخچه بازاری که تجارت زیرزمینی را به اینترنت آورد","url":"/silk-road-marketplace/"},{"title":"راس اولبریکت؛ از رؤیای آزادی دیجیتال تا سیلک‌رود","url":"/ross-ulbricht/"}]',
  updated_at=unixepoch()
WHERE id='a1000000000000000000000000000005';

UPDATE editorial_boxes SET
  title='چطور تراشه‌های انویدیا از بازار فناوری به پروندهٔ قضایی رسیدند؟',
  body='اهمیت این تراشه‌ها فقط به قدرت پردازش نیست؛ محدودیت صادرات، خریدار نهایی و شرکت‌های واسطه هم بخشی از ماجرا هستند.',
  links_json='[{"title":"انویدیا و رقابت جهانی هوش مصنوعی","url":"/nvidia-ai-chips-geopolitics/"},{"title":"پرونده قاچاق تراشه‌های انویدیا","url":"/nvidia-chip-smuggling-megaspeed/"}]',
  updated_at=unixepoch()
WHERE id='a1000000000000000000000000000006';

UPDATE editorial_boxes SET
  title='وقتی بدن انسان به کالا تبدیل می‌شود، چه کسی سود می‌برد؟',
  body='بازار اعضای بدن فقط با عرضه و تقاضا توضیح داده نمی‌شود؛ فقر، مهاجرت اجباری و شبکهٔ واسطه‌ها هم در شکل‌گیری آن نقش دارند.',
  links_json='[{"title":"کلیه‌ای برای عبور از دریا؛ درون بازار جهانی تجارت اعضای بدن","url":"/global-organ-trade/"}]',
  updated_at=unixepoch()
WHERE id='a1000000000000000000000000000007';

UPDATE editorial_boxes SET
  title='رؤیای کار در خلیج فارس چگونه به زنجیره‌ای از بدهی و وابستگی می‌رسد؟',
  body='از وعدهٔ استخدام تا هزینهٔ ویزا و وابستگی به کارفرما، مسیر مهاجرت همیشه آن‌طور که در ابتدا گفته می‌شود پیش نمی‌رود.',
  links_json='[{"title":"روزهای بز؛ رمانی که رؤیای خلیج را به کابوس تبدیل کرد","url":"/goat-days-book/"},{"title":"بازار ویزا؛ تجارت واسطه‌ها در مهاجرت کاری","url":"/gulf-visa-trade/"},{"title":"کفاله؛ تاریخچه نظام اسپانسری","url":"/kafala-system-history/"}]',
  updated_at=unixepoch()
WHERE id='a1000000000000000000000000000008';

-- Page 2: the remaining Gulf migration stories, Iraq books and reporting, Gurkhas, and ISIS assets.
INSERT OR IGNORE INTO editorial_boxes
(id,box_type,title,body,placement,position_after,sort_order,enabled,links_json,created_at,updated_at,page_scope,page_number)
VALUES
('b2000000000000000000000000000001','question','مهاجرت از کرالا فقط یک سفر کاری نیست؛ چه چیزی پشت آن قرار دارد؟','تاریخ مهاجرت، اقتصاد حواله‌ها و زبانِ زادگاه، بخشی از زمینه‌ای است که داستان هر کارگر مهاجر را شکل می‌دهد.','homepage_feed',2,0,1,'[{"title":"کرالا؛ سرزمین مهاجرانی که رؤیای خلیج فارس را ساختند","url":"/kerala-gulf-migration/"},{"title":"زبان مالایالم و هندی؛ دو ریشه متفاوت در یک سرزمین","url":"/malayalam-hindi-dravidian-indo-european/"}]',unixepoch(),unixepoch(),'specific',2),
('b2000000000000000000000000000002','short_note','روایت نجیب را باید از شهادت واقعی تا رمان جداگانه خواند','«روزهای بز» یک اثر ادبی است؛ زندگی نجیب محمد و گفته‌های مستقیم او لایهٔ دیگری از این روایت را می‌سازند.','homepage_feed',3,0,1,'[{"title":"نجیب محمد؛ مردی که از بیابان برگشت","url":"/najeeb-muhammad/"},{"title":"روزهای بز؛ رمانی که رؤیای خلیج را به کابوس تبدیل کرد","url":"/goat-days-book/"}]',unixepoch(),unixepoch(),'specific',2),
('b2000000000000000000000000000003','question','مرکز بازداشت مهاجران چه چیزی دربارهٔ نظام کفاله نشان می‌دهد؟','برای فهم وضعیت مهاجران، باید میان قانون اقامت، رابطهٔ کارفرما و کارگر و عملکرد مراکز بازداشت تفاوت گذاشت.','homepage_feed',5,0,1,'[{"title":"بازداشت مهاجران در عربستان؛ الشمیسی و مراکز نگهداری","url":"/saudi-detention-centres/"},{"title":"کفاله؛ تاریخچه نظامی که کارگر مهاجر را به کارفرما گره می‌زند","url":"/kafala-system-history/"}]',unixepoch(),unixepoch(),'specific',2),
('b2000000000000000000000000000004','short_note','منطقهٔ سرخ؛ جنگ را از زاویهٔ زندگی روزمره ببینیم','خاطرات یک خبرنگار از بغداد، تصویر جنگ را از سطح تصمیم‌های سیاسی به تجربهٔ زیستن در شهری ناامن می‌آورد.','homepage_feed',6,0,1,'[{"title":"منطقهٔ سرخ؛ پنج سال خونین در بغداد","url":"/red-zone-five-bloody-years-baghdad/"}]',unixepoch(),unixepoch(),'specific',2),
('b2000000000000000000000000000005','question','گورکاها چرا هزاران کیلومتر دور از خانه می‌جنگند؟','پشت تصویر سربازان افسانه‌ای، تاریخ استخدام، خدمت در ارتش بریتانیا و حضور نیروهای نپالی در جنگ‌های معاصر قرار دارد.','homepage_feed',8,0,1,'[{"title":"گورکاها در خاورمیانه؛ سربازانی که در سکوت می‌جنگند","url":"/gurkhas-in-iraq-and-afghanistan/"}]',unixepoch(),unixepoch(),'specific',2),
('b2000000000000000000000000000006','short_note','پیمان بغداد و خاطرات برمر؛ دو زاویه از عراق پس از جنگ','یکی تاریخ اتحادهای منطقه‌ای را مرور می‌کند و دیگری تجربهٔ ادارهٔ عراق پس از صدام را؛ دو روایت متفاوت از سیاست و مداخله.','homepage_feed',9,0,1,'[{"title":"پیمان بغداد؛ اتحادی که هرگز به پیمانی واقعی بدل نشد","url":"/baghdad-pact-yesilbursa/"},{"title":"سال من در عراق؛ روایت پل برمر","url":"/bremer-my-year-in-iraq-full/"}]',unixepoch(),unixepoch(),'specific',2),
('b2000000000000000000000000000007','question','فلوجه چگونه به نماد یک نبرد شهری تبدیل شد؟','برای فهم شهرت فلوجه باید به تاریخ شهر، روایت‌های دو سوی جنگ و تجربهٔ غیرنظامیان در نبردهای شهری نگاه کرد.','homepage_feed',9,0,1,'[{"title":"بدون افتخار حقیقی؛ روایتی از قلب نبرد فلوجه","url":"/no-true-glory-fallujah/"}]',unixepoch(),unixepoch(),'specific',2),
('b2000000000000000000000000000008','short_note','گنجینه‌های داعش؛ از پنهان‌کردن دارایی تا ردگیری آن‌ها','پول و دارایی یک گروه مسلح با سقوط قلمرو آن ناپدید نمی‌شود؛ ردگیری شبکهٔ مالی، بخش دیگری از داستان است.','homepage_feed',11,0,1,'[{"title":"گنجینه مدفون داعش؛ چه کسی دارایی‌های پنهان را پیدا می‌کند؟","url":"/isis-buried-treasure/"}]',unixepoch(),unixepoch(),'specific',2);

-- Page 2 also includes the Jody Harris article; give it its own question box.
INSERT OR IGNORE INTO editorial_boxes
(id,box_type,title,body,placement,position_after,sort_order,enabled,links_json,created_at,updated_at,page_scope,page_number)
VALUES
('b2000000000000000000000000000009','question','جودی هریس چطور از جعل هویت برای فریب دیگران استفاده می‌کرد؟','در این پرونده، جا زدن خود به‌عنوان افرادی با موقعیت معتبر راهی برای جلب اعتماد و دسترسی به دیگران بود.','homepage_feed',10,0,1,'[{"title":"جودی هریس؛ کلاه‌برداری با هویت‌های جعلی","url":"/jody-harris-conwoman/"}]',unixepoch(),unixepoch(),'specific',2);

-- Page 3: Libya, Syria, illicit economies, Mexican cartels, and the ADE 651 investigation.
INSERT OR IGNORE INTO editorial_boxes
(id,box_type,title,body,placement,position_after,sort_order,enabled,links_json,created_at,updated_at,page_scope,page_number)
VALUES
('b3000000000000000000000000000001','question','چرا آزادی یک فرماندهٔ لیبیایی به مسئلهٔ مهاجرت و انرژی گره خورد؟','پروندهٔ اسامه نجم در نقطهٔ تلاقی سیاست خارجی، همکاری امنیتی و منافع انرژی ایتالیا و لیبی قرار گرفت.','homepage_feed',2,0,1,'[{"title":"ژنرال لیبیایی متهم به جنایت علیه بشریت در تورین بازداشت شد؛ چرا آزاد شد؟","url":"/libya-general-njeem/"}]',unixepoch(),unixepoch(),'specific',3),
('b3000000000000000000000000000002','short_note','پلیس زنان سوریه؛ امنیت گردشگری در دل بازسازی','آموزش نیروهای زن فقط یک برنامهٔ شغلی نیست؛ به پرسش‌هایی دربارهٔ امنیت عمومی، نقش زنان و آیندهٔ نهادهای سوریه هم گره می‌خورد.','homepage_feed',3,0,1,'[{"title":"چرا سوریه به زنان آموزش می‌دهد تا از گردشگران محافظت کنند؟","url":"/syria-women-police/"}]',unixepoch(),unixepoch(),'specific',3),
('b3000000000000000000000000000003','question','فنتانیل چگونه از یک داروی پزشکی به بحران جهانی رسید؟','برای فهم این بحران باید مسیر تولید و توزیع، بازار مواد مخدر و نقش شبکه‌های قاچاق را در کنار هم دید.','homepage_feed',5,0,1,'[{"title":"بحران فنتانیل در جهان؛ از مسکن آزمایشگاهی تا بحران مرگبار","url":"/fentanyl-crisis-world/"},{"title":"کارتل دل نورسته؛ از باقی‌ماندهٔ زتاس تا امپراتوری دیجیتال","url":"/cartel-del-noreste-cdn/"}]',unixepoch(),unixepoch(),'specific',3),
('b3000000000000000000000000000004','short_note','قاچاق سوخت در مرز؛ اقتصاد غیررسمی چگونه زنده می‌ماند؟','اختلاف قیمت، محدودیت‌های اقتصادی و شبکه‌های محلی، مرز را به محل شکل‌گیری بازاری موازی تبدیل می‌کنند.','homepage_feed',6,0,1,'[{"title":"قاچاق سوخت در مرز ایران و پاکستان","url":"/fuel-smuggling-iran-pakistan-border/"}]',unixepoch(),unixepoch(),'specific',3),
('b3000000000000000000000000000005','question','از زتاس تا CDN؛ میراث یک کارتل چگونه ادامه پیدا می‌کند؟','تغییر نام و ساختار یک سازمان تبهکار لزوماً به معنای پایان شبکه‌ها و روابط قدیمی آن نیست.','homepage_feed',8,0,1,'[{"title":"کارتل لوس زتاس چیست؟","url":"/los-zetas-cartel/"},{"title":"کارتل دل نورسته (CDN) کجاست و چه می‌کند؟","url":"/cartel-del-noreste-cdn/"}]',unixepoch(),unixepoch(),'specific',3),
('b3000000000000000000000000000006','short_note','نارکو رپ؛ وقتی موسیقی به روایت و سرمایهٔ کارتل گره می‌خورد','این سبک موسیقی فقط بازتاب خشونت نیست؛ می‌تواند به ابزار ساخت شهرت، روایت قدرت و گردش پول هم تبدیل شود.','homepage_feed',9,0,1,'[{"title":"نارکو رپ و نارکوکوریدو چیست؟","url":"/narco-rap-narcocorrido/"},{"title":"ال ماکابلیکو کیست؟","url":"/el-makabelico-narcorapper/"}]',unixepoch(),unixepoch(),'specific',3),
('b3000000000000000000000000000007','question','چرا یک دستگاه بی‌اثر توانست سال‌ها به‌عنوان بمب‌یاب فروخته شود؟','پاسخ فقط در طراحی دستگاه نیست؛ باید آزمایش علمی، اثر تلقین و شرایط خرید و استفاده از ADE 651 را هم بررسی کرد.','homepage_feed',11,0,1,'[{"title":"از توپ گلف تا میدان جنگ؛ ریشه‌های ADE 651","url":"/ade651-origin/"},{"title":"چرا یک آنتن خالی کار می‌کرد؟ آزمایش‌های کمبریج","url":"/ade651-cambridge-science/"}]',unixepoch(),unixepoch(),'specific',3),
('b3000000000000000000000000000008','short_note','پشت فروش بمب‌یاب تقلبی، شبکه‌ای از پول و قدرت چه نقشی داشت؟','پروندهٔ ADE 651 فقط دربارهٔ یک محصول بی‌اثر نبود؛ قراردادها، رشوه‌ها و پیامدهای امنیتی آن نیز باید دیده شوند.','homepage_feed',12,0,1,'[{"title":"۸۵ میلیون دلار برای یک آهن‌پاره؛ شبکهٔ رشوهٔ ADE 651","url":"/ade651-baghdad-network/"},{"title":"میراث ADE 651؛ پایان پرونده و پیامدهای آن","url":"/ade651-legacy/"}]',unixepoch(),unixepoch(),'specific',3);

-- Page 4: the final three magazine stories. Podcast entries remain filtered as before.
INSERT OR IGNORE INTO editorial_boxes
(id,box_type,title,body,placement,position_after,sort_order,enabled,links_json,created_at,updated_at,page_scope,page_number)
VALUES
('b4000000000000000000000000000001','question','در منطقهٔ سبز بغداد، چطور یک بار ممنوعه رونق گرفت؟','در شهری گرفتار جنگ، یک فضای تفریحی با قواعد خاص خود شکل گرفت؛ داستانی دربارهٔ تجارت، امنیت و تناقض‌های زندگی در منطقهٔ سبز.','homepage_feed',2,0,1,'[{"title":"کانتری کلاب بغداد؛ بار ممنوعه‌ای در قلب منطقهٔ سبز","url":"/baghdad-country-club/"},{"title":"پروندهٔ بلک‌واتر؛ تجار مرگ و ارتش‌های خصوصی","url":"/blackwater/"}]',unixepoch(),unixepoch(),'specific',4),
('b4000000000000000000000000000002','short_note','قراردادهای جنگ؛ وقتی هزینه و سود در یک فاکتور جمع می‌شوند','بازسازی و پشتیبانی نظامی، بازاری چندمیلیارددلاری ساخت؛ بررسی قراردادها نشان می‌دهد پول جنگ چگونه میان دولت و پیمانکاران جابه‌جا شد.','homepage_feed',3,0,1,'[{"title":"KBR و هالیبرتون در عراق؛ امپراتوری لجستیک و فاکتورهای بدون سقف","url":"/kbr/"}]',unixepoch(),unixepoch(),'specific',4);
