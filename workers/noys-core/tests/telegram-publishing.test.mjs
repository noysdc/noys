import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const source = readFileSync(new URL("../worker.js", import.meta.url), "utf8");
assert.ok(source.includes("async scheduled(controller, env, ctx)"));
const moduleSource = source.replace(/^import \{ createSubstackAutoDraft, handleSubstackApi, substackDashboard \} from "\.\/substack\.js";\s*/m, "const createSubstackAutoDraft = async () => ({ skipped: \"test\" }); const handleSubstackApi = async () => new Response(); const substackDashboard = () => new Response();\n").replace(/^import \{ handleSocialApi, socialDashboard \} from "\.\/social\.js";\s*/m, "const handleSocialApi = async () => new Response(); const socialDashboard = () => ({ content: \"\", script: \"\" });\n").replace(/^import \{ discoverNewDistributionContent, handleDistributionApi, distributionDashboard \} from "\.\/distribution\.js";\s*/m, "const discoverNewDistributionContent = async () => ({ skipped: \"test\" }); const handleDistributionApi = async () => new Response(); const distributionDashboard = () => ({ content: \"\", script: \"\" });\n").replace(/^import \{ publicationCalendarDashboard as buildPublicationCalendarDashboard \} from "\.\/calendar\.js";\s*/m, "const buildPublicationCalendarDashboard = () => new Response();\n").replace(/^import \{ PERSIAN_DATE_PICKER_SCRIPT, PERSIAN_DATE_PICKER_STYLE \} from "\.\/persian-date-picker\.js";\s*/m, "const PERSIAN_DATE_PICKER_SCRIPT = \"\"; const PERSIAN_DATE_PICKER_STYLE = \"\";\n").replace(/^import \{ handleBackupPoll, handleBackupStart, backupDashboard \} from "\.\/backup\.js";\s*/m, "const handleBackupPoll = async () => new Response(); const handleBackupStart = async () => new Response(); const backupDashboard = () => new Response();\n").replace("export default {", "const worker = {") + "\nglobalThis.__noysTestWorker = worker; globalThis.__noysTestNextTelegramArticleSlot = nextTelegramArticleSlot; globalThis.__noysTestRunTelegramPublisher = runTelegramPublisher; globalThis.__noysTestTelegramPublicationText = telegramPublicationText;\n";
await import("data:text/javascript;base64," + Buffer.from(moduleSource).toString("base64"));
const worker = globalThis.__noysTestWorker;
const nextTelegramArticleSlot = globalThis.__noysTestNextTelegramArticleSlot;
test("manual publishing can target one destination and explicitly resend it later", async () => {
  const publish = globalThis.__noysTestRunTelegramPublisher;
  const db = makeDb();
  const selectedUrl = "https://noysdc.ir/manual-target-test/";
  const xml = feed([entry(selectedUrl, "مقاله انتخابی", "article", "خلاصه انتخابی")]);
  const calls = [];
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async (url, options = {}) => {
    if (String(url) === "https://noysdc.ir/feed.xml") return new Response(xml, { status: 200 });
    calls.push({ url: String(url), payload: JSON.parse(options.body || "{}") });
    return new Response(JSON.stringify({ ok: true, result: { message_id: calls.length } }), { status: 200 });
  };
  const env = {
    DB: db, TELEGRAM_BOT_TOKEN: "test", TELEGRAM_AUTO_PUBLISH: "false",
    TELEGRAM_CHANNEL_ID: "@noys-test", TELEGRAM_GROUP_ID: "-1001234567890"
  };
  try {
    const first = await publish(env, { manual: true, entryUrl: selectedUrl, targetDestinations: ["channel"] });
    assert.equal(first.sent, 1);
    assert.deepEqual(first.destination_results.map(x => x.type), ["channel"]);
    assert.equal(calls.length, 1);
    assert.equal(calls[0].payload.chat_id, "@noys-test");

    const second = await publish(env, {
      manual: true, entryUrl: selectedUrl,
      targetDestinations: ["channel"], forceResendDestinations: ["channel"]
    });
    assert.equal(second.sent, 1);
    assert.deepEqual(second.destination_results.map(x => x.type), ["channel"]);
    assert.equal(calls.length, 2, "explicit resend should send one additional message only to the selected destination");
    const rows = [...db.rows.values()];
    assert.equal(rows.length, 1, "targeting one destination must not initialize or alter the other destination ledger");
    assert.equal(rows[0].destination_type, "channel");
    assert.equal(rows[0].status, "sent");
    assert.equal(rows[0].attempts, 2);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("Telegram post title appears once in bold and is removed from the excerpt when duplicated", () => {
  const format = globalThis.__noysTestTelegramPublicationText;
  const item = {
    kind: "article",
    title: "عنوان مقاله",
    excerpt: "عنوان مقاله\nاین خلاصهٔ مقاله است.",
    url: "https://noysdc.ir/example/"
  };
  const channel = format(item, "channel");
  assert.equal((channel.match(/عنوان مقاله/g) || []).length, 1);
  assert.match(channel, /<b>عنوان مقاله<\/b>/);
  assert.match(channel, /<b>عنوان مقاله<\/b>\n\nاین خلاصهٔ مقاله است/);
  assert.match(channel, /این خلاصهٔ مقاله است/);
  const group = format(item, "group");
  assert.equal((group.match(/عنوان مقاله/g) || []).length, 1);
  assert.match(group, /<b>عنوان مقاله<\/b>\n\nاین خلاصهٔ مقاله است/);
});

test("calendar and Telegram queue expose direct per-article manual actions", () => {
  const source = readFileSync(new URL("../worker.js", import.meta.url), "utf8");
  assert.match(source, /function actionCell\(row,url,destination="both"/);
  assert.match(source, /ارسال خارج از نوبت/);
  assert.match(source, /item\.status==="sent"\?"&resend=1"/);
  assert.match(source, /\/admin\/api\/telegram\/manual-history/);
});

test("Telegram article schedule forecast allows two slots on each eligible Tehran day", () => {
  const afterTuesday = Math.floor(Date.parse("2026-12-08T14:00:00Z") / 1000);
  const first = nextTelegramArticleSlot(afterTuesday);
  assert.equal(new Date(first * 1000).toISOString(), "2026-12-09T14:30:00.000Z", "next slot should be Wednesday 18:00 Tehran");
  const second = nextTelegramArticleSlot(first);
  assert.equal(new Date(second * 1000).toISOString(), "2026-12-09T14:30:00.000Z", "both daily articles share the Wednesday 18:00 Tehran batch");
});


function makeDb() {
  const rows = new Map();
  const key = (destination, entry) => String(destination) + "\u001f" + String(entry);
  return {
    rows,
    prepare(sql) {
      let values = [];
      return {
        bind(...args) { values = args; return this; },
        async first() {
          if (sql.includes("COUNT(*) AS total FROM telegram_publications")) {
            return { total: [...rows.keys()].filter(k => k.startsWith(String(values[0]) + "\u001f")).length };
          }
          if (sql.includes("MAX(sent_at) AS latest")) {
            const latest = [...rows.values()].filter(row => row.destination_id === values[0] && row.entry_kind === "article" && row.status === "sent").reduce((max, row) => Math.max(max, Number(row.sent_at || 0)), 0);
            return { latest: latest || null };
          }
          if (sql.includes("SELECT status,attempts,updated_at")) return rows.get(key(values[0], values[1])) || null;
          return null;
        },
        async all() {
          if (sql.includes("SELECT destination_id,entry_key,status,updated_at,attempts,entry_kind")) {
            return { results: [...rows.values()].filter(row => values.includes(row.destination_id)).map(row => ({
              destination_id: row.destination_id, entry_key: row.entry_key, status: row.status,
              updated_at: row.updated_at, attempts: row.attempts, entry_kind: row.entry_kind,
              last_error: row.last_error || null, poll_sent_at: row.poll_sent_at || null,
              sent_at: row.sent_at || null, created_at: row.created_at
            })) };
          }
          if (sql.includes("SELECT entry_key,sent_at FROM telegram_publications")) {
            return { results: [...rows.values()].filter(row => values.includes(row.destination_id) && row.entry_kind === "article" && row.status === "sent").map(row => ({ entry_key: row.entry_key, sent_at: row.sent_at })) };
          }
          if (sql.includes("SELECT sent_at FROM telegram_publications")) {
            return { results: [...rows.values()].filter(row => row.destination_id === values[0] && row.entry_kind === "article" && row.status === "sent").map(row => ({ sent_at: row.sent_at })) };
          }
          return { results: [] };
        },
        async run() {
          if (sql.startsWith("INSERT OR IGNORE INTO telegram_publications")) {
            const destination = values[0], type = values[1], entry = values[2], url = values[3], title = values[4];
            const hasStatus = sql.includes("status,attempts,created_at,updated_at,entry_kind");
            const isLiteralPending = sql.includes("\'pending\'");
            const status = isLiteralPending ? "pending" : (hasStatus ? values[5] : "pending");
            const created = isLiteralPending ? values[5] : (hasStatus ? values[6] : values[5]);
            const updated = isLiteralPending ? values[6] : (hasStatus ? values[7] : values[6]);
            const entryKind = isLiteralPending ? values[7] : (hasStatus ? values[8] : "unknown");
            const rowKey = key(destination, entry);
            if (!rows.has(rowKey)) rows.set(rowKey, { destination_id: destination, destination_type: type, entry_key: entry, entry_url: url, entry_title: title, status, attempts: 0, created_at: created, updated_at: updated, entry_kind: entryKind, poll_sent_at: null });
          } else if (sql.includes("SET status='pending'") && sql.includes("status='baseline'")) {
            const row = rows.get(key(values[1], values[2]));
            if (row && row.status === "baseline") { row.status = "pending"; row.updated_at = values[0]; }
          } else if (sql.includes("SET status='sending'")) {
            const row = rows.get(key(values[1], values[2]));
            if (row) { row.status = "sending"; row.attempts += 1; row.updated_at = values[0]; }
          } else if (sql.includes("SET status='sent'")) {
            const row = rows.get(key(values[3], values[4]));
            if (row) { row.status = "sent"; row.sent_at = values[0]; row.updated_at = values[1]; row.entry_kind = values[2]; }
          } else if (sql.includes("SET entry_kind=?")) {
            const row = rows.get(key(values[1], values[2]));
            if (row) row.entry_kind = values[0];
          } else if (sql.includes("SET poll_sent_at=?")) {
            const row = rows.get(key(values[1], values[2]));
            if (row) row.poll_sent_at = values[0];
          } else if (sql.includes("SET status='failed'")) {
            const row = rows.get(key(values[2], values[3]));
            if (row) { row.status = "failed"; row.last_error = values[0]; row.updated_at = values[1]; }
          }
          return { meta: { changes: 1 } };
        }
      };
    }
  };
}

function entry(id, title, category, summary, image = "") {
  const content = image ? "<img src=\"" + image + "\" />" : "<p>body</p>";
  const escaped = content.replace(/</g, "&lt;").replace(/>/g, "&gt;");
  return "<entry><id>" + id + "</id><title>" + title + "</title><link rel=\"alternate\" href=\"" + id + "\"/><category term=\"" + category + "\"/><summary>" + summary + "</summary><content>" + escaped + "</content></entry>";
}
function feed(entries) { return "<feed>" + entries.join("") + "</feed>"; }
async function runScheduled(env) {
  let pending;
  await worker.scheduled({}, env, { waitUntil(promise) { pending = promise; } });
  if (pending) await pending;
}

async function runScheduledAt(env, isoTime) {
  const RealDate = globalThis.Date;
  const fixedTime = RealDate.parse(isoTime);
  globalThis.Date = class extends RealDate {
    constructor(...args) { super(...(args.length ? args : [fixedTime])); }
    static now() { return fixedTime; }
  };
  try {
    await runScheduled(env);
  } finally {
    globalThis.Date = RealDate;
  }
}

test("baseline, channel/group publishing and deduplication", async () => {
  const db = makeDb();
  let xml = feed([
    entry("https://noysdc.ir/old/", "قدیمی", "magazine", "خلاصه"),
    entry("https://noysdc.ir/old-pod/", "قدیمی پادکست", "podcast", "خلاصه")
  ]);
  const calls = [];
  globalThis.fetch = async (url, options = {}) => {
    if (String(url) === "https://noysdc.ir/feed.xml") return new Response(xml, { status: 200 });
    const method = String(url).split("/").pop();
    calls.push({ method, payload: JSON.parse(options.body || "{}") });
    return new Response(JSON.stringify({ ok: true, result: { message_id: calls.length } }), {
      status: 200, headers: { "content-type": "application/json" }
    });
  };
  const env = {
    DB: db, TELEGRAM_BOT_TOKEN: "test", TELEGRAM_AUTO_PUBLISH: "true",
    TELEGRAM_CHANNEL_ID: "@noys-test", TELEGRAM_GROUP_ID: "-1001234567890"
  };
  await runScheduledAt(env, "2026-12-08T14:30:00Z");
  assert.equal(calls.length, 0, "first run must seed a baseline, not publish old backlog");
  assert.equal(db.rows.size, 4, "each entry must be recorded separately for each destination");
  assert.ok([...db.rows.values()].filter(row => row.entry_kind === "article").every(row => row.status === "baseline"));
  assert.ok([...db.rows.values()].filter(row => row.entry_kind === "podcast").every(row => row.status === "baseline"));

  xml = feed([
    entry("https://noysdc.ir/new-ep/", "اپیزود تازه", "podcast", "خلاصه تازه", "https://noysdc.ir/cover.webp"),
    entry("https://noysdc.ir/old/", "قدیمی", "magazine", "خلاصه"),
    entry("https://noysdc.ir/old-pod/", "قدیمی پادکست", "podcast", "خلاصه")
  ]);
  await runScheduledAt(env, "2026-12-08T14:30:00Z");
  assert.equal(calls.length, 3, "new episode must produce two announcements and one group poll");
  const posts = calls.filter(call => call.method === "sendPhoto");
  const polls = calls.filter(call => call.method === "sendPoll");
  assert.equal(posts.length, 2, "one episode announcement per destination");
  assert.equal(polls.length, 1, "one poll should be sent to the group");
  assert.deepEqual(posts.map(call => call.payload.chat_id).sort(), ["-1001234567890", "@noys-test"].sort());
  assert.ok(posts.every(call => call.payload.caption.includes("https://noysdc.ir/new-ep/")));
  assert.ok(posts.every(call => !("audio" in call.payload) && !("document" in call.payload)));
  assert.equal(polls[0].payload.chat_id, "-1001234567890");

  await runScheduledAt(env, "2026-12-08T14:30:00Z");
  assert.equal(calls.length, 3, "a repeated feed check must not duplicate the episode or its poll");
  assert.equal([...db.rows.values()].filter(row => row.status === "sent").length, 2);
});

test("automatic publishing sends at most two articles per eligible Tehran day while new episodes publish immediately", async () => {
  const db = makeDb();
  const oldArticle = "https://noysdc.ir/archive-article/";
  const firstArticle = "https://noysdc.ir/first-new-article/";
  const secondArticle = "https://noysdc.ir/second-new-article/";
  const thirdArticle = "https://noysdc.ir/third-new-article/";
  const oldEpisode = "https://noysdc.ir/archive-episode/";
  const newEpisode = "https://noysdc.ir/new-episode/";
  let xml = feed([entry(oldArticle, "قدیمی", "article", "خلاصه"), entry(oldEpisode, "اپیزود قدیمی", "podcast", "خلاصه")]);
  const calls = [];
  globalThis.fetch = async (url, options = {}) => {
    if (String(url) === "https://noysdc.ir/feed.xml") return new Response(xml, { status: 200 });
    const method = String(url).split("/").pop();
    calls.push({ method, payload: JSON.parse(options.body || "{}") });
    return new Response(JSON.stringify({ ok: true, result: { message_id: calls.length } }), { status: 200 });
  };
  const env = { DB: db, TELEGRAM_BOT_TOKEN: "test", TELEGRAM_AUTO_PUBLISH: "true", TELEGRAM_CHANNEL_ID: "@noys-test", TELEGRAM_GROUP_ID: "-1001234567890" };
  await runScheduledAt(env, "2026-12-12T14:30:00Z");
  assert.equal(calls.length, 0, "first run must not publish the existing article archive");
  assert.ok([...db.rows.values()].filter(row => row.entry_url === oldArticle).every(row => row.status === "baseline"));
  assert.ok([...db.rows.values()].filter(row => row.entry_url === oldEpisode).every(row => row.status === "baseline"));
  xml = feed([entry(firstArticle, "مقاله اول", "article", "خلاصه"), entry(oldArticle, "قدیمی", "article", "خلاصه"), entry(oldEpisode, "اپیزود قدیمی", "podcast", "خلاصه")]);
  await runScheduledAt(env, "2026-12-12T14:30:00Z");
  assert.equal(calls.length, 2, "the first new article is sent to both destinations");
  xml = feed([entry(newEpisode, "اپیزود تازه", "podcast", "خلاصه"), entry(thirdArticle, "مقاله سوم", "article", "خلاصه"), entry(secondArticle, "مقاله دوم", "article", "خلاصه"), entry(firstArticle, "مقاله اول", "article", "خلاصه"), entry(oldArticle, "قدیمی", "article", "خلاصه"), entry(oldEpisode, "اپیزود قدیمی", "podcast", "خلاصه")]);
  await runScheduledAt(env, "2026-12-12T14:30:00Z");
  assert.equal(calls.length, 7, "the second article is sent to both destinations and the episode is announced with a group poll");
  assert.equal(calls.filter(call => call.method === "sendPoll").length, 1);
  const secondRows = [...db.rows.values()].filter(row => row.entry_url === secondArticle);
  assert.equal(secondRows.length, 2);
  assert.ok(secondRows.every(row => row.status === "sent"), "the second article is also sent on the same eligible day");
  const deferredRows = [...db.rows.values()].filter(row => row.entry_url === thirdArticle);
  assert.equal(deferredRows.length, 2);
  assert.ok(deferredRows.every(row => row.status === "pending"), "the third article stays queued after the two-article daily limit");
  const episodeRows = [...db.rows.values()].filter(row => row.entry_url === newEpisode);
  assert.ok(episodeRows.every(row => row.status === "sent"));
});
test("automatic articles wait for Tehran slots while podcast episodes remain immediate", async () => {
  const db = makeDb();
  const oldArticle = "https://noysdc.ir/schedule-old-article/";
  const newArticle = "https://noysdc.ir/schedule-new-article/";
  const oldEpisode = "https://noysdc.ir/schedule-old-episode/";
  const newEpisode = "https://noysdc.ir/schedule-new-episode/";
  let xml = feed([
    entry(oldArticle, "مقاله قدیمی", "article", "خلاصه"),
    entry(oldEpisode, "اپیزود قدیمی", "podcast", "خلاصه")
  ]);
  const calls = [];
  globalThis.fetch = async (url, options = {}) => {
    if (String(url) === "https://noysdc.ir/feed.xml") return new Response(xml, { status: 200 });
    const method = String(url).split("/").pop();
    calls.push({ method, payload: JSON.parse(options.body || "{}") });
    return new Response(JSON.stringify({ ok: true, result: { message_id: calls.length } }), { status: 200 });
  };
  const env = {
    DB: db, TELEGRAM_BOT_TOKEN: "test", TELEGRAM_AUTO_PUBLISH: "true",
    TELEGRAM_CHANNEL_ID: "@noys-test", TELEGRAM_GROUP_ID: "-1001234567890"
  };

  await runScheduledAt(env, "2026-12-08T14:30:00Z"); // Tuesday, 18:00 in Tehran.
  xml = feed([
    entry(newArticle, "مقاله تازه", "article", "خلاصه"),
    entry(newEpisode, "اپیزود تازه", "podcast", "خلاصه"),
    entry(oldArticle, "مقاله قدیمی", "article", "خلاصه"),
    entry(oldEpisode, "اپیزود قدیمی", "podcast", "خلاصه")
  ]);
  await runScheduledAt(env, "2026-12-08T14:30:00Z");
  assert.equal(calls.length, 3, "Tuesday must publish the episode and poll, but hold the article");
  assert.ok(calls.every(call => !JSON.stringify(call.payload).includes(newArticle)));
  assert.equal([...db.rows.values()].filter(row => row.entry_url === newArticle).length, 2);
  assert.ok([...db.rows.values()].filter(row => row.entry_url === newArticle).every(row => row.status === "pending"));

  await runScheduledAt(env, "2026-12-12T15:05:00Z"); // Saturday, 18:35 in Tehran: outside the publishing window.
  assert.equal(calls.length, 3, "missed articles must remain queued outside the 18:00–18:30 window");
  assert.ok([...db.rows.values()].filter(row => row.entry_url === newArticle).every(row => row.status === "pending"));

  await runScheduledAt(env, "2026-12-14T14:30:00Z"); // Monday, 18:00 in Tehran.
  assert.equal(calls.length, 5, "the oldest queued article is recovered at the next eligible publishing window");
  assert.equal(calls.filter(call => JSON.stringify(call.payload).includes(newArticle)).length, 2);
  assert.equal([...db.rows.values()].filter(row => row.entry_url === newArticle).every(row => row.status === "sent"), true);
});

test("publishing remains disabled unless explicitly enabled", async () => {
  let fetched = false;
  globalThis.fetch = async () => { fetched = true; throw new Error("unexpected fetch"); };
  await runScheduled({
    DB: makeDb(), TELEGRAM_BOT_TOKEN: "test", TELEGRAM_CHANNEL_ID: "@noys",
    TELEGRAM_AUTO_PUBLISH: "false"
  });
  assert.equal(fetched, false);
});

test("daily weekly and monthly admin report commands return combined analytics", async () => {
  const originalFetch = globalThis.fetch;
  const calls = [];
  const DB = {
    prepare(sql) {
      let values = [];
      const query = {
        bind(...args) { values = args; return query; },
        async first() {
          if (sql.includes("COUNT(*) AS total_views")) return { total_views: 42, unique_visitors: 18, pages_count: 7 };
          if (sql.includes("COUNT(DISTINCT visitor_hash) AS total")) return { total: 6 };
          if (sql.includes("SUM(CASE WHEN event_type='ad_impression'")) return { impressions: 9, clicks: 2 };
          if (sql.includes("COUNT(*) AS total FROM comments")) return { total: 1 };
          if (sql.includes("COUNT(*) AS total FROM contact_requests")) return { total: 2 };
          if (sql.includes("COALESCE(SUM(CAST(json_extract")) return { total: 1200 };
          if (sql.includes("COUNT(*) AS total")) return { total: 3, average_results: 1.5 };
          return { total: 0 };
        },
        async all() { return { results: [] }; }
      };
      return query;
    }
  };
  globalThis.fetch = async (url, options = {}) => {
    calls.push({ url: String(url), payload: JSON.parse(options.body || "{}") });
    return new Response(JSON.stringify({ ok: true, result: { message_id: calls.length } }), { status: 200, headers: { "content-type": "application/json" } });
  };
  const env = {
    DB, TELEGRAM_BOT_TOKEN: "test", TELEGRAM_CHAT_ID: "12345",
    TELEGRAM_WEBHOOK_SECRET: "webhook-secret", COMMENTS_ACTION_SECRET: "test-action-secret"
  };
  try {
    for (const [index, command, label] of [[1, "/daily", "۲۴ ساعت اخیر"], [2, "/weekly", "۷ روز اخیر"], [3, "/monthly", "۳۰ روز اخیر"]]) {
      const response = await worker.fetch(
        new Request("https://noysdc-ir-core.younes-shojaei.workers.dev/api/v1/telegram/webhook", {
          method: "POST",
          headers: { "content-type": "application/json", "X-Telegram-Bot-Api-Secret-Token": "webhook-secret" },
          body: JSON.stringify({ update_id: 9100 + index, message: { text: command, chat: { id: 12345 }, from: { id: 12345 } } })
        }),
        env
      );
      assert.equal(response.status, 200);
    }
    assert.equal(calls.length, 3);
    assert.ok(calls.every(call => call.payload.text.includes("بازدید صفحه: ۴۲")));
    assert.ok(calls[0].payload.text.includes("۲۴ ساعت اخیر"));
    assert.ok(calls[1].payload.text.includes("۷ روز اخیر"));
    assert.ok(calls[2].payload.text.includes("۳۰ روز اخیر"));
    assert.ok(calls.every(call => call.payload.text.includes("کلیک تبلیغ: ۲")));
  } finally { globalThis.fetch = originalFetch; }
});
test("webhook setup endpoint returns JSON 401 without an admin session", async () => {
  const response = await worker.fetch(
    new Request("https://noysdc-ir-core.younes-shojaei.workers.dev/admin/api/telegram-webhook/setup"),
    { DB: makeDb(), ADMIN_PIN: "12345678", RATE_LIMIT_SECRET: "test-rate-secret" }
  );
  assert.equal(response.status, 401);
  assert.match(response.headers.get("content-type") || "", /application\/json/i);
  const body = await response.json();
  assert.equal(body.error, "Unauthorized");
});

test("a selected existing archive article is sent once to channel and group", async () => {
  const db = makeDb();
  const selectedUrl = "https://noysdc.ir/baghdad-country-club/";
  const oldUrl = "https://noysdc.ir/old/";
  const xml = feed([
    entry(oldUrl, "قدیمی", "magazine", "خلاصه"),
    entry(selectedUrl, "کانتری کلاب بغداد", "magazine", "خلاصه آزمایشی")
  ]);
  const calls = [];
  globalThis.fetch = async (url, options = {}) => {
    if (String(url) === "https://noysdc.ir/feed.xml") return new Response(xml, { status: 200 });
    const method = String(url).split("/").pop();
    calls.push({ method, payload: JSON.parse(options.body || "{}") });
    return new Response(JSON.stringify({ ok: true, result: { message_id: calls.length } }), {
      status: 200, headers: { "content-type": "application/json" }
    });
  };
  const env = {
    DB: db, TELEGRAM_BOT_TOKEN: "test", TELEGRAM_AUTO_PUBLISH: "true",
    TELEGRAM_CHANNEL_ID: "@noys-test", TELEGRAM_GROUP_ID: "-1001234567890",
    TELEGRAM_TEST_URL: selectedUrl
  };

  await runScheduledAt(env, "2026-12-12T14:30:00Z");
  assert.equal(calls.length, 2);
  assert.ok(calls.every(call => call.method === "sendMessage"));
  assert.ok(calls.every(call => call.payload.text.includes(selectedUrl)));
  const selectedRows = [...db.rows.values()].filter(row => row.entry_url === selectedUrl);
  const oldRows = [...db.rows.values()].filter(row => row.entry_url === oldUrl);
  assert.equal(selectedRows.length, 2);
  assert.ok(selectedRows.every(row => row.status === "sent"));
  assert.equal(oldRows.length, 2);
  assert.ok(oldRows.every(row => row.status === "baseline"));

  await runScheduledAt(env, "2026-12-12T14:30:00Z");
  assert.equal(calls.length, 2, "selected archive article must not be sent twice");
});

test("manual Telegram publish command sends one selected article immediately when auto publishing is disabled", async () => {
  const db = makeDb();
  const selectedUrl = "https://noysdc.ir/manual-test/";
  const oldUrl = "https://noysdc.ir/old/";
  const xml = feed([
    entry(oldUrl, "قدیمی", "magazine", "خلاصه"),
    entry(selectedUrl, "مقاله انتخابی", "magazine", "خلاصه انتخابی")
  ]);
  const calls = [];
  globalThis.fetch = async (url, options = {}) => {
    if (String(url) === "https://noysdc.ir/feed.xml") return new Response(xml, { status: 200 });
    const method = String(url).split("/").pop();
    calls.push({ method, payload: JSON.parse(options.body || "{}") });
    return new Response(JSON.stringify({ ok: true, result: { message_id: calls.length } }), {
      status: 200, headers: { "content-type": "application/json" }
    });
  };
  const env = {
    DB: db, TELEGRAM_BOT_TOKEN: "test", TELEGRAM_AUTO_PUBLISH: "false",
    TELEGRAM_CHANNEL_ID: "@noys-test", TELEGRAM_GROUP_ID: "-1001234567890",
    TELEGRAM_CHAT_ID: "12345", TELEGRAM_WEBHOOK_SECRET: "webhook-secret",
    COMMENTS_ACTION_SECRET: "test-action-secret"
  };
  const response = await worker.fetch(
    new Request("https://noysdc-ir-core.younes-shojaei.workers.dev/api/v1/telegram/webhook", {
      method: "POST",
      headers: { "content-type": "application/json", "X-Telegram-Bot-Api-Secret-Token": "webhook-secret" },
      body: JSON.stringify({
        update_id: 9001,
        message: { text: "/publish " + selectedUrl, chat: { id: 12345 }, from: { id: 12345 } }
      })
    }),
    env
  );
  assert.equal(response.status, 200);
  assert.equal(calls.length, 3, "one response to the admin plus one post per destination");
  const publicationCalls = calls.filter(call => call.payload.chat_id !== 12345);
  assert.equal(publicationCalls.length, 2);
  assert.ok(publicationCalls.every(call => call.payload.text.includes(selectedUrl)));
  assert.deepEqual(publicationCalls.map(call => call.payload.chat_id).sort(), ["-1001234567890", "@noys-test"].sort());
  const selectedRows = [...db.rows.values()].filter(row => row.entry_url === selectedUrl);
  const oldRows = [...db.rows.values()].filter(row => row.entry_url === oldUrl);
  assert.equal(selectedRows.length, 2);
  assert.ok(selectedRows.every(row => row.status === "sent"));
  assert.equal(oldRows.length, 2);
  assert.ok(oldRows.every(row => row.status === "baseline"), "unselected archive entries stay excluded from automatic backlog");

  await worker.fetch(
    new Request("https://noysdc-ir-core.younes-shojaei.workers.dev/api/v1/telegram/webhook", {
      method: "POST",
      headers: { "content-type": "application/json", "X-Telegram-Bot-Api-Secret-Token": "webhook-secret" },
      body: JSON.stringify({
        update_id: 9002,
        message: { text: "/publish " + selectedUrl, chat: { id: 12345 }, from: { id: 12345 } }
      })
    }),
    env
  );
  assert.equal(calls.filter(call => call.payload.chat_id !== 12345).length, 2, "manual command must not duplicate a sent article");
});


test("automatic article publishing catches up after a missed Tehran slot", async () => {
  const db = makeDb();
  const oldArticle = "https://noysdc.ir/catchup-old/";
  const newArticle = "https://noysdc.ir/catchup-new/";
  let xml = feed([entry(oldArticle, "قدیمی", "article", "خلاصه")]);
  const calls = [];
  globalThis.fetch = async (url, options = {}) => {
    if (String(url) === "https://noysdc.ir/feed.xml") return new Response(xml, { status: 200 });
    calls.push({ method: String(url).split("/").pop(), payload: JSON.parse(options.body || "{}") });
    return new Response(JSON.stringify({ ok: true, result: { message_id: calls.length } }), { status: 200 });
  };
  const env = {
    DB: db, TELEGRAM_BOT_TOKEN: "test", TELEGRAM_AUTO_PUBLISH: "true",
    TELEGRAM_CHANNEL_ID: "@noys-test", TELEGRAM_GROUP_ID: "-1001234567890"
  };

  await runScheduledAt(env, "2026-12-08T14:30:00Z");
  xml = feed([entry(newArticle, "مقاله عقب‌افتاده", "article", "خلاصه"), entry(oldArticle, "قدیمی", "article", "خلاصه")]);
  await runScheduledAt(env, "2026-12-08T14:35:00Z");
  assert.equal(calls.length, 0, "new article must wait for its first scheduled slot");

  // Saturday 18:30 Tehran: recover the missed 18:00 slot on the next Cron run.
  await runScheduledAt(env, "2026-12-12T15:00:00Z");
  assert.equal(calls.length, 2, "one overdue article is sent to each configured destination");
  assert.ok(calls.every(call => call.payload.text.includes(newArticle)));
  assert.ok([...db.rows.values()].filter(row => row.entry_url === newArticle).every(row => row.status === "sent"));
});
