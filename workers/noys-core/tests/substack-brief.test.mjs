import assert from "node:assert/strict";
import { test } from "node:test";
import { buildSubstackBrief, generatedHtml, parseNoysFeed, createSubstackAutoDraft } from "../substack.js";


test("removes a duplicate body h1 and uses the following h2 as subtitle", () => {
  const result = buildSubstackBrief({
    title: "پرونده جودی هریس",
    url: "https://noysdc.ir/judy/",
    summary: "خلاصه‌ای از پرونده.",
    contentHtml: "<h1>پرونده جودی هریس</h1><h2>داستان زنی که مسیر پرونده را تغییر داد</h2><p>این پاراگراف آغاز روایت است.</p>"
  });
  assert.equal(result.subtitle, "داستان زنی که مسیر پرونده را تغییر داد");
  assert.doesNotMatch(result.bodyHtml, /<h1>|داستان زنی که/);
  assert.match(result.bodyHtml, /<p>این پاراگراف آغاز روایت است\.<\/p>/);
});

test("preserves paragraph, heading, list, quote and inline formatting as HTML", () => {
  const result = buildSubstackBrief({
    title: "عنوان",
    url: "https://noysdc.ir/story/",
    subtitle: "زیرعنوان مستقل",
    contentHtml: "<h1>عنوان</h1><p>متن <strong>مهم</strong> و <a href='/source/'>پیوند</a>.</p><h2>بخش نخست</h2><p>ادامه روایت.</p><ul><li>نکته اول</li><li><em>نکته دوم</em></li></ul><blockquote><p>نقل‌قول</p></blockquote>"
  });
  assert.match(result.bodyHtml, /<p>متن <strong>مهم<\/strong> و <a href="https:\/\/noysdc\.ir\/source\/"/);
  assert.match(result.bodyHtml, /<h2>بخش نخست<\/h2>/);
  assert.match(result.bodyHtml, /<ul><li>نکته اول<\/li><li><em>نکته دوم<\/em><\/li><\/ul>/);
  assert.match(result.bodyHtml, /<blockquote><p>نقل‌قول<\/p><\/blockquote>/);
});

test("keeps an editorial note at the beginning without mixing it into narrative budget", () => {
  const note = "<blockquote><p>یادداشت تحریریه: این متن بر اساس اسناد منتشرشده تنظیم شده است.</p></blockquote>";
  const result = buildSubstackBrief({
    title: "عنوان",
    url: "https://noysdc.ir/story/",
    contentHtml: note + "<h1>عنوان</h1><p>شروع روایت.</p>"
  });
  assert.equal(result.hasEditorialNote, true);
  assert.ok(result.bodyHtml.startsWith(note));
  assert.match(result.bodyHtml, /<p>شروع روایت\.<\/p>/);
});

test("stops before source and bibliography sections", () => {
  const result = buildSubstackBrief({
    title: "عنوان",
    url: "https://noysdc.ir/story/",
    contentHtml: "<h1>عنوان</h1><p>روایت اصلی.</p><h2>🔗 منابع و لینک‌های مرتبط</h2><ul><li>منبع اول</li></ul>"
  });
  assert.match(result.bodyHtml, /روایت اصلی/);
  assert.doesNotMatch(result.bodyHtml, /منابع|منبع اول/);
  assert.equal(result.stoppedAtSources, true);
});

test("drops figures, tables and their captions rather than leaking fragments", () => {
  const result = buildSubstackBrief({
    title: "عنوان",
    url: "https://noysdc.ir/story/",
    contentHtml: "<h1>عنوان</h1><p>قبل از تصویر.</p><figure><img src='/x.jpg' alt='متن جایگزین'><figcaption>کپشن تصویر</figcaption></figure><p>بعد از تصویر.</p><table><tr><td>سلول جدول</td></tr></table><p>پایان.</p>"
  });
  assert.doesNotMatch(result.bodyHtml, /کپشن تصویر|متن جایگزین|سلول جدول|<img/);
  assert.match(result.bodyHtml, /قبل از تصویر/);
  assert.match(result.bodyHtml, /بعد از تصویر/);
});

test("uses the summary as subtitle fallback and keeps complete paragraphs in order", () => {
  const long1 = "ا".repeat(900) + ".";
  const long2 = "ب".repeat(800) + ".";
  const result = buildSubstackBrief({
    title: "عنوان",
    url: "https://noysdc.ir/story/",
    summary: "این جمله از توضیح مقاله به عنوان زیرعنوان انتخاب می‌شود. جمله دوم.",
    contentHtml: "<h1>عنوان</h1><p>" + long1 + "</p><p>" + long2 + "</p><p>پاراگراف سوم.</p>"
  });
  assert.equal(result.subtitle, "این جمله از توضیح مقاله به عنوان زیرعنوان انتخاب می‌شود.");
  assert.ok(result.bodyHtml.indexOf(long1) < result.bodyHtml.indexOf(long2));
  assert.ok(result.bodyHtml.includes(long1) && result.bodyHtml.includes(long2));
  assert.ok(!result.bodyHtml.includes("پاراگراف سوم"));
});

test("keeps external HTTPS links but drops unsafe and malformed links", () => {
  const result = buildSubstackBrief({
    title: "عنوان",
    url: "https://noysdc.ir/story/",
    contentHtml: '<h1>عنوان</h1><p><a href="https://example.org/a">امن</a> <a href="javascript:alert(1)">ناامن</a> <a href="http://example.org">ناامن دوم</a></p>'
  });
  assert.match(result.bodyHtml, /href="https:\/\/example\.org\/a"/);
  assert.doesNotMatch(result.bodyHtml, /javascript:|http:\/\/example/);
  assert.match(result.bodyHtml, />ناامن<\/a>/);
});

test("parses full Atom HTML and summary without flattening the article", () => {
  const xml = `<feed><entry>
    <title>پرونده آزمایشی</title>
    <id>https://noysdc.ir/test-story/</id>
    <link rel="alternate" href="https://noysdc.ir/test-story/" />
    <summary type="html"><![CDATA[<p>یک خلاصه کوتاه.</p>]]></summary>
    <content type="html"><![CDATA[<h1>پرونده آزمایشی</h1><h2>زیرعنوان روایی</h2><p>پاراگراف اول با <strong>تأکید</strong>.</p><h2>بخش بعدی</h2><p>پاراگراف دوم.</p>]]></content>
  </entry></feed>`;
  const [item] = parseNoysFeed(xml);
  assert.equal(item.title, "پرونده آزمایشی");
  assert.equal(item.summary, "یک خلاصه کوتاه.");
  assert.match(item.contentHtml, /<h2>زیرعنوان روایی<\/h2>/);
  const brief = buildSubstackBrief(item);
  assert.equal(brief.subtitle, "زیرعنوان روایی");
  assert.match(brief.bodyHtml, /<p>پاراگراف اول با <strong>تأکید<\/strong>\.<\/p>/);
  assert.match(brief.bodyHtml, /<h2>بخش بعدی<\/h2>/);
});

test("generated Substack draft uses structured teaser and retains the canonical article link", () => {
  const item = {
    title: "پرونده آزمایشی",
    url: "https://noysdc.ir/test-story/",
    summary: "خلاصه پرونده.",
    contentHtml: "<h1>پرونده آزمایشی</h1><h2>زیرعنوان</h2><p>پاراگراف اول.</p><ul><li>نکته یک</li><li>نکته دو</li></ul>"
  };
  const html = generatedHtml(item);
  assert.match(html, /<h2>پرونده آزمایشی<\/h2>/);
  assert.doesNotMatch(html, /<h2>زیرعنوان<\/h2>/, "subtitle is stored separately in the draft subtitle field");
  assert.match(html, /<p>پاراگراف اول\.<\/p>/);
  assert.match(html, /<ul><li>نکته یک<\/li><li>نکته دو<\/li><\/ul>/);
  assert.match(html, /href="https:\/\/noysdc\.ir\/test-story\/"/);
  assert.match(html, /href="https:\/\/castbox\.fm\/ch\/7361321"/);
  assert.doesNotMatch(html, /<br>/);
});

test("automatic draft persistence stores the generated subtitle and structured body", async () => {
  const inserted = [];
  const feed = `<feed><entry>
    <title>پرونده زمان‌بندی</title>
    <id>https://noysdc.ir/scheduled-story/</id>
    <link rel="alternate" href="https://noysdc.ir/scheduled-story/" />
    <content type="html"><![CDATA[<h1>پرونده زمان‌بندی</h1><h2>زیرعنوان خودکار</h2><p>متن <strong>قالب‌بندی‌شده</strong>.</p><img src="https://noysdc.ir/assets/cover.webp" />]]></content>
  </entry></feed>`;
  const env = { DB: { prepare(sql) {
    if (sql.startsWith("SELECT MAX")) return { async first() { return { latest: 0 }; } };
    if (sql.startsWith("SELECT id FROM substack_drafts")) return { bind() { return this; }, async first() { return null; } };
    if (sql.startsWith("INSERT INTO substack_drafts")) return { bind(...args) { inserted.push(...args); return this; }, async run() { return {}; } };
    if (sql.startsWith("SELECT * FROM substack_drafts")) return { bind() { return this; }, async first() { return { id: 12 }; } };
    throw new Error("Unexpected SQL: " + sql);
  } } };
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async () => new Response(feed, { headers: { "content-type": "application/atom+xml" } });
  try {
    const result = await createSubstackAutoDraft(env, { now: 2000000000, force: true });
    assert.equal(result.created, true);
    assert.equal(inserted[0], "پرونده زمان‌بندی");
    assert.equal(inserted[1], "زیرعنوان خودکار");
    assert.match(inserted[2], /<strong>قالب‌بندی‌شده<\/strong>/);
    assert.match(inserted[2], /href="https:\/\/noysdc\.ir\/scheduled-story\/"/);
    assert.equal(inserted[3], "https://noysdc.ir/assets/cover.webp");
  } finally { globalThis.fetch = originalFetch; }
});
