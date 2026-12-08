import test from "node:test";
import assert from "node:assert/strict";
import { publicationCalendarDashboard } from "../calendar.js";

test("publication calendar includes read-only discovery diagnostics", () => {
  const page = publicationCalendarDashboard((title, subtitle, content, script) => ({
    title, subtitle, content, script
  }));

  assert.match(page.title, /تقویم انتشار/);
  assert.match(page.content, /calendar-discovery-metrics/);
  assert.match(page.content, /discovery-articles/);
  assert.match(page.content, /discovery-podcasts/);
  assert.match(page.content, /discovery-series/);
  assert.match(page.content, /discovery-baseline/);
  assert.match(page.content, /discovery-queued/);
  assert.match(page.script, /\/admin\/api\/distribution\/status/);
  assert.match(page.script, /function renderDiscovery/);
  assert.match(page.script, /آخرین اجرای موفق کشف/);
  assert.match(page.script, /بیش از ۳۰ دقیقه قبل/);
});

test("calendar keeps archive-baseline and manual scheduling safeguards visible", () => {
  const page = publicationCalendarDashboard((title, subtitle, content, script) => ({
    title, subtitle, content, script
  }));

  assert.match(page.script, /آرشیو مبنا/);
  assert.match(page.script, /خودکار بازنشر نمی‌شوند/);
  assert.match(page.content, /\/admin\/queue\//);
  assert.match(page.content, /\/admin\/publishing\//);
});

test("publication calendar renders and groups dates using the Persian Solar Hijri calendar", () => {
  const page = publicationCalendarDashboard((title, subtitle, content, script) => ({
    title, subtitle, content, script
  }));

  assert.match(page.script, /u-ca-persian/);
  assert.match(page.script, /function jalaliToEpoch/);
  assert.match(page.script, /getJalaliParts/);
  assert.match(page.script, /jalaliMonthDays/);
  assert.doesNotMatch(page.script, /fa-IR-u-ca-gregory/);
});

test("publication calendar includes real article and podcast publication dates", () => {
  const page = publicationCalendarDashboard((title, subtitle, content, script) => ({
    title, subtitle, content, script
  }));

  assert.match(page.content, /مقاله و اپیزود منتشرشده/);
  assert.match(page.content, /calendar-published-rows/);
  assert.match(page.content, /آخرین انتشارهای ثبت‌شده/);
  assert.match(page.content, /discovery-untracked/);
  assert.match(page.content, /calendar-untracked-items/);
  assert.match(page.script, /\/admin\/api\/distribution\/content/);
  assert.match(page.script, /function buildEvents\(t,d,content\)/);
  assert.match(page.script, /published:true/);
  assert.match(page.script, /platform==="podcast"\?"پادکست":"سایت"/);
  assert.match(page.script, /function renderPublishedTable\(content\)/);
  assert.doesNotMatch(page.script, /slice\(0,20\)/);
  assert.match(page.script, /for\(const event of events\)/);
  assert.doesNotMatch(page.script, /events\.slice\(0,3\)/);
  assert.match(page.script, /Date\.parse\(String\(item\.date\|\|""\)\)/);
});

test("published archive entries remain separate from future queue and Telegram forecasts", () => {
  const page = publicationCalendarDashboard((title, subtitle, content, script) => ({
    title, subtitle, content, script
  }));

  assert.match(page.script, /renderCalendar\(\);renderTables\(t,d\);renderPublishedTable\(content\)/);
  assert.match(page.script, /event\.published\?" published":""/);
  assert.match(page.content, /cal-event\.published/);
  assert.match(page.content, /cal-dot\.published/);
  assert.match(page.script, /مطالب آرشیوی تلگرام خودکار بازنشر نمی‌شوند/);
});


test("Telegram forecasts appear as distinct channel/group calendar events with their exact Tehran time", () => {
  const page = publicationCalendarDashboard((title, subtitle, content, script) => ({ title, subtitle, content, script }));

  assert.match(page.script, /for\(const item of t\.upcoming\|\|\[\]\)/);
  assert.match(page.script, /destination:item\.destination_type/);
  assert.match(page.script, /telegram:true/);
  assert.match(page.script, /تلگرام · /);
  assert.match(page.script, /پیش‌بینی/);
  assert.match(page.script, /ساعت \"\+timeLabel\(event\.epoch\)/);
  assert.match(page.script, /function renderCalendar\(\)/);
});


test("calendar loads Telegram, distribution and content independently so one failed endpoint does not blank all events", () => {
  const page = publicationCalendarDashboard((title, subtitle, content, script) => ({ title, subtitle, content, script }));

  assert.match(page.script, /Promise\.all\(paths\.map/);
  assert.match(page.script, /telegramError/);
  assert.match(page.script, /distributionError/);
  assert.match(page.script, /contentError/);
  assert.match(page.script, /const d=distributionResult\.ok\?distributionResult\.data:\{items:\[\]\}/);
  assert.match(page.script, /const content=contentResult\.ok\?/);
  assert.match(page.script, /calendarEvents=buildEvents\(t,d,content\)/);
});


test("calendar day cells keep a fixed height and scroll their event list instead of stretching the week", () => {
  const page = publicationCalendarDashboard((title, subtitle, content, script) => ({ title, subtitle, content, script }));

  assert.match(page.content, /\\.cal-grid\\{grid-auto-rows:132px/);
  assert.match(page.content, /\\.cal-day\\{[^}]*height:132px[^}]*overflow:hidden/);
  assert.match(page.content, /\\.cal-events\\{[^}]*overflow-y:auto/);
  assert.match(page.content, /-webkit-line-clamp:2/);
  assert.ok(page.content.includes("@media(max-width:760px){\\n .cal-grid{grid-auto-rows:112px}"));
  assert.ok(page.content.includes("@media(max-width:420px){.cal-grid{grid-auto-rows:104px}"));
  assert.match(page.script, /for\\(const event of events\\)/);
});
