import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { Script } from "node:vm";
import { buildSocialPost, buildSocialThread, buildXPost, buildXThread, buildInstagramCaption, xWeightedLength, handleSocialApi, sanitizeSocialContent, socialDashboard } from "../social.js";

test("builds an Instagram caption with a non-clickable bio CTA and safe character limit", () => {
  const draft = buildInstagramCaption({ kind: "article", title: "روایت یک بازار پنهان", description: "شرح مستند و دقیق این روایت", url: "https://noysdc.ir/story/" });
  assert.match(draft.text, /لینک در بیو/);
  assert.match(draft.text, /#NOYS/);
  assert.doesNotMatch(draft.text, /https:\/\//);
  assert.ok(draft.character_count <= 2200);
  assert.equal(draft.limit, 2200);
});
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

test("Threads posts omit links by default and include them only when requested", () => {
  const item = { kind: "article", title: "عنوان یک مقاله مستند", description: "توضیحی درباره موضوع مقاله برای معرفی در شبکه‌های اجتماعی.", url: "https://noysdc.ir/story/" };
  const draft = buildSocialPost(item);
  assert.match(draft.text, /عنوان یک مقاله مستند/);
  assert.doesNotMatch(draft.text, /https:\/\//);
  assert.match(buildSocialPost(item, { includeLink: true }).text, /https:\/\/noysdc\.ir\/story\//);
  assert.ok(draft.character_count <= 500);
});

test("builds Threads series with natural length and a 480-character ceiling", () => {
  const description=Array.from({length:19},(_,i)=>"بخش "+(i+1)+" از روایت درباره یک ماجرای واقعی و جزئیات مهم آن که در این بخش با اطلاعات مستند و زمینه تاریخی توضیح داده می‌شود.").join(" ");
  const item={kind:"series",title:"پرونده یک ماجرای واقعی",description,url:"https://noysdc.ir/cases/story/"};
  const draft=buildSocialThread(item,{postCount:5});
  assert.equal(draft.post_count,5);
  assert.ok(draft.posts.every(post=>post.character_count>=220&&post.character_count<=480));
  assert.ok(draft.posts[0].text.startsWith("1/5"));
  assert.ok(draft.posts.every(post=>!post.text.includes("https://")));
  const linked=buildSocialThread(item,{postCount:5,includeLink:true});
  assert.ok(linked.posts.at(-1).text.includes("https://noysdc.ir/cases/story/"));
  assert.ok(linked.posts.every(post=>post.character_count>=220&&post.character_count<=480));
  assert.throws(()=>buildSocialThread({...item,description:"متن کوتاه"},{postCount:5}),/کافی نیست/);
});

test("counts X links as 23 weighted units and emoji/CJK as two", () => {
  assert.equal(xWeightedLength("https://noysdc.ir/story/"), 23);
  assert.equal(xWeightedLength("فارسی"), 5);
  assert.equal(xWeightedLength("😀"), 2);
  assert.equal(xWeightedLength("中"), 2);
});

test("X posts omit links by default and include them only when requested", () => {
  const item = { kind: "article", title: "عنوان یک مقاله مستند", description: "توضیحی درباره موضوع مقاله برای معرفی در شبکه‌های اجتماعی. ".repeat(12), url: "https://noysdc.ir/story/" };
  const draft = buildXPost(item);
  assert.doesNotMatch(draft.text, /https:\/\//);
  assert.match(buildXPost(item, { includeLink: true }).text, /https:\/\/noysdc\.ir\/story\//);
  assert.ok(draft.character_count <= 280);
  assert.equal(draft.limit, 280);
  assert.equal(draft.count_type, "weighted");
});

test("builds a selectable 20-post X series with weighted limits and optional link", () => {
  const description = Array.from({ length: 30 }, (_, i) => "بخش " + (i + 1) + " از روایت درباره یک ماجرای واقعی و جزئیات مهم آن.").join(" ");
  const item = { kind: "series", title: "پرونده یک ماجرای واقعی", description, url: "https://noysdc.ir/cases/story/" };
  const draft = buildXThread(item, { postCount: 20 });
  assert.equal(draft.post_count, 20);
  assert.ok(draft.posts.every(post => post.character_count <= 280));
  assert.ok(draft.posts.every(post => post.count_type === "weighted"));
  assert.ok(draft.posts.every(post => !post.text.includes("https://")));
  const linked = buildXThread(item, { postCount: 19, includeLink: true });
  assert.equal(linked.post_count, 19);
  assert.ok(linked.posts.at(-1).text.includes("https://noysdc.ir/cases/story/"));
});

test("rejects content without a canonical NOYS URL", () => {
  assert.throws(() => buildSocialPost({ kind: "article", title: "عنوان", url: "https://example.com/" }));
});

test("content and AI draft APIs read full source and use the Gemini response", async () => {
  const originalFetch = globalThis.fetch;
  const longPost = ("روایت مستند و جزئیات واقعی این ماجرا بر اساس اطلاعات ثبت‌شده در مقاله، بدون افزودن ادعای تازه. ").repeat(12).slice(0, 465);
  globalThis.fetch = async (url, options={}) => {
    if(url==="https://noysdc.ir/social-content.json")return new Response(JSON.stringify({articles:[{title:"مقاله",description:"توضیح",url:"https://noysdc.ir/story/"}],podcasts:[{title:"اپیزود",description:"توضیح اپیزود",url:"https://noysdc.ir/podcast/episode/"}],series:[]}),{status:200});
    if(url==="https://noysdc.ir/story/")return new Response('<article><div class="post-markdown-body">'+("متن کامل مقاله با جزئیات مستند و روایت پیوسته. ".repeat(48))+'</div><div class="page-footer"></div></article>',{status:200});
    if(url==="https://noysdc.ir/podcast/episode/")return new Response('<article><div class="podcast-episode-shownotes">'+("یادداشت کامل اپیزود با جزئیات مستند و روایت پیوسته. ".repeat(48))+'</div></article>',{status:200});
    if(String(url).includes("generativelanguage.googleapis.com")){
      const req=JSON.parse(options.body),prompt=req.contents[0].parts[0].text;
      const posts=prompt.includes("دقیقاً 5 پست")?Array.from({length:5},()=>longPost):["این یک پیش‌نویس مستند و طبیعی برای شبکه اجتماعی است که فقط بر پایه متن منبع نوشته شده و هیچ جزئیات تازه‌ای به روایت اضافه نمی‌کند."];
      return new Response(JSON.stringify({candidates:[{content:{parts:[{text:JSON.stringify({posts})}]}}]}),{status:200});
    }
    throw new Error("unexpected fetch: "+url);
  };
  try {
    const list = await handleSocialApi(new Request("https://noysdc.ir/admin/api/social/content"), "/admin/api/social/content");
    assert.equal(list.status, 200);
    assert.equal((await list.json()).content.articles.length, 1);
    const draft = await handleSocialApi(new Request("https://noysdc.ir/admin/api/social/draft", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ kind: "article", url: "https://noysdc.ir/story/", format: "series", post_count: 5 }) }), "/admin/api/social/draft", {GEMINI_API_KEY:"test-key"});
    assert.equal(draft.status, 200, JSON.stringify(await draft.clone().json()));
    const series = await draft.json();
    assert.equal(series.format, "series");
    assert.equal(series.draft.generated_by, "gemini");
    assert.equal(series.draft.posts.length, 5);
    assert.ok(series.draft.posts.every(post=>post.character_count>=220&&post.character_count<=480));
    const podcastDraft = await handleSocialApi(new Request("https://noysdc.ir/admin/api/social/draft", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ kind: "podcast", url: "https://noysdc.ir/podcast/episode/", format: "single", platform: "threads" }) }), "/admin/api/social/draft", {GEMINI_API_KEY:"test-key"});
    assert.equal(podcastDraft.status, 200, JSON.stringify(await podcastDraft.clone().json()));
    assert.equal((await podcastDraft.json()).draft.generated_by, "gemini");
    const instagramDraft = await handleSocialApi(new Request("https://noysdc.ir/admin/api/social/draft", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ kind: "article", url: "https://noysdc.ir/story/", format: "single", platform: "instagram" }) }), "/admin/api/social/draft", {GEMINI_API_KEY:"test-key"});
    assert.equal(instagramDraft.status, 200);
    assert.equal((await instagramDraft.json()).draft.limit, 2200);
    const xDraft = await handleSocialApi(new Request("https://noysdc.ir/admin/api/social/draft", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ kind: "article", url: "https://noysdc.ir/story/", format: "single", platform: "x" }) }), "/admin/api/social/draft", {GEMINI_API_KEY:"test-key"});
    assert.equal(xDraft.status, 200);
    const xResult = await xDraft.json();
    assert.equal(xResult.platform, "x");
    assert.equal(xResult.draft.limit, 280);
    const noKey = await handleSocialApi(new Request("https://noysdc.ir/admin/api/social/draft", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ kind: "article", url: "https://noysdc.ir/story/", format: "single" }) }), "/admin/api/social/draft", {});
    assert.equal(noKey.status, 503);
  } finally { globalThis.fetch = originalFetch; }
});

test("social dashboard script parses and exposes platform-specific limits", () => {
  const page = socialDashboard();
  const start = page.script.indexOf("<script>");
  const end = page.script.lastIndexOf("</script>");
  assert.ok(start >= 0 && end > start);
  const script = page.script.slice(start + 8, end);
  assert.doesNotThrow(() => new Script(script));
  assert.match(page.content, /<option value="threads">Threads<\/option>/);
  assert.match(page.content, /<option value="x">X<\/option>/);
  assert.match(page.content, /Instagram/);
  assert.match(page.content, /social-post-count/);
  assert.match(page.content, /social-generate-button/);
  assert.doesNotMatch(page.content, /id="social-series-options" hidden/);
  assert.match(page.script, /postCount\.disabled=format\.value!==\"series\"/);
  assert.match(page.content, /value="20"/);
  assert.match(page.content, /social-include-link/);
  assert.match(page.script, /copy\.addEventListener\("click",\(\)=>copyValue\(area\.value,index\)\)/);
  assert.match(page.script, /کپی کل رشته/);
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
});
