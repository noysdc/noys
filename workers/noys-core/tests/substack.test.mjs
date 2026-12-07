import assert from "node:assert/strict";
import { test } from "node:test";
import vm from "node:vm";
import { parseNoysFeed, parseSubstackFeed, createSubstackAutoDraft, substackDashboard } from "../substack.js";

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

test("Substack admin page renders a syntactically valid editor script and preview controls", async () => {
  const page = await substackDashboard().text();
  assert.ok(page.includes('id="sb-preview-btn"'));
  assert.ok(page.includes('id="sb-preview-box"'));
  const script = page.match(/<script>([\s\S]*?)<\/script>/);
  assert.ok(script, "admin editor script should be present");
  console.log("SUBSTACK_EDITOR_SCRIPT_DEBUG", script[1]);
  assert.doesNotThrow(() => new vm.Script(script[1], { filename: "substack-admin.js" }));
});
