import assert from "node:assert/strict";
import { test } from "node:test";
import vm from "node:vm";
import { parseNoysFeed, parseSubstackFeed, createSubstackAutoDraft, handleSubstackApi, substackDashboard } from "../substack.js";

test("NOYS feed parser imports articles and excludes podcast entries and foreign links", () => {
  const xml = `<feed>
    <entry><id>https://noysdc.ir/story/</id><title>پرونده تازه</title><link rel="alternate" href="https://noysdc.ir/story/"/><category term="article"/><summary>خلاصه پرونده</summary><content>&lt;p&gt;متن پرونده&lt;/p&gt;&lt;img src="https://noysdc.ir/assets/story.webp"/&gt;</content></entry>
    <entry><id>https://noysdc.ir/episode/</id><title>اپیزود</title><link rel="alternate" href="https://noysdc.ir/episode/"/><category term="podcast"/><summary>متن اپیزود</summary></entry>
    <entry><id>https://example.com/foreign/</id><title>خارجی</title><link rel="alternate" href="https://example.com/foreign/"/><summary>متن</summary></entry>
  </feed>`;
  const items = parseNoysFeed(xml);
  assert.equal(items.length, 1);
  assert.equal(items[0].title, "پرونده تازه");
  assert.equal(items[0].url, "https://noysdc.ir/story/");
  assert.equal(items[0].image, "https://noysdc.ir/assets/story.webp");
});


test("draft-list API returns body HTML and backfills missing cover images", async () => {
  const queries = [];
  const row = { id: 7, title: "آزمایش", source_url: "https://noysdc.ir/story/", body_html: "<p>متن ذخیره‌شده</p>", cover_image: null };
  const updates = [];
  const env = { DB: { prepare(sql) {
    queries.push(sql);
    if (sql.startsWith("SELECT")) return { async all() { return { results: [row] }; } };
    return { bind(...args) { updates.push(args); return this; }, async run() { return {}; } };
  } } };
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async () => new Response('<html><head><meta property="og:image" content="/assets/cover.webp"></head></html>');
  try {
    const response = await handleSubstackApi(new Request("https://desk.noysdc.ir/admin/api/substack/drafts"), env, "/admin/api/substack/drafts");
    const data = await response.json();
    assert.match(queries[0], /body_html/);
    assert.match(queries[0], /cover_image/);
    assert.equal(data.drafts[0].body_html, row.body_html);
    assert.equal(data.drafts[0].cover_image, "https://noysdc.ir/assets/cover.webp");
    assert.equal(updates.length, 1);
  } finally { globalThis.fetch = originalFetch; }
});

test("Substack RSS parser extracts published article links", () => {
  const xml = `<rss><channel><item><title>یادداشت نویز</title><link>https://noysdc.substack.com/p/note</link><pubDate>Tue, 08 Dec 2026 10:00:00 GMT</pubDate></item></channel></rss>`;
  const items = parseSubstackFeed(xml);
  assert.equal(items.length, 1);
  assert.equal(items[0].title, "یادداشت نویز");
  assert.equal(items[0].url, "https://noysdc.substack.com/p/note");
});

test("automatic Substack drafts respect the 15-day cadence without fetching the feed early", async () => {
  let fetched = 0;
  const env = { DB: { prepare(sql) { return { bind() { return this; }, async first() { return { latest: 1000 }; } }; } } };
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async () => { fetched++; return new Response("<feed/>"); };
  try {
    const result = await createSubstackAutoDraft(env, { now: 1000 + 14 * 86400 });
    assert.equal(result.skipped, "cadence_not_due");
    assert.equal(fetched, 0);
  } finally { globalThis.fetch = originalFetch; }
});

test("draft deletion API deletes only an existing unpublished NOYS draft", async () => {
  const calls = [];
  const env = { DB: { prepare(sql) {
    return { bind(...args) { calls.push({ sql, args }); return this; },
      async first() { return { id: 9, status: "draft" }; },
      async run() { return { meta: { changes: 1 } }; } };
  } } };
  const request = new Request("https://desk.noysdc.ir/admin/api/substack/delete", {
    method: "POST", headers: { origin: "https://desk.noysdc.ir", "content-type": "application/json" },
    body: JSON.stringify({ id: 9 })
  });
  const response = await handleSubstackApi(request, env, "/admin/api/substack/delete");
  const data = await response.json();
  assert.equal(response.status, 200);
  assert.equal(data.ok, true);
  assert.equal(data.id, 9);
  assert.match(calls[0].sql, /SELECT id,status FROM substack_drafts/);
  assert.match(calls[1].sql, /DELETE FROM substack_drafts WHERE id=\? AND status!='published'/);
});

test("Substack admin page renders a syntactically valid editor script and preview controls", async () => {
  const page = await substackDashboard().text();
  assert.ok(page.includes('<script data-cfasync="false">'), "Cloudflare Rocket Loader must not defer the admin controls script");
  assert.ok(page.includes('id="sb-preview-btn"'));
  assert.ok(page.includes('id="sb-preview-box"'));
  assert.ok(page.includes('data-delete='));
  assert.ok(page.includes('/admin/api/substack/delete'));
  assert.ok(page.includes('"text/html":new Blob'));
  assert.ok(page.includes('body=ed.cloneNode(true)'), "copy should preserve rich HTML from the editor");
  assert.ok(page.includes('Array.from(body.querySelectorAll("div")).reverse()'), "copy should normalize nested editor blocks from the inside out");
  assert.ok(page.includes("const textBlocks=value=>"), "copy should turn plain-text line breaks into paragraph blocks");
  assert.ok(page.includes("node.replaceWith(textBlocks(node.nodeValue))"), "copy should preserve paragraphs from plain-text pastes");
  assert.ok(page.includes('const bodyHtml=Array.from(body.childNodes)'), "copy should serialize editor blocks without flattening paragraph boundaries");
  assert.ok(page.includes("<p><strong><b>'+safe(title)+'"), "copy should use a bold paragraph for the main title so Substack does not reinterpret it as the publication title");
  assert.ok(page.includes('<!--StartFragment-->'), "clipboard HTML should declare a fragment for rich-text editors");
  assert.ok(page.includes('.split(sourceUrl).join("").trim()'), "plain-text clipboard must not expose the raw source URL");
  assert.ok(page.includes('ادامه مطلب در وب‌سایت نویز'), "copy should use a readable source link label");
  const script = page.match(/<script\b[^>]*>([\s\S]*?)<\/script>/);
  assert.ok(script, "admin editor script should be present");
  assert.doesNotThrow(() => new vm.Script(script[1], { filename: "substack-admin.js" }));
});
