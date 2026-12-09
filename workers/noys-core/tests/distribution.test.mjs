import assert from "node:assert/strict";
import { test } from "node:test";
import { discoverNewDistributionContent, handleDistributionApi, distributionDashboard } from "../distribution.js";

const contentIndex = {
  articles: [{ title: "مقاله آزمایشی", description: "شرح مقاله", url: "https://noysdc.ir/article/test/" }],
  podcasts: [{ title: "اپیزود آزمایشی", description: "شرح اپیزود", url: "https://noysdc.ir/podcast/test/" }],
  series: [{ title: "پرونده آزمایشی", description: "شرح پرونده", url: "https://noysdc.ir/cases/test/" }]
};
function request(path, method = "GET", body) {
  return new Request("https://desk.noysdc.ir" + path, {
    method,
    headers: method === "POST" ? { origin: "https://desk.noysdc.ir", "content-type": "application/json" } : {},
    body: method === "POST" ? JSON.stringify(body || {}) : undefined
  });
}
function mockDb() {
  const rows = [];
  let nextId = 1;
  return {
    rows,
    prepare(sql) {
      let args = [];
      const query = {
        bind(...values) { args = values; return query; },
        async all() { return { results: sql.includes("FROM distribution_discovery_items") ? [] : rows.slice() }; },
        async first() {
          if (sql.includes("WHERE source_url=? AND platform=?")) return rows.find(x => x.source_url === args[0] && x.platform === args[1]) || null;
          if (sql.includes("WHERE id=?")) return rows.find(x => x.id === args[0]) || null;
          return null;
        },
        async run() {
          if (sql.startsWith("INSERT INTO distribution_queue")) {
            let row = rows.find(x => x.source_url === args[0] && x.platform === args[3]);
            if (row) { row.content_text = args[4] || row.content_text; row.updated_at = args[7]; }
            else {
              row = { id: nextId++, source_kind: args[0], source_url: args[1], source_title: args[2], platform: args[3], status: "pending", content_text: args[4], scheduled_at: args[5], published_url: null, metrics_json: "{}", created_at: args[6], updated_at: args[7] };
              rows.push(row);
            }
            return { meta: { changes: 1 } };
          }
          if (sql.startsWith("UPDATE distribution_queue")) {
            const row = rows.find(x => x.id === args[5]);
            if (!row) return { meta: { changes: 0 } };
            [row.status, row.scheduled_at] = [args[0], args[1]];
            if (args[2]) row.published_url = args[2];
            row.metrics_json = args[3]; row.updated_at = args[4];
            return { meta: { changes: 1 } };
          }
          if (sql.startsWith("DELETE FROM distribution_queue")) {
            const i = rows.findIndex(x => x.id === args[0]);
            if (i < 0) return { meta: { changes: 0 } };
            rows.splice(i, 1); return { meta: { changes: 1 } };
          }
          return { meta: { changes: 0 } };
        }
      };
      return query;
    }
  };
}
function mockDiscoveryDb() {
  const state = { initialized: 0, updated_at: 1700000000 };
  const seen = new Map();
  const rows = [];
  return {
    rows,
    prepare(sql) {
      let args = [];
      const query = {
        bind(...values) { args = values; return query; },
        async all() { return { results: [...seen.values()] }; },
        async first() {
          if (sql.includes("SELECT initialized,updated_at FROM distribution_discovery_state")) return state;
          if (sql.includes("MIN(first_seen_at)")) return { baseline_at: seen.size ? Math.min(...[...seen.values()].map(row => row.first_seen_at)) : state.updated_at };
          if (sql.includes("SELECT source_url FROM distribution_discovery_items")) return seen.has(args[0]) ? { source_url: args[0] } : null;
          return null;
        },
        async run() {
          if (sql.startsWith("INSERT OR IGNORE INTO distribution_discovery_state")) return { meta: { changes: 1 } };
          if (sql.startsWith("INSERT OR IGNORE INTO distribution_discovery_items")) {
            if (!seen.has(args[0])) seen.set(args[0], { source_url: args[0], source_kind: args[1], first_seen_at: args[2], auto_queued: args[3] });
            return { meta: { changes: 1 } };
          }
          if (sql.startsWith("UPDATE distribution_discovery_state")) { state.initialized = 1; state.updated_at = args[0]; return { meta: { changes: 1 } }; }
          if (sql.startsWith("INSERT OR IGNORE INTO distribution_queue")) {
            if (!rows.some(row => row.source_url === args[1] && row.platform === args[3])) {
              rows.push({ source_kind: args[0], source_url: args[1], source_title: args[2], platform: args[3], status: "pending", content_text: args[4] });
            }
            return { meta: { changes: 1 } };
          }
          return { meta: { changes: 0 } };
        }
      };
      return query;
    }
  };
}
test("scheduled discovery baselines existing content and queues only future additions for manual approval", async () => {
  const originalFetch = globalThis.fetch;
  let index = { articles: [{ title: "مقاله قدیمی", description: "قدیمی", url: "https://noysdc.ir/article/old/", date: "2020-01-01" }], podcasts: [], series: [] };
  globalThis.fetch = async () => new Response(JSON.stringify(index), { headers: { "content-type": "application/json" } });
  const DB = mockDiscoveryDb(), env = { DB };
  try {
    const baseline = await discoverNewDistributionContent(env);
    assert.equal(baseline.initialized, true);
    assert.equal(baseline.baseline_items, 1);
    assert.equal(DB.rows.length, 0, "existing content must not be dumped into the queue");
    index.articles.push({ title: "مقاله تازه", description: "تازه", url: "https://noysdc.ir/article/new/", date: new Date(Date.now() + 86400000).toISOString() });
    const next = await discoverNewDistributionContent(env);
    assert.equal(next.discovered_items, 1);
    assert.equal(next.queued_items, 4);
    assert.equal(next.baseline_backfilled_items, 0);
    assert.deepEqual(DB.rows.map(row => row.platform).sort(), ["instagram", "newsletter", "telegram", "threads"]);
    assert.ok(DB.rows.every(row => row.status === "pending"));
    assert.ok(DB.rows.every(row => row.content_text.length > 0));
    const repeated = await discoverNewDistributionContent(env);
    assert.equal(repeated.discovered_items, 0);
    assert.equal(DB.rows.length, 4, "the same source must not be queued twice");
  } finally { globalThis.fetch = originalFetch; }
});
test("same-day content needs an explicit time after baseline; date-only entries remain protected archive", async () => {
  const originalFetch = globalThis.fetch;
  const originalNow = Date.now;
  const baselineMs = Date.parse("2026-12-09T08:00:00.000Z");
  Date.now = () => baselineMs;
  let index = { articles: [{ title: "مقاله مبنا", description: "قدیمی", url: "https://noysdc.ir/article/baseline/" }], podcasts: [], series: [] };
  globalThis.fetch = async () => new Response(JSON.stringify(index), { headers: { "content-type": "application/json" } });
  const DB = mockDiscoveryDb();
  try {
    await discoverNewDistributionContent({ DB });
    index.articles.push(
      { title: "مقاله تازه همان روز", description: "تازه", url: "https://noysdc.ir/article/same-day-new/", date: new Date(baselineMs + 60 * 60 * 1000).toISOString() },
      { title: "آرشیو همان روز بدون ساعت", description: "آرشیو", url: "https://noysdc.ir/article/same-day-archive/", date: "2026-12-09" }
    );
    const result = await discoverNewDistributionContent({ DB });
    assert.equal(result.discovered_items, 1, "a same-day timestamp after the baseline must be discovered");
    assert.equal(result.queued_items, 4);
    assert.equal(result.baseline_backfilled_items, 1, "a date-only same-day entry cannot safely be distinguished from the archive");
    assert.ok(DB.rows.every(row => row.source_url === "https://noysdc.ir/article/same-day-new/"));
  } finally {
    globalThis.fetch = originalFetch;
    Date.now = originalNow;
  }
});

test("late-arriving archive and undated content are backfilled without automatic queueing", async () => {
  const originalFetch = globalThis.fetch;
  let index = { articles: [{ title: "محتوای اولیه", description: "قدیمی", url: "https://noysdc.ir/article/initial/", date: "2020-01-01" }], podcasts: [], series: [] };
  globalThis.fetch = async () => new Response(JSON.stringify(index), { headers: { "content-type": "application/json" } });
  const DB = mockDiscoveryDb();
  try {
    await discoverNewDistributionContent({ DB });
    index.articles.push({ title: "مقاله قدیمی جاافتاده", description: "آرشیو", url: "https://noysdc.ir/article/missed-old/", date: "2022-04-10" });
    index.articles.push({ title: "محتوای بدون تاریخ", description: "نامشخص", url: "https://noysdc.ir/article/undated/" });
    const result = await discoverNewDistributionContent({ DB });
    assert.equal(result.baseline_backfilled_items, 2);
    assert.equal(result.queued_items, 0);
    assert.equal(DB.rows.length, 0, "old and undated entries must never be auto-queued");
  } finally { globalThis.fetch = originalFetch; }
});

test("automatic Threads discovery uses a source-grounded Gemini draft when available", async () => {
  const originalFetch = globalThis.fetch;
  const body = "جزئیات مستند این پرونده نشان می‌دهد تصمیمی که در ابتدا ساده به نظر می‌رسید، پیامدهای مهمی برای افراد درگیر داشت. ".repeat(8);
  let index = { articles: [{ title: "مقاله قدیمی", description: "قدیمی", url: "https://noysdc.ir/article/old/" }], podcasts: [], series: [] };
  globalThis.fetch = async (url, options = {}) => {
    if (url === "https://noysdc.ir/social-content.json") {
      return new Response(JSON.stringify(index), { headers: { "content-type": "application/json" } });
    }
    if (url === "https://noysdc.ir/article/new/") {
      return new Response('<article><div class="post-markdown-body">' + body + '</div></article>', { status: 200 });
    }
    if (String(url).includes("generativelanguage.googleapis.com")) {
      const generated = "در متن اصلی، یک تصمیم مشخص مسیر ماجرا را عوض می‌کند. جزئیات مستند و پیامدهای همان تصمیم در ادامه روایت روشن می‌شود.";
      return new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: JSON.stringify({ posts: [generated] }) }] } }] }), { status: 200 });
    }
    throw new Error("unexpected fetch: " + url);
  };
  try {
    const DB = mockDiscoveryDb();
    await discoverNewDistributionContent({ DB, GEMINI_API_KEY: "test-key" });
    index = { articles: [{ title: "مقاله تازه", description: "خلاصه کوتاه", url: "https://noysdc.ir/article/new/", date: new Date(Date.now() + 86400000).toISOString() }], podcasts: [], series: [] };
    await discoverNewDistributionContent({ DB, GEMINI_API_KEY: "test-key" });
    const thread = DB.rows.find(row => row.platform === "threads");
    assert.ok(thread);
    assert.match(thread.content_text, /یک تصمیم مشخص مسیر ماجرا را عوض می‌کند/);
    assert.doesNotMatch(thread.content_text, /^مقاله تازه/);
    assert.ok(thread.content_text.includes("https://noysdc.ir/article/new/"));
  } finally { globalThis.fetch = originalFetch; }
});

test("distribution source status reports the live catalogue and discovery state without mutating data", async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async () => new Response(JSON.stringify(contentIndex), { headers: { "content-type": "application/json" } });
  const DB = mockDb();
  try {
    const response = await handleDistributionApi(request("/admin/api/distribution/status"), { DB }, "/admin/api/distribution/status");
    const data = await response.json();
    assert.equal(response.status, 200);
    assert.deepEqual(data.catalogue, { articles: 1, podcasts: 1, series: 1, total: 3 });
    assert.equal(data.discovery.available, true);
    assert.equal(data.discovery.initialized, false);
    assert.equal(data.discovery.untracked_items, 3);
    assert.equal(data.discovery.missing_items.length, 3);
    assert.equal(DB.rows.length, 0, "status inspection must be read-only");
  } finally { globalThis.fetch = originalFetch; }
});
test("distribution content endpoint reads only published NOYS sources", async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async () => new Response(JSON.stringify(contentIndex), { headers: { "content-type": "application/json" } });
  try {
    const response = await handleDistributionApi(request("/admin/api/distribution/content"), { DB: mockDb() }, "/admin/api/distribution/content");
    const data = await response.json();
    assert.equal(response.status, 200);
    assert.equal(data.content.articles[0].kind, "article");
    assert.equal(data.content.podcasts[0].kind, "podcast");
  } finally { globalThis.fetch = originalFetch; }
});
test("distribution queue validates platform and source before saving", async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async () => new Response(JSON.stringify(contentIndex), { headers: { "content-type": "application/json" } });
  const env = { DB: mockDb() };
  try {
    const bad = await handleDistributionApi(request("/admin/api/distribution/queue", "POST", { kind: "article", url: "https://noysdc.ir/article/test/", platform: "myspace" }), env, "/admin/api/distribution/queue");
    assert.equal(bad.status, 400);
    const missing = await handleDistributionApi(request("/admin/api/distribution/queue", "POST", { kind: "article", url: "https://noysdc.ir/missing/", platform: "threads" }), env, "/admin/api/distribution/queue");
    assert.equal(missing.status, 404);
    const good = await handleDistributionApi(request("/admin/api/distribution/queue", "POST", { kind: "article", url: "https://noysdc.ir/article/test/", platform: "threads", content_text: "متن آماده" }), env, "/admin/api/distribution/queue");
    const data = await good.json();
    assert.equal(good.status, 200);
    assert.equal(data.item.status, "pending");
    assert.equal(data.item.platform, "threads");
    assert.equal(data.item.content_text, "متن آماده");
  } finally { globalThis.fetch = originalFetch; }
});
test("distribution queue updates status, schedule and HTTPS publication link", async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async () => new Response(JSON.stringify(contentIndex), { headers: { "content-type": "application/json" } });
  const DB = mockDb(), env = { DB };
  try {
    await handleDistributionApi(request("/admin/api/distribution/queue", "POST", { kind: "article", url: "https://noysdc.ir/article/test/", platform: "x", content_text: "post" }), env, "/admin/api/distribution/queue");
    const skippedApproval = await handleDistributionApi(request("/admin/api/distribution/update", "POST", { id: 1, status: "published", published_url: "https://x.com/noys/status/1" }), env, "/admin/api/distribution/update");
    assert.equal(skippedApproval.status, 409, "pending content must not jump directly to published");
    await handleDistributionApi(request("/admin/api/distribution/update", "POST", { id: 1, status: "approved" }), env, "/admin/api/distribution/update");
    const response = await handleDistributionApi(request("/admin/api/distribution/update", "POST", { id: 1, status: "published", published_url: "https://x.com/noys/status/1", metrics: { views: 10, clicks: -1 } }), env, "/admin/api/distribution/update");
    const data = await response.json();
    assert.equal(response.status, 200);
    assert.equal(data.item.status, "published");
    assert.equal(data.item.published_url, "https://x.com/noys/status/1");
    assert.equal(JSON.parse(data.item.metrics_json).views, 10);
    assert.equal(JSON.parse(data.item.metrics_json).clicks, undefined);
  } finally { globalThis.fetch = originalFetch; }
});
test("distribution dashboard keeps manual publishing explicit and exposes all six destinations", () => {
  const page = distributionDashboard();
  assert.match(page.content, /Threads/);
  assert.match(page.content, /value="instagram"/);
  assert.match(page.content, /value="x">X/);
  assert.match(page.content, /Substack/);
  assert.match(page.content, /تلگرام/);
  assert.match(page.content, /خبرنامه/);
  assert.match(page.content, /محتوای تازه به‌صورت خودکار در صف انتظار تأیید قرار می‌گیرد/);
  assert.match(page.script, /admin\/api\/distribution\/queue/);
  assert.match(page.script, /صف توزیع به‌روزرسانی شد/);
  assert.match(page.script, /خطا در دریافت محتوای منتشرشده/);
});

test("distribution dashboard merges Telegram automatic forecasts into the unified queue without presenting them as confirmed", () => {
  const page = distributionDashboard();
  assert.match(page.content, /صف یکپارچه توزیع/);
  assert.match(page.script, /telegramUpcoming=\[\]/);
  assert.match(page.script, /for\(const item of telegramUpcoming\)/);
  assert.match(page.script, /پیش‌بینی‌شده · غیرقطعی/);
  assert.match(page.script, /تلگرام · .* · خودکار/);
  assert.match(page.script, /مشاهده در تقویم/);
  assert.match(page.script, /telegramUpcoming=\[\];renderQueue\(\)/);
  assert.match(page.content, /سوابق ارسال تلگرام/);
  assert.match(page.content, /زمان ارسال \/ آخرین تغییر/);
  assert.match(page.script, /slice\(0,100\)/);
  assert.match(page.script, /item\.sent_at\|\|item\.updated_at/);
});
