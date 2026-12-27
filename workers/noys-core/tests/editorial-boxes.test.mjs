import assert from "node:assert/strict";
import { test } from "node:test";
import { editorialBoxesDashboard, handleEditorialBoxesApi, publicEditorialBoxes } from "../editorial-boxes.js";

function database(rows = []) {
  const calls = [];
  return {
    calls,
    prepare(sql) {
      let values = [];
      return {
        bind(...args) { values = args; return this; },
        async all() { calls.push({ sql, values }); return { results: rows }; },
        async run() { calls.push({ sql, values }); return { meta: { changes: 1 } }; }
      };
    }
  };
}
const row = {
  id: "12345678-1234-4234-8234-123456789abc",
  box_type: "question",
  title: "چرا این اتفاق افتاد؟",
  body: "روایت پشت ماجرا را بخوانید.",
  placement: "homepage_feed",
  page_scope: "homepage",
  page_number: 1,
  position_after: 2,
  sort_order: 0,
  enabled: 1,
  links_json: '[{"title":"خواندن روایت","url":"/story/"}]',
  updated_at: 100
};

test("public endpoint returns only enabled editorial boxes with NOYS CORS", async () => {
  const DB = database([row]);
  const request = new Request("https://worker.example/api/v1/editorial-boxes", {
    headers: { origin: "https://noysdc.ir" }
  });
  const response = await publicEditorialBoxes(request, { DB });
  const data = await response.json();
  assert.equal(response.status, 200);
  assert.equal(response.headers.get("access-control-allow-origin"), "https://noysdc.ir");
  assert.equal(data.boxes[0].position_after, 2);
  assert.equal(data.boxes[0].page_scope, "homepage");
  assert.equal(data.boxes[0].page_number, 1);
  assert.equal(data.boxes[0].links[0].url, "/story/");
  assert.match(DB.calls[0].sql, /WHERE enabled=1 AND placement='homepage_feed'/);
});

test("admin API rejects external article links before writing", async () => {
  const DB = database();
  const request = new Request("https://worker.example/admin/api/editorial-boxes/save", {
    method: "POST",
    headers: { origin: "https://worker.example", "content-type": "application/json" },
    body: JSON.stringify({
      type: "question", title: "پرسش", position_after: 2,
      links: [{ title: "لینک خارجی", url: "https://example.com/" }]
    })
  });
  const response = await handleEditorialBoxesApi(request, { DB }, "/admin/api/editorial-boxes/save");
  assert.equal(response.status, 400);
  assert.equal(DB.calls.length, 0);
});

test("admin API saves valid internal links and rejects invalid positions", async () => {
  const DB = database();
  const base = "https://worker.example/admin/api/editorial-boxes/save";
  const valid = new Request(base, {
    method: "POST",
    headers: { origin: "https://worker.example", "content-type": "application/json" },
    body: JSON.stringify({
      type: "question", title: "پرسش مستند", body: "توضیح کوتاه",
      page_scope: "specific", page_number: 3,
      position_after: 4, sort_order: 1, enabled: true,
      links: [{ title: "خواندن پرونده", url: "https://noysdc.ir/story/" }]
    })
  });
  const response = await handleEditorialBoxesApi(valid, { DB }, "/admin/api/editorial-boxes/save");
  const data = await response.json();
  assert.equal(response.status, 200);
  assert.ok(data.id);
  assert.match(DB.calls[0].sql, /INSERT INTO editorial_boxes/);
  assert.equal(DB.calls[0].values[5], "specific");
  assert.equal(DB.calls[0].values[6], 3);
  assert.equal(DB.calls[0].values[7], 4);
  assert.equal(JSON.parse(DB.calls[0].values[10])[0].url, "/story/");

  const invalid = new Request(base, {
    method: "POST",
    headers: { origin: "https://worker.example", "content-type": "application/json" },
    body: JSON.stringify({ type: "short_note", title: "یادداشت", position_after: 13 })
  });
  const rejected = await handleEditorialBoxesApi(invalid, { DB }, "/admin/api/editorial-boxes/save");
  assert.equal(rejected.status, 400);
  assert.equal(DB.calls.length, 1);

  const note = new Request(base, {
    method: "POST",
    headers: { origin: "https://worker.example", "content-type": "application/json" },
    body: JSON.stringify({ type: "short_note", title: "", body: "یک پاراگراف کوتاه.", position_after: 3, links: [] })
  });
  const noteResponse = await handleEditorialBoxesApi(note, { DB }, "/admin/api/editorial-boxes/save");
  assert.equal(noteResponse.status, 200);
  assert.equal(DB.calls.length, 2);
});

test("admin dashboard exposes page scope and page-specific targeting controls", () => {
  const page = editorialBoxesDashboard((title, subtitle, content, script) => ({ title, subtitle, content, script }));
  assert.match(page.content, /پرسش داستانی/);
  assert.match(page.content, /کوتاه‌نوشت/);
  assert.match(page.content, /eb-position/);
  assert.match(page.content, /eb-search/);
  assert.match(page.content, /تمام صفحات مجله/);
  assert.match(page.content, /eb-scope/);
  assert.match(page.content, /eb-page-number/);
  assert.match(page.script, /page_scope/);
});
