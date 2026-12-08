import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { buildSocialPost, handleSocialApi, sanitizeSocialContent } from "../social.js";

test("normalizes article, podcast and series lists and rejects external links", () => {
  const data = sanitizeSocialContent({
    articles: [{ title: "مقاله معتبر", url: "https://noysdc.ir/story/" }, { title: "لینک بیرونی", url: "https://example.com/" }],
    podcasts: [{ title: "اپیزود", url: "https://noysdc.ir/podcast/episode/" }],
    series: [{ title: "پرونده", url: "https://noysdc.ir/series/case/", article_count: 7 }]
  });
  assert.equal(data.articles.length, 1);
  assert.equal(data.podcasts[0].kind, "podcast");
  assert.equal(data.series[0].article_count, 7);
});

test("builds one shared concise post with a canonical NOYS link within 280 characters", () => {
  const draft = buildSocialPost({ kind: "article", title: "عنوان یک مقاله مستند", description: "توضیحی درباره موضوع مقاله برای معرفی در شبکه‌های اجتماعی.", url: "https://noysdc.ir/story/" });
  assert.match(draft.text, /عنوان یک مقاله مستند/);
  assert.match(draft.text, /ادامه روایت: https:\/\/noysdc\.ir\/story\//);
  assert.ok(draft.character_count <= 280);
});

test("rejects content without a canonical NOYS URL", () => {
  assert.throws(() => buildSocialPost({ kind: "article", title: "عنوان", url: "https://example.com/" }));
});

test("content and draft APIs read the public generated index", async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async url => {
    assert.equal(url, "https://noysdc.ir/social-content.json");
    return new Response(JSON.stringify({ articles: [{ title: "مقاله", description: "توضیح", url: "https://noysdc.ir/story/" }], podcasts: [], series: [] }), { status: 200 });
  };
  try {
    const list = await handleSocialApi(new Request("https://noysdc.ir/admin/api/social/content"), "/admin/api/social/content");
    assert.equal(list.status, 200);
    assert.equal((await list.json()).content.articles.length, 1);
    const draft = await handleSocialApi(new Request("https://noysdc.ir/admin/api/social/draft", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ kind: "article", url: "https://noysdc.ir/story/" }) }), "/admin/api/social/draft");
    assert.equal(draft.status, 200);
    assert.match((await draft.json()).draft.text, /ادامه روایت/);
  } finally { globalThis.fetch = originalFetch; }
});

test("social routes are additive and protected by the existing admin session gate", () => {
  const source = readFileSync(new URL("../worker.js", import.meta.url), "utf8");
  const social = readFileSync(new URL("../social.js", import.meta.url), "utf8");
  assert.ok(source.includes('path.startsWith("/admin/api/social/")'));
  assert.ok(social.includes('path === "/admin/api/social/content"'));
  assert.ok(source.includes("شبکه‌های اجتماعی") && source.includes("/admin/social/"));
  const gate = source.lastIndexOf("const session = await currentSession(request, env)");
  const route = source.indexOf('path.startsWith("/admin/api/social/")');
  assert.ok(gate >= 0 && route > gate);
  assert.ok(source.includes("شبکه‌های اجتماعی") && source.includes("/admin/social/"));
});
