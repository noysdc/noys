import assert from "node:assert/strict";
import { test } from "node:test";
import { handleSeriesApi, seriesDashboard } from "../series-manager.js";

test("series manager dashboard renders the independent dossier editor", async () => {
  const page = seriesDashboard((title, subtitle, body, script) =>
    new Response(title + "\n" + subtitle + "\n" + body + "\n" + script)
  );
  const rendered = await page;
  const html = await rendered.text();
  assert.equal(rendered.status, 200);
  for (const marker of ["پرونده‌های موجود", "ساخت پرونده", "انتخاب مقاله‌ها", "series-save", "series-delete"]) {
    assert.ok(html.includes(marker), "missing series manager UI marker: " + marker);
  }
});

test("series write API rejects cross-origin requests before processing data", async () => {
  const request = new Request("https://noysdc.ir/admin/api/series/save", {
    method: "POST",
    headers: { origin: "https://attacker.example", "content-type": "application/json" },
    body: JSON.stringify({ id: "test", title: "Test" })
  });
  const result = await handleSeriesApi(request, {}, "/admin/api/series/save");
  assert.equal(result.status, 403);
});

test("unknown series API routes do not mutate repository content", async () => {
  const request = new Request("https://noysdc.ir/admin/api/series/unknown", { method: "GET" });
  const result = await handleSeriesApi(request, {}, "/admin/api/series/unknown");
  assert.equal(result.status, 405);
});
