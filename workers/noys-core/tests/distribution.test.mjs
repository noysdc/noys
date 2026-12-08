import assert from "node:assert/strict";
import { test } from "node:test";
import { handleDistributionApi, distributionDashboard } from "../distribution.js";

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
        async all() { return { results: rows.slice() }; },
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
test("distribution dashboard keeps manual publishing explicit and exposes all five destinations", () => {
  const page = distributionDashboard();
  assert.match(page.content, /Threads/);\n  assert.match(page.content, /value="instagram"/);
  assert.match(page.content, /value="x">X/);
  assert.match(page.content, /Substack/);
  assert.match(page.content, /تلگرام/);
  assert.match(page.content, /خبرنامه/);
  assert.match(page.content, /زمان‌بندی در این صف یادآوری است، نه انتشار خودکار/);
  assert.match(page.script, /admin\/api\/distribution\/queue/);
});
