import assert from "node:assert/strict";
import { test } from "node:test";
import vm from "node:vm";
import { parseNoysFeed, parseSubstackFeed, buildSubstackBrief, createSubstackAutoDraft, handleSubstackApi, substackDashboard } from "../substack.js";

test("Substack article brief preserves a useful two-to-three paragraph introduction", () => {
  const sentences = Array.from({ length: 12 }, (_, i) =>
    "این جمله " + (i + 1) + " بخشی از یک روایت مستند درباره زمینه‌ها، تصمیم‌ها و پیامدهای یک ماجرای واقعی است."
  ).join(" ");
  const brief = buildSubstackBrief({
    title: "پرونده یک ماجرای واقعی",
    url: "https://noysdc.ir/story/",
    summary: "این خلاصه با متن اصلی تفاوت دارد و زمینه بیشتری به خواننده می‌دهد.",
    contentHtml: "<h1>پرونده یک ماجرای واقعی</h1><p>" + sentences + "</p>"
  });
  const paragraphs = (brief.bodyHtml.match(/<p>/g) || []).length;
  assert.ok(paragraphs >= 2 && paragraphs <= 3, "brief should be split into two or three readable paragraphs");
  assert.ok(brief.characters > 700, "brief should not collapse into a one-line teaser");
});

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

test("Substack content picker API exposes articles, podcasts, and dossiers from the shared index", async () => {
  const index = {
    articles: [{ title: "مقاله", description: "شرح مقاله", url: "https://noysdc.ir/article/", image: "https://noysdc.ir/assets/a.webp" }],
    podcasts: [{ title: "اپیزود", description: "شرح اپیزود", url: "https://noysdc.ir/episode/", image: "https://noysdc.ir/assets/p.webp" }],
    series: [{ title: "پرونده", description: "شرح پرونده", url: "https://noysdc.ir/case/", image: "https://noysdc.ir/assets/c.webp", article_count: 1, articles: [{ title: "مقاله پرونده", url: "https://noysdc.ir/article/" }] }]
  };
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async () => new Response(JSON.stringify(index), { headers: { "content-type": "application/json" } });
  try {
    const response = await handleSubstackApi(new Request("https://desk.noysdc.ir/admin/api/substack/content"), {}, "/admin/api/substack/content");
    const data = await response.json();
    assert.equal(response.status, 200);
    assert.equal(data.sources.articles[0].title, "مقاله");
    assert.equal(data.sources.podcasts[0].kind, "podcast");
    assert.equal(data.sources.series[0].articles[0].title, "مقاله پرونده");
  } finally { globalThis.fetch = originalFetch; }
});

test("selected dossier creates an editable Substack draft with links to its articles", async () => {
  const index = { articles: [], podcasts: [], series: [{
    title: "پرونده ویژه", description: "معرفی مجموعه مقاله‌ها", url: "https://noysdc.ir/cases/special/",
    image: "https://noysdc.ir/assets/case.webp", article_count: 1,
    articles: [{ title: "مقاله اول", description: "شرح کوتاه", url: "https://noysdc.ir/article/one/" }]
  }] };
  const saved = [];
  let inserted = false;
  const env = { DB: { prepare(sql) {
    return { bind(...args) { this.args = args; return this; },
      async first() {
        if (sql.startsWith("SELECT * FROM substack_drafts WHERE source_url")) return inserted ? saved[0] : null;
        return saved[0] || null;
      },
      async run() {
        if (sql.startsWith("INSERT INTO substack_drafts")) {
          const a = this.args; inserted = true;
          saved[0] = { id: 22, title: a[0], subtitle: a[1], body_html: a[2], cover_image: a[3], source_url: a[4], source_title: a[5], status: "draft", auto_generated: 0 };
        }
        return { meta: { changes: 1 } };
      }
    };
  } } };
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async () => new Response(JSON.stringify(index), { headers: { "content-type": "application/json" } });
  try {
    const request = new Request("https://desk.noysdc.ir/admin/api/substack/create-from-source", {
      method: "POST", headers: { origin: "https://desk.noysdc.ir", "content-type": "application/json" },
      body: JSON.stringify({ kind: "series", url: "https://noysdc.ir/cases/special/" })
    });
    const response = await handleSubstackApi(request, env, "/admin/api/substack/create-from-source");
    const data = await response.json();
    assert.equal(response.status, 200);
    assert.equal(data.draft.id, 22);
    assert.match(data.draft.body_html, /مقاله اول/);
    assert.match(data.draft.body_html, /https:\/\/noysdc\.ir\/article\/one\//);
    assert.ok((data.draft.body_html.match(/<p>/g) || []).length >= 2, "dossier draft should include more than a one-line description");
    assert.equal(data.draft.auto_generated, 0);
  } finally { globalThis.fetch = originalFetch; }
});

test("selected podcast creates a manual draft with an episode link", async () => {
  const index = { articles: [], series: [], podcasts: [{
    title: "اپیزود آزمایشی", description: "خلاصه اپیزود", url: "https://noysdc.ir/podcast/episode-one/",
    image: "https://noysdc.ir/assets/episode.webp"
  }] };
  let inserted = null;
  let exists = false;
  const env = { DB: { prepare(sql) {
    return { bind(...args) { this.args = args; return this; },
      async first() {
        if (sql.startsWith("SELECT * FROM substack_drafts WHERE source_url")) return exists ? inserted : null;
        return inserted;
      },
      async run() {
        if (sql.startsWith("INSERT INTO substack_drafts")) {
          const a = this.args; exists = true;
          inserted = { id: 23, title: a[0], subtitle: a[1], body_html: a[2], source_url: a[4], status: "draft", auto_generated: 0 };
        }
        return { meta: { changes: 1 } };
      }
    };
  } } };
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async () => new Response(JSON.stringify(index), { headers: { "content-type": "application/json" } });
  try {
    const request = new Request("https://desk.noysdc.ir/admin/api/substack/create-from-source", {
      method: "POST", headers: { origin: "https://desk.noysdc.ir", "content-type": "application/json" },
      body: JSON.stringify({ kind: "podcast", url: "https://noysdc.ir/podcast/episode-one/" })
    });
    const response = await handleSubstackApi(request, env, "/admin/api/substack/create-from-source");
    const data = await response.json();
    assert.equal(response.status, 200);
    assert.equal(data.draft.id, 23);
    assert.match(data.draft.body_html, /خلاصه اپیزود/);
    assert.match(data.draft.body_html, /اپیزود را در وب‌سایت نویز بشنو/);
    assert.ok((data.draft.body_html.match(/<p>/g) || []).length >= 2, "podcast draft should include a short introduction plus a clear listening action");
    assert.ok((data.draft.body_html.match(/<p>/g) || []).length <= 3, "podcast draft should remain concise");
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
  assert.ok(page.includes('id="sb-source-kind"'));
  assert.ok(page.includes('id="sb-source-search"'));
  assert.ok(page.includes('id="sb-source-create"'));
  assert.ok(page.includes('/admin/api/substack/content'));
  assert.ok(page.includes('/admin/api/substack/create-from-source'));
  assert.ok(page.includes('پرونده‌ها'));
  assert.ok(page.includes('پادکست‌ها'));
  assert.ok(page.includes('مقالات'));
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
