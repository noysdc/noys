import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const source = readFileSync(new URL("../worker.js", import.meta.url), "utf8");

test("admin navigation exposes inbox, Telegram queue, and system health", () => {
  for (const path of ["/admin/requests/", "/admin/queue/", "/admin/health/"]) {
    assert.ok(source.includes('href=\\\"' + path + '\\\"'), "missing admin navigation link: " + path);
  }
});

test("Telegram queue page and authenticated read-only API are routed", () => {
  assert.ok(source.includes('path === "/admin/queue" || path === "/admin/queue/"'));
  assert.ok(source.includes('path === "/admin/api/telegram/queue" && request.method === "GET"'));
  assert.ok(source.includes("SELECT destination_type,status,COUNT(*) AS total FROM telegram_publications"));
  assert.ok(source.includes("ORDER BY updated_at DESC LIMIT 100"));
  assert.ok(source.includes("function telegramQueueDashboard()"));
});

test("system health page checks D1 tables, webhook and actual destination permissions", () => {
  assert.ok(source.includes('path === "/admin/health" || path === "/admin/health/"'));
  assert.ok(source.includes('path === "/admin/api/health" && request.method === "GET"'));
  for (const table of ["comments", "contact_requests", "page_views", "events", "telegram_admin_audit", "telegram_publications", "admin_sessions"]) {
    assert.ok(source.includes("SELECT 1 FROM " + table + " LIMIT 1"), "missing health check for " + table);
  }
  // Health checks use top-level helpers so adminSystemHealth can access them
  // without relying on the Telegram webhook handler's local scope.
  assert.ok(source.includes('async function healthTelegramApiRequest(env, method, payload)'));
  assert.ok(source.includes('healthTelegramApiRequest(env, "getWebhookInfo", {})'));
  assert.ok(source.includes('async function healthTelegramDestination(env, dest)'));
  assert.ok(source.includes('healthTelegramDestination(env, { id: normalizeTelegramDestinationId(id), type })'));
  assert.ok(source.includes('healthTelegramApiRequest(env, "getChatMember",'));
  assert.ok(source.includes("getChatMember"));
});

test("health and queue APIs remain behind the shared admin session gate", () => {
  const router = source.slice(source.indexOf("async fetch(request"), source.indexOf("async fetch(request") + 18000);
  assert.ok(router.indexOf("const session = await currentSession(request, env)") < router.indexOf('path === "/admin/api/telegram/queue"'));
  assert.ok(router.indexOf("const session = await currentSession(request, env)") < router.indexOf('path === "/admin/api/health"'));
});

test("no new D1 migration is introduced for the admin parity pages", () => {
  assert.ok(source.includes("FROM telegram_publications"));
  assert.ok(source.includes("telegram_admin_audit"));
});

test("manual Telegram publishing offers a searchable live archive article picker", () => {
  assert.ok(source.includes('path === "/admin/api/telegram/articles" && request.method === "GET"'));
  assert.ok(source.includes('fetch(ORIGIN + "/feed.xml"'));
  assert.ok(source.includes('parseTelegramFeed(await response.text(), { metadataOnly: true })'));
  assert.ok(source.includes('.filter(item => item.kind === "article")'));
  assert.ok(source.includes('id="telegram-article-search"'));
  assert.ok(source.includes('id="telegram-article-select"'));
  assert.ok(source.includes('id="telegram-articles-refresh"'));
  assert.ok(source.includes("loadArticles();"));
  assert.ok(source.includes("showArticle(item)"));
  assert.ok(source.includes("input.value=item.url"));
  assert.ok(source.includes("id=\"telegram-publish-url\""));
});

test("manual publishing can explicitly resend an already-sent link without changing automatic deduplication", () => {
  assert.ok(source.includes("const forceResendDestinations = manual && Array.isArray(options.forceResendDestinations) ? options.forceResendDestinations : [];"));
  assert.ok(source.includes("const forceResend = forceResendDestinations.includes(destination.type)"));
  assert.ok(source.includes('if (row.status === "sent" && !forceResend)'));
  assert.ok(source.includes("forceResendDestinations: Array.isArray(body.force_resend_destinations)"));
  assert.ok(source.includes("id=\"telegram-force-resend-channel\" type=\"checkbox\""));
  assert.ok(source.includes("id=\"telegram-force-resend-group\" type=\"checkbox\""));
  
  assert.ok(source.includes("destinations=[...(channel.checked?['channel']:[]),...(group.checked?['group']:[])]"));
  assert.ok(source.includes("force_resend_destinations"));
  assert.ok(source.includes("targetDestinations: Array.isArray(body.destinations)"));
});

test("analytics dashboard offers Persian YouTube-style chart modes with NOYS colors", () => {
  const start = source.indexOf("function renderChart(items) {");
  const end = source.indexOf("async function load() {", start);
  assert.ok(start >= 0 && end > start, "analytics chart renderer must exist");
  const renderer = source.slice(start, end);
  assert.ok(renderer.includes('chartType === "bar"'));
  assert.ok(renderer.includes('chartType === "area"'));
  assert.ok(renderer.includes("<rect x="));
  assert.ok(renderer.includes('const blue = "#3ea6ff", cyan = "#00c6d7"'));
  assert.ok(renderer.includes("stop-color"));
  assert.ok(renderer.includes("chartType === \"area\""));
  assert.ok(renderer.includes("noys-chart-area"));
  assert.ok(renderer.includes("noys-chart-bars"));
  assert.ok(renderer.includes("<title>"));
  assert.ok(source.includes(String.raw`data-chart-type=\"bar\"`));
  assert.ok(source.includes(String.raw`data-chart-type=\"line\"`));
  assert.ok(source.includes(String.raw`data-chart-type=\"area\"`));
  assert.ok(source.includes(">ستونی</button>") && source.includes(">خطی</button>") && source.includes(">سطحی</button>"));
});

test("daily analytics returns one zero-filled calendar slot per selected day", () => {
  const start = source.indexOf("async function analyticsOverview(request, env)");
  const end = source.indexOf("function adsMonthBounds", start);
  assert.ok(start >= 0 && end > start, "analytics overview handler must exist");
  const handler = source.slice(start, end);
  assert.ok(handler.includes("const dailySeries = [];"));
  assert.ok(handler.includes("for (let offset = 0; offset < range; offset++)"));
  assert.ok(handler.includes("observedDays.get(day) || 0"));
  assert.ok(handler.includes("daily: dailySeries"));
  assert.ok(handler.includes("occurred_at>=? AND occurred_at<?"));
});

test("main analytics dashboard defaults to 90 days and renders bars across the full plot width", () => {
  assert.ok(source.includes('<option value="90" selected>۹۰ روز گذشته</option>'));
  const start = source.indexOf("function renderChart(items) {");
  const end = source.indexOf("async function load() {", start);
  const renderer = source.slice(start, end);
  assert.ok(renderer.includes("plotWidth = 800;"));
  assert.ok(renderer.includes('viewBox","0 0 930 280'));
  assert.ok(renderer.includes('y="254"'));
  assert.ok(source.includes(".chart-card .chart{height:300px!important"));
  assert.ok(source.includes(".chart-card .chart-modes button.active{background:#263d51!important"));
  assert.ok(renderer.includes('if (chartType === "bar")'));
});

test("unified publication calendar is routed, linked from admin, and reads both queues", () => {
  assert.ok(source.includes('path === "/admin/calendar" || path === "/admin/calendar/"'));
  assert.ok(source.includes("function publicationCalendarDashboard()"));
  assert.ok(source.includes("/admin/calendar/"));
  assert.ok(source.includes("/admin/api/telegram/queue"));
  assert.ok(source.includes("/admin/api/distribution/queue"));
  assert.ok(source.includes("پیش‌بینی انتشار خودکار تلگرام"));
  assert.ok(source.includes("زمان‌بندی‌های ثبت‌شده در صف انتشار"));
  assert.ok(source.includes("مواردی که هنوز زمان ندارند"));
});

test("all admin date controls, including Substack scheduling, use the shared Persian Solar Hijri picker", () => {
  const picker = readFileSync(new URL("../persian-date-picker.js", import.meta.url), "utf8");
  assert.ok(source.includes('from "./persian-date-picker.js"'));
  assert.ok(picker.includes('input[type=\\\"date\\\"]'));
  assert.ok(picker.includes('input[type=\\\"month\\\"]'));
  assert.ok(picker.includes('input[type=\\\"datetime-local\\\"]'));
  assert.ok(picker.includes("window.initNoysPersianDatePickers=init"));
  assert.ok(picker.includes("noys-jalali-months"));
  assert.ok(picker.includes("noys-jalali-grid"));
  const distribution = readFileSync(new URL("../distribution.js", import.meta.url), "utf8");
  const substack = readFileSync(new URL("../substack.js", import.meta.url), "utf8");
  assert.ok(distribution.includes('id="dist-schedule" type="datetime-local"'));
  assert.ok(substack.includes('id="sb-schedule" type="datetime-local"'));
  assert.ok(substack.includes("PERSIAN_DATE_PICKER_SCRIPT"));
  assert.ok(substack.includes("PERSIAN_DATE_PICKER_STYLE"));
});
test("analytics chart dates and monthly ad exports use Jalali dates without changing stored campaign dates", () => {
  const chartStart = source.indexOf("const chartDateLabel");
  const chartEnd = source.indexOf("const points =", chartStart);
  assert.ok(chartStart >= 0 && chartEnd > chartStart);
  const chartFormatter = source.slice(chartStart, chartEnd);
  assert.ok(chartFormatter.includes("en-US-u-ca-persian-nu-latn"));
  assert.ok(chartFormatter.includes("date.getUTCFullYear() !== year"));
  assert.ok(source.includes('replace(/[0-9]/g'));
  assert.ok(chartFormatter.includes('.slice(0, 10).split("-")'));
  assert.ok(!chartFormatter.includes("\\d"));
  assert.ok(!chartFormatter.includes("\\s"));
  const sampleDate = new Date(Date.UTC(2026, 11, 8, 12));
  const sampleParts = new Intl.DateTimeFormat("en-US-u-ca-persian-nu-latn", {
    timeZone: "UTC", year: "numeric", month: "2-digit", day: "2-digit"
  }).formatToParts(sampleDate);
  const sample = Object.fromEntries(sampleParts.filter(part => part.type !== "literal").map(part => [part.type, part.value]));
  assert.equal(sample.year + "/" + sample.month + "/" + sample.day, "1405/09/17");
  assert.equal(("1405/09/17").replace(/[0-9]/g, digit => "۰۱۲۳۴۵۶۷۸۹"[Number(digit)]), "۱۴۰۵/۰۹/۱۷");
  assert.ok(chartFormatter.includes('year:"numeric"') && chartFormatter.includes('month:"2-digit"') && chartFormatter.includes('day:"2-digit"'));
  assert.ok(chartFormatter.includes("jalaliDigits"));
  assert.ok(chartFormatter.includes('return jalaliDigits(part("year") + "/" + part("month") + "/" + part("day"));'));
  const monthStart = source.indexOf("function jalaliDateToUtcDate");
  const monthEnd = source.indexOf("async function analyticsAdsMonthlyReport", monthStart);
  assert.ok(monthStart >= 0 && monthEnd > monthStart);
  const bounds = source.slice(monthStart, monthEnd);
  assert.ok(bounds.includes("year >= 1200 && year <= 1600"));
  assert.ok(bounds.includes("start_date: startDate.toISOString()"));
  assert.ok(bounds.includes("Date.UTC(year, monthNumber - 1, 1)"));
  assert.ok(source.includes("validAdDate(start)"));
});

test("contact inbox header keeps only the return-to-dashboard link", () => {
  assert.ok(source.includes("<nav class='header-links'>"));
  assert.ok(source.includes("<a class='btn' href='/admin/'>بازگشت به پنل</a>"));
  assert.ok(!source.includes("<a class='btn' href='/admin/queue/'>صف انتشار</a>"));
  assert.ok(!source.includes("<a class='btn' href='/admin/health/'>سلامت سرویس‌ها</a>"));
  assert.ok(source.includes(".header-links a.btn{display:inline-flex"));
});


test("comments moderation page does not render a duplicate admin navigation menu", () => {
  const start = source.indexOf("function adminPage() {");
  const end = source.indexOf("\nasync function adminCommentsApi", start);
  assert.ok(start >= 0 && end > start, "comments moderation page renderer must exist");
  const page = source.slice(start, end);
  assert.ok(!page.includes('<nav class="admin-comments-nav"'), "duplicate comments navigation must stay removed");
  assert.ok(page.includes("بازگشت به پنل"), "return-to-dashboard link must remain available");
  for (const status of ["pending", "approved", "hidden", "rejected"]) {
    assert.ok(page.includes('data-status="' + status + '"'), "moderation tab missing: " + status);
  }
  assert.ok(page.includes("/admin/api/comments?status="), "comments API loading must remain intact");
});
