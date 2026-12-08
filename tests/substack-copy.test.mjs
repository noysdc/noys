// Behavioral tests for «کپی نسخه آماده Substack».
// They render the real admin page (substackDashboard), fill the editor, click the copy button
// and inspect what is written to the clipboard (text/html + text/plain).
// Needs jsdom (dev-only):  npm i -D jsdom   (or point JSDOM_PATH at jsdom/lib/api.js). Skipped when it is missing.
import assert from "node:assert/strict";
import { test } from "node:test";
import { pathToFileURL } from "node:url";
import { substackDashboard, handleSubstackApi } from "../workers/noys-core/substack.js";

let JSDOM = null;
try {
  const mod = await import(process.env.JSDOM_PATH ? pathToFileURL(process.env.JSDOM_PATH).href : "jsdom");
  JSDOM = mod.JSDOM || (mod.default && mod.default.JSDOM) || null;
} catch (_) { /* jsdom not installed */ }
const jsdomTest = JSDOM ? test : (name, fn) => test(name, { skip: "jsdom is not installed" }, fn);

const SOURCE = "https://noysdc.ir/story/";
const LABEL = "خواندن نسخه کامل مقاله در وب‌سایت نویز";

async function copy({ title = "T", subtitle = "", cover = "", source = "", editorHtml = "", noClipboardItem = false } = {}) {
  const page = await substackDashboard().text();
  const written = [];
  let execCopied = null;
  const dom = new JSDOM(page, {
    runScripts: "dangerously",
    url: "https://desk.noysdc.ir/admin/substack/",
    beforeParse(window) {
      window.fetch = async () => ({ ok: true, json: async () => ({ drafts: [] }) });
      window.Blob = class { constructor(parts, opts) { this.text = parts.join(""); this.type = (opts && opts.type) || ""; } };
      if (!noClipboardItem) {
        window.ClipboardItem = class { constructor(map) { this.map = map; } };
        Object.defineProperty(window.navigator, "clipboard", { value: { write: async items => { written.push(items[0].map); } } });
      }
    },
  });
  const { document } = dom.window;
  if (noClipboardItem) document.execCommand = cmd => { execCopied = { cmd, html: document.body.lastElementChild.innerHTML /* the temp node the handler just appended */ }; return true; };
  await new Promise(r => setTimeout(r, 20));
  document.getElementById("sb-title").value = title;
  document.getElementById("sb-subtitle").value = subtitle;
  document.getElementById("sb-cover").value = cover;
  document.getElementById("sb-source").value = source;
  document.getElementById("sb-editor").innerHTML = editorHtml;
  document.getElementById("sb-copy").click();
  await new Promise(r => setTimeout(r, 40));
  const status = document.getElementById("sb-status").textContent;
  if (noClipboardItem) return { status, execCopied };
  const item = written[0];
  assert.ok(item, "nothing was written to the clipboard: " + status);
  const html = item["text/html"].text, plain = item["text/plain"].text;
  const fragment = html.replace(/^[\s\S]*<!--StartFragment-->/, "").replace(/<!--EndFragment-->[\s\S]*$/, "");
  const doc = new JSDOM("<body>" + fragment + "</body>").window.document;
  return { html, plain, fragment, doc, status, types: Object.keys(item),
    blocks: Array.from(doc.body.children), visible: doc.body.textContent,
    links: Array.from(doc.querySelectorAll("a")) };
}
const RAW_URL = /https?:\/\/|www\./i;
const tags = r => r.blocks.map(b => b.tagName.toLowerCase());

jsdomTest("title and subtitle are bold, and both clipboard formats are written", async () => {
  const r = await copy({ title: "عنوان اصلی", subtitle: "زیرعنوان", editorHtml: "<p>متن</p>" });
  assert.deepEqual(r.types.sort(), ["text/html", "text/plain"]);
  assert.match(r.status, /کپی شد/);
  assert.match(r.fragment, /^<p><strong><b>عنوان اصلی<\/b><\/strong><\/p><p><strong>زیرعنوان<\/strong><\/p>/);
  assert.ok(r.html.includes("<!--StartFragment-->") && r.html.includes("<!--EndFragment-->"));
  assert.equal(r.plain, "عنوان اصلی\n\nزیرعنوان\n\nمتن");
});

jsdomTest("Markdown headings become real headings (Chrome-style divs, first line is a bare text node)", async () => {
  const r = await copy({ editorHtml: "# تیتر یک<div>پاراگراف الف</div><div><br></div><div>## تیتر دو</div><div>پاراگراف ب</div><div>### تیتر سه</div><div>#### چهار</div><div>متن پایانی</div>" });
  assert.deepEqual(tags(r), ["p", "h1", "p", "h2", "p", "h3", "h3", "p"]);
  assert.equal(r.doc.querySelector("h1").textContent, "تیتر یک");
  assert.equal(r.doc.querySelector("h2").textContent, "تیتر دو");
  assert.ok(!/#/.test(r.fragment) && !/#/.test(r.plain), "no literal # may remain");
  assert.equal(r.plain, "T\n\nتیتر یک\n\nپاراگراف الف\n\nتیتر دو\n\nپاراگراف ب\n\nتیتر سه\n\nچهار\n\nمتن پایانی");
});

jsdomTest("Markdown typed as one plain-text block with newlines (textarea-style paste) is parsed", async () => {
  const r = await copy({ editorHtml: "# تیتر\n\nپاراگراف یک\nخط دوم\n\n## بخش\n\nپاراگراف دو" });
  assert.deepEqual(tags(r), ["p", "h1", "p", "p", "h2", "p"]);
  assert.equal(r.plain, "T\n\nتیتر\n\nپاراگراف یک\n\nخط دوم\n\nبخش\n\nپاراگراف دو");
});

jsdomTest("paragraphs stay independent in HTML and Plain Text (no gluing)", async () => {
  const r = await copy({ editorHtml: "<p>یک</p><p>دو</p><p>سه</p>" });
  assert.deepEqual(tags(r), ["p", "p", "p", "p"]);
  assert.equal(r.plain, "T\n\nیک\n\nدو\n\nسه");
  const br = await copy({ editorHtml: "<p>الف<br><br>ب<br>ج</p>" });
  assert.deepEqual(tags(br), ["p", "p", "p", "p"], "BR boundaries are split into real paragraphs");
  assert.equal(br.plain, "T\n\nالف\n\nب\n\nج");
});

jsdomTest("empty paragraphs (&nbsp;, <br>, zero-width) never reach the clipboard", async () => {
  const r = await copy({ editorHtml: "<p>الف</p><p>&nbsp;</p><div><br></div><p>\u200b</p><p>ب</p>" });
  assert.deepEqual(tags(r), ["p", "p", "p"]);
  assert.equal(r.plain, "T\n\nالف\n\nب");
});

jsdomTest("top-level text + inline tags form ONE paragraph instead of being torn apart", async () => {
  const r = await copy({ editorHtml: 'متن <b>پررنگ</b> و <a href="https://example.com/x">لینک</a> ادامه<div>پاراگراف بعد</div>' });
  assert.deepEqual(tags(r), ["p", "p", "p"]);
  assert.equal(r.blocks[1].innerHTML, 'متن <b>پررنگ</b> و <a href="https://example.com/x">لینک</a> ادامه');
  assert.equal(r.plain, "T\n\nمتن پررنگ و لینک ادامه\n\nپاراگراف بعد");
});

jsdomTest("Markdown links keep their text; the URL is only the href; Plain Text has the text only", async () => {
  const r = await copy({ editorHtml: "<p>برای جزئیات [این گزارش](https://example.com/report?a=1&b=2) را ببینید و **نکتهٔ مهم** را بخوانید.</p>" });
  const a = r.links[0];
  assert.equal(a.textContent, "این گزارش");
  assert.equal(a.getAttribute("href"), "https://example.com/report?a=1&b=2");
  assert.equal(r.blocks[1].querySelector("strong").textContent, "نکتهٔ مهم", "bold comes from the body paragraph, not the title");
  assert.ok(!RAW_URL.test(r.visible) && !RAW_URL.test(r.plain));
  assert.ok(!r.plain.includes("[") && !r.plain.includes("**"));
  assert.equal(r.plain, "T\n\nبرای جزئیات این گزارش را ببینید و نکتهٔ مهم را بخوانید.");
});

jsdomTest("mixed rich + literal Markdown inside one paragraph is converted too", async () => {
  const r = await copy({ editorHtml: "<p><b>مهم:</b> نگاه کن به [منبع](https://example.com/s)</p>" });
  assert.equal(r.blocks[1].innerHTML.replace(/ target="_blank" rel="noopener noreferrer"/, ""), '<b>مهم:</b> نگاه کن به <a href="https://example.com/s">منبع</a>');
});

jsdomTest("lists, quotes and rules from Markdown become real blocks", async () => {
  const r = await copy({ editorHtml: "<div>- الف</div><div>- ب</div><div>متن میانی</div><div>1. یک</div><div>2. دو</div><div>&gt; نقل قول</div><div>---</div>" });
  assert.deepEqual(tags(r), ["p", "ul", "p", "ol", "blockquote", "hr"]);
  assert.equal(r.doc.querySelectorAll("ul li").length, 2);
  assert.equal(r.doc.querySelectorAll("ol li").length, 2);
  assert.equal(r.plain, "T\n\n- الف\n- ب\n\nمتن میانی\n\n1. یک\n2. دو\n\nنقل قول");
});

const sourceVariants = {
  "legacy anchor label": `<p>متن</p><p><a href="${SOURCE}">ادامه مطلب در وب‌سایت نویز</a></p>`,
  "raw URL paragraph": `<p>متن</p><p>${SOURCE}</p>`,
  "raw URL, no trailing slash in href vs field": `<p>متن</p><p>https://noysdc.ir/story</p>`,
  "anchor whose text is the URL": `<p>متن</p><p><a href="${SOURCE}">${SOURCE}</a></p>`,
  "Markdown link with URL as text": `<p>متن</p><p>[${SOURCE}](${SOURCE})</p>`,
  "Markdown link with custom text": `<p>متن</p><p>[خواندن بیشتر](${SOURCE})</p>`,
  "Markdown link, Chrome divs": `متن<div>[ادامه](${SOURCE})</div>`,
  "tracking params and hash": `<p>متن</p><p><a href="${SOURCE}?utm_source=x#top">${SOURCE}?utm_source=x#top</a></p>`,
  "no link in the editor at all": "<p>متن</p>",
};
for (const [name, editorHtml] of Object.entries(sourceVariants)) {
  jsdomTest(`article link → one closing «${LABEL}» link, URL only as href (${name})`, async () => {
    const r = await copy({ source: SOURCE, editorHtml });
    assert.equal(r.links.length, 1, r.fragment);
    const a = r.links[0], last = r.blocks[r.blocks.length - 1];
    assert.equal(a.textContent, LABEL);
    assert.equal(a.getAttribute("href"), SOURCE);
    assert.equal(a.getAttribute("target"), "_blank");
    assert.match(a.getAttribute("rel"), /noopener/);
    assert.equal(last.tagName, "P");
    assert.equal(last.innerHTML.includes("<a "), true);
    assert.equal(last.textContent, LABEL, "the closing paragraph is only the link");
    assert.ok(!RAW_URL.test(r.visible), "no raw URL in visible HTML text: " + r.visible);
    assert.ok(!RAW_URL.test(r.plain), "no raw URL in plain text: " + r.plain);
    assert.equal(r.plain, "T\n\nمتن\n\n" + LABEL);
  });
}

jsdomTest("a source link inside a running sentence is kept; the closing link is still added once", async () => {
  const r = await copy({ source: SOURCE, editorHtml: `<p>در <a href="${SOURCE}">همین پرونده</a> آمده است.</p>` });
  assert.equal(r.links.length, 2);
  assert.equal(r.links[0].textContent, "همین پرونده");
  assert.equal(r.links[1].textContent, LABEL);
  assert.equal(r.plain, `T\n\nدر همین پرونده آمده است.\n\n${LABEL}`);
});

jsdomTest("without a source URL no closing link is invented; foreign/non-NOYS source is not linked", async () => {
  const none = await copy({ editorHtml: "<p>متن</p>" });
  assert.equal(none.links.length, 0);
  assert.equal(none.plain, "T\n\nمتن");
  const foreign = await copy({ source: "https://example.com/a", editorHtml: "<p>متن</p>" });
  assert.equal(foreign.links.length, 0);
});

jsdomTest("any other bare URL or URL-text link also loses its raw form", async () => {
  const r = await copy({ editorHtml: '<p>منبع: https://www.example.com/a/b?x=1, و www.other.org/page.</p><p><a href="https://third.net/z">https://third.net/z</a></p>' });
  assert.deepEqual(r.links.map(a => [a.textContent, a.getAttribute("href")]), [
    ["example.com", "https://www.example.com/a/b?x=1"],
    ["other.org", "https://www.other.org/page"],
    ["third.net", "https://third.net/z"],
  ]);
  assert.ok(!RAW_URL.test(r.visible) && !RAW_URL.test(r.plain));
  assert.equal(r.plain, "T\n\nمنبع: example.com, و other.org.\n\nthird.net");
});

jsdomTest("a stored (legacy) auto-generated draft copies cleanly", async () => {
  const r = await copy({ title: "پرونده", source: SOURCE,
    editorHtml: `<h2>پرونده</h2><p>خط یک<br><br>خط دو</p><p>این مطلب بخشی از پرونده است.</p><p><a href="${SOURCE}">ادامه مطلب در وب‌سایت نویز</a></p>` });
  assert.deepEqual(tags(r), ["p", "h2", "p", "p", "p", "p"]);
  assert.equal(r.links.length, 1);
  assert.equal(r.links[0].textContent, LABEL);
  assert.equal(r.plain, `پرونده\n\nپرونده\n\nخط یک\n\nخط دو\n\nاین مطلب بخشی از پرونده است.\n\n${LABEL}`);
});

jsdomTest("cover image stays an <img>; its URL never appears as text", async () => {
  const r = await copy({ cover: "https://noysdc.ir/assets/c.webp", editorHtml: "<p>متن</p>" });
  assert.equal(r.doc.querySelector("img").getAttribute("src"), "https://noysdc.ir/assets/c.webp");
  assert.ok(!RAW_URL.test(r.visible) && !RAW_URL.test(r.plain));
});

jsdomTest("HTML is escaped (no markup injection from title or text)", async () => {
  const r = await copy({ title: "<img src=x onerror=alert(1)>", editorHtml: "<p>&lt;script&gt;alert(1)&lt;/script&gt; و [x](https://example.com/&quot;onmouseover=&quot;)</p>" });
  assert.ok(!r.doc.querySelector("script"));
  assert.ok(!r.doc.querySelector("img[onerror]"));
  assert.ok(!r.doc.querySelector("[onmouseover]"));
});

jsdomTest("fallback copy path (no ClipboardItem) puts the same cleaned HTML on the selection", async () => {
  const r = await copy({ source: SOURCE, editorHtml: `# تیتر<div>متن ${SOURCE}</div>`, noClipboardItem: true });
  assert.equal(r.execCopied && r.execCopied.cmd, "copy");
  assert.match(r.execCopied.html, /<h1>تیتر<\/h1>/);
  assert.ok(r.execCopied.html.includes(LABEL));
  assert.ok(!r.execCopied.html.replace(/<a [^>]*>/g, "").replace(/<[^>]*>/g, "").match(RAW_URL));
  assert.match(r.status, /کپی شد/);
});

test("new auto-generated drafts store the same closing-link label", async () => {
  const feed = `<feed><entry><id>${SOURCE}</id><title>پرونده تازه</title><link rel="alternate" href="${SOURCE}"/><summary>خلاصه</summary><content>&lt;p&gt;متن&lt;/p&gt;&lt;img src="https://noysdc.ir/assets/s.webp"/&gt;</content></entry></feed>`;
  let bound = null;
  const env = { DB: { prepare(sql) { return { bind(...a) { if (sql.startsWith("INSERT")) bound = a; return this; }, async first() { return bound ? { id: 1 } : null; }, async run() { return {}; } }; } } };
  const original = globalThis.fetch;
  globalThis.fetch = async () => new Response(feed);
  try {
    const res = await handleSubstackApi(new Request("https://desk.noysdc.ir/admin/api/substack/generate", { method: "POST", headers: { origin: "https://desk.noysdc.ir", "content-type": "application/json" }, body: "{}" }), env, "/admin/api/substack/generate");
    assert.equal(res.status, 200);
    assert.ok(bound[2].includes(`<a href="${SOURCE}">${LABEL}</a>`));
  } finally { globalThis.fetch = original; }
});
