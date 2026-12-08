const ORIGIN = "https://noysdc.ir";
const INDEX_URL = ORIGIN + "/social-content.json";
function json(data, status = 200) {
  return new Response(JSON.stringify(data), { status, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", "x-content-type-options": "nosniff" } });
}
function plain(value, max = 1200) {
  return String(value ?? "").replace(/<[^>]*>/g, " ").replace(/&nbsp;/gi, " ").replace(/&amp;/gi, "&").replace(/&quot;/gi, '"').replace(/&#39;|&apos;/gi, "'").replace(/[\u200b\ufeff\u00a0]/g, " ").replace(/\s+/g, " ").trim().slice(0, max);
}
function ownUrl(value) {
  try {
    const u = new URL(String(value || "").trim());
    return u.protocol === "https:" && (u.hostname === "noysdc.ir" || u.hostname.endsWith(".noysdc.ir")) ? u.href : "";
  } catch (_) { return ""; }
}
function normalizeItems(items, kind) {
  if (!Array.isArray(items)) return [];
  return items.slice(0, 500).map(item => {
    const url = ownUrl(item?.url), title = plain(item?.title, 220);
    if (!url || !title) return null;
    return { id: kind + ":" + url, kind, title, description: plain(item?.description, 1200), url, image: String(item?.image || ""), date: plain(item?.date, 60), article_count: Math.max(0, Number(item?.article_count || 0)) };
  }).filter(Boolean);
}
export function sanitizeSocialContent(input) {
  const data = input && typeof input === "object" ? input : {};
  return { articles: normalizeItems(data.articles, "article"), podcasts: normalizeItems(data.podcasts, "podcast"), series: normalizeItems(data.series, "series") };
}
function truncate(value, max) {
  const chars = Array.from(String(value || "").trim());
  if (max <= 0) return "";
  if (chars.length <= max) return chars.join("");
  let cut = chars.slice(0, Math.max(1, max - 1)).join("");
  const boundary = cut.lastIndexOf(" ");
  if (boundary > Math.floor(max * 0.55)) cut = cut.slice(0, boundary);
  return cut.trim().replace(/[،؛:—-]+$/g, "") + "…";
}
export function buildSocialPost(item) {
  if (!item || typeof item !== "object") throw new Error("محتوای انتخاب‌شده معتبر نیست.");
  const title = truncate(plain(item.title, 500), 105), url = ownUrl(item.url);
  if (!title || !url) throw new Error("عنوان یا لینک معتبر برای این محتوا پیدا نشد.");
  const labels = { article: "ادامه روایت:", podcast: "شنیدن اپیزود:", series: "مشاهده پرونده:" };
  const linkLine = (labels[item.kind] || "مشاهده در نویز:") + " " + url;
  const fixed = Array.from(title + "\n\n" + "\n\n" + linkLine).length;
  const description = truncate(plain(item.description, 1200), Math.max(0, 275 - fixed));
  const text = [title, description, linkLine].filter(Boolean).join("\n\n");
  return { text, character_count: Array.from(text).length, limit: 500 };
}
function splitIntoChunks(value, max) {
  const words = String(value || "").trim().split(/\s+/).filter(Boolean);
  const chunks = [];
  let current = "";
  for (const word of words) {
    const next = current ? current + " " + word : word;
    if (Array.from(next).length > max && current) { chunks.push(current); current = word; }
    else current = next;
  }
  if (current) chunks.push(current);
  return chunks;
}
export function buildSocialThread(item) {
  if (!item || typeof item !== "object") throw new Error("محتوای انتخاب‌شده معتبر نیست.");
  const title = truncate(plain(item.title, 500), 115), url = ownUrl(item.url);
  if (!title || !url) throw new Error("عنوان یا لینک معتبر برای این محتوا پیدا نشد.");
  const description = plain(item.description, 1200);
  const chunks = splitIntoChunks(description, 330).slice(0, 4);
  const bodies = [];
  if (chunks.length) {
    bodies.push(title + "\n\n" + chunks[0]);
    for (const chunk of chunks.slice(1)) bodies.push(chunk);
  } else bodies.push(title);
  const linkLabels = { article: "متن کامل روایت:", podcast: "شنیدن اپیزود:", series: "مطالعه پرونده:" };
  const linkLine = (linkLabels[item.kind] || "ادامه در نویز:") + " " + url;
  const last = bodies.length - 1;
  if (Array.from(bodies[last] + "\n\n" + linkLine).length <= 470) bodies[last] += "\n\n" + linkLine;
  else bodies.push(linkLine);
  const total = bodies.length;
  const posts = bodies.map((body, index) => {
    const text = Array.from(String(index + 1) + "/" + String(total) + "\n" + body).length <= 500
      ? String(index + 1) + "/" + String(total) + "\n" + body
      : String(index + 1) + "/" + String(total) + "\n" + truncate(body, 490 - String(index + 1).length - String(total).length - 2);
    return { text, character_count: Array.from(text).length, limit: 500 };
  });
  return { posts, post_count: posts.length, total_characters: posts.reduce((sum, post) => sum + post.character_count, 0), limit: 500 };
}
async function loadContent() {
  const r = await fetch(INDEX_URL, { headers: { accept: "application/json", "user-agent": "NOYS-Social-Panel/1.0" }, redirect: "error", cache: "no-store" });
  if (!r.ok) throw new Error("فهرست محتوای سایت در دسترس نیست (HTTP " + r.status + ").");
  return sanitizeSocialContent(await r.json());
}
export async function handleSocialApi(request, path) {
  if (path === "/admin/api/social/content" && request.method === "GET") {
    try { return json({ ok: true, updated_at: Math.floor(Date.now() / 1000), content: await loadContent() }); }
    catch (e) { return json({ error: String(e?.message || "دریافت فهرست محتوا ناموفق بود.").slice(0, 240) }, 503); }
  }
  if (path === "/admin/api/social/draft" && request.method === "POST") {
    let body;
    try { body = await request.json(); } catch (_) { return json({ error: "درخواست تولید متن معتبر نیست." }, 400); }
    const map = { article: "articles", podcast: "podcasts", series: "series" };
    const collection = map[String(body?.kind || "")], url = ownUrl(body?.url);
    if (!collection || !url) return json({ error: "نوع محتوا یا لینک انتخاب‌شده معتبر نیست." }, 400);
    try {
      const content = await loadContent(), item = content[collection].find(x => x.url === url);
      if (!item) return json({ error: "محتوای انتخاب‌شده در فهرست فعلی سایت پیدا نشد." }, 404);
      const format = String(body?.format || "single");
      if (format === "series") return json({ ok: true, format, draft: buildSocialThread(item), item });
      if (format !== "single") return json({ error: "قالب انتشار معتبر نیست." }, 400);
      return json({ ok: true, format, draft: buildSocialPost(item), item });
    } catch (e) { return json({ error: String(e?.message || "تولید متن ناموفق بود.").slice(0, 240) }, 503); }
  }
  return json({ error: "Not found" }, 404);
}
export function socialDashboard() {
  const content = `
<style>
.social-toolbar{display:grid;grid-template-columns:minmax(150px,.7fr) minmax(180px,1.4fr) auto;gap:10px;margin-bottom:14px}
.social-toolbar select,.social-toolbar input,.social-copy{width:100%;min-width:0;border:1px solid var(--line);border-radius:10px;padding:11px 13px;color:var(--text);font:inherit;background:rgba(0,0,0,.22)}
.social-workspace{display:grid;grid-template-columns:minmax(260px,.9fr) minmax(320px,1.1fr);gap:14px}
.social-items{display:grid;gap:8px;max-height:650px;overflow:auto}
.social-item{width:100%;text-align:right;border:1px solid var(--line);border-radius:11px;padding:12px;background:rgba(255,255,255,.035);color:var(--text);font:inherit;cursor:pointer}
.social-item:hover,.social-item.active{border-color:rgba(255,242,0,.45);background:rgba(255,242,0,.07)}
.social-item strong{display:block;font-size:13px;line-height:1.8}.social-item small{display:block;color:var(--muted);font-size:10px;margin-top:4px}
.social-copy{min-height:220px;resize:vertical;line-height:2;direction:rtl}
.social-format{width:100%;margin:7px 0 12px;border:1px solid var(--line);border-radius:10px;padding:11px 13px;color:var(--text);font:inherit;background:rgba(0,0,0,.22)}
.social-series-post{border:1px solid var(--line);border-radius:11px;padding:12px;margin:10px 0;background:rgba(255,255,255,.025)}
.social-series-head{display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:8px;font-size:12px}
.social-series-post .social-copy{min-height:130px}
.social-actions{display:flex;flex-wrap:wrap;gap:8px;margin-top:10px}.social-actions .btn{cursor:pointer}
.social-selected{font-weight:700;margin-bottom:8px;line-height:1.8}.social-empty{padding:22px;text-align:center;color:var(--muted);font-size:12px}
.social-note{margin-top:12px;color:var(--muted);font-size:11px;line-height:1.9}
@media(max-width:760px){.social-toolbar{grid-template-columns:1fr}.social-workspace{grid-template-columns:1fr}.social-items{max-height:360px}.social-copy{min-height:190px}}
</style>
<div class="notice" id="social-notice">در حال دریافت فهرست مقالات، پادکست‌ها و پرونده‌ها…</div>
<div class="social-toolbar">
  <select id="social-kind" aria-label="نوع محتوا"><option value="articles">مقالات</option><option value="podcasts">پادکست‌ها</option><option value="series">پرونده‌ها</option></select>
  <input id="social-search" type="search" placeholder="جست‌وجو در عنوان و توضیحات…" autocomplete="off">
  <button class="btn" id="social-refresh" type="button">به‌روزرسانی فهرست</button>
</div>
<div class="social-workspace">
  <section class="card"><div class="section-head"><h2>انتخاب محتوا</h2><span class="sub" id="social-count">—</span></div><div class="social-items" id="social-items"><div class="social-empty">در انتظار دریافت فهرست…</div></div></section>
  <section class="card">
    <div class="section-head"><h2>ساخت محتوای Threads</h2><span class="sub">انتشار دستی با کپی متن</span></div>
    <div class="social-selected" id="social-selected">هنوز محتوایی انتخاب نشده است.</div>
    <label class="sub" for="social-format">قالب انتشار</label>
    <select id="social-format" class="social-format"><option value="single">تک‌ترد · یک پست مستقل</option><option value="series">سریالی · چند پست پیوسته</option></select>
    <div id="social-output"><textarea class="social-copy" id="social-copy" placeholder="بعد از انتخاب محتوا، متن اینجا ساخته می‌شود." spellcheck="true"></textarea></div>
    <div class="social-actions"><button class="btn primary" id="social-copy-button" type="button" disabled>کپی متن</button><button class="btn" id="social-threads-button" type="button" disabled>بازکردن Threads</button></div>
    <p class="social-note">متن‌ها پیش‌نویس قابل ویرایش‌اند. در حالت سریالی، هر بخش جداگانه کپی می‌شود تا بتوانی آن‌ها را به‌ترتیب در Threads منتشر کنی و به هم وصل کنی. هیچ توکن یا دسترسی Meta لازم نیست.</p>
  </section>
</div>`;
  const script = `
<script>
(() => {
  const kind=document.getElementById("social-kind"), search=document.getElementById("social-search"), list=document.getElementById("social-items");
  const notice=document.getElementById("social-notice"), count=document.getElementById("social-count"), selectedTitle=document.getElementById("social-selected");
  const output=document.getElementById("social-output"), format=document.getElementById("social-format"), copyButton=document.getElementById("social-copy-button"), threadsButton=document.getElementById("social-threads-button"), refreshButton=document.getElementById("social-refresh");
  let content=null, activeItem=null, requestVersion=0, currentDraft=null;
  const labels={articles:"مقاله",podcasts:"اپیزود",series:"پرونده"}, number=v=>new Intl.NumberFormat("fa-IR").format(Number(v||0));
  function reset(){activeItem=null;currentDraft=null;selectedTitle.textContent="هنوز محتوایی انتخاب نشده است.";output.replaceChildren();copyButton.disabled=true;threadsButton.disabled=true}
  function render(){
    const items=content&&Array.isArray(content[kind.value])?content[kind.value]:[], q=search.value.trim().toLocaleLowerCase("fa");
    const filtered=items.filter(x=>!q||(x.title+" "+x.description).toLocaleLowerCase("fa").includes(q));
    count.textContent=number(filtered.length)+" مورد";list.replaceChildren();
    if(!filtered.length){const e=document.createElement("div");e.className="social-empty";e.textContent=q?"محتوایی با این عبارت پیدا نشد.":"در این دسته هنوز محتوایی ثبت نشده است.";list.appendChild(e);return}
    filtered.forEach(item=>{const b=document.createElement("button");b.type="button";b.className="social-item"+(activeItem&&activeItem.url===item.url?" active":"");
      const t=document.createElement("strong");t.textContent=item.title;const m=document.createElement("small");
      m.textContent=labels[kind.value]+(item.date?" · "+item.date:"")+(kind.value==="series"&&item.article_count?" · "+number(item.article_count)+" مقاله":"");
      b.append(t,m);b.addEventListener("click",()=>selectItem(item,b));list.appendChild(b)});
  }
  async function selectItem(item,button){
    const version=++requestVersion;reset();selectedTitle.textContent=item.title;notice.textContent="در حال ساخت متن…";
    try{const r=await fetch("/admin/api/social/draft",{method:"POST",credentials:"same-origin",headers:{"content-type":"application/json"},body:JSON.stringify({kind:item.kind,url:item.url,format:format.value})});
      const d=await r.json();if(!r.ok)throw new Error(d.error||"متن ساخته نشد.");if(version!==requestVersion)return;
      activeItem=item;currentDraft=d.draft;
      if(d.format==="series"){
        d.draft.posts.forEach((post,index)=>{const card=document.createElement("div");card.className="social-series-post";const head=document.createElement("div");head.className="social-series-head";const label=document.createElement("strong");label.textContent="بخش "+number(index+1)+" از "+number(d.draft.post_count);const copy=document.createElement("button");copy.type="button";copy.className="btn";copy.dataset.copyIndex=String(index);copy.textContent="کپی این بخش";head.append(label,copy);const area=document.createElement("textarea");area.className="social-copy";area.spellcheck=true;area.value=post.text;card.append(head,area);output.appendChild(card)});
        copyButton.textContent="کپی همه بخش‌ها";
        notice.textContent="سری آماده شد · "+number(d.draft.post_count)+" پست · هر پست حداکثر ۵۰۰ نویسه";
      }else{
        const area=document.createElement("textarea");area.className="social-copy";area.id="social-copy";area.spellcheck=true;area.value=d.draft.text;output.appendChild(area);
        copyButton.textContent="کپی متن";notice.textContent="متن آماده شد · "+number(d.draft.character_count)+" نویسه";
      }
      copyButton.disabled=false;threadsButton.disabled=false;
      list.querySelectorAll(".social-item").forEach(n=>n.classList.remove("active"));button.classList.add("active");
    }catch(e){if(version===requestVersion)notice.textContent="خطا در ساخت متن: "+e.message}
  }
  async function load(){
    refreshButton.disabled=true;notice.textContent="در حال دریافت فهرست از سایت NOYS…";
    try{const r=await fetch("/admin/api/social/content",{credentials:"same-origin",cache:"no-store"}),d=await r.json();if(!r.ok)throw new Error(d.error||"فهرست دریافت نشد.");
      content=d.content;reset();render();const total=content.articles.length+content.podcasts.length+content.series.length;notice.textContent="فهرست به‌روز شد · "+number(total)+" مورد در سه دسته";
    }catch(e){notice.textContent="خطا در دریافت فهرست: "+e.message;list.textContent="فهرست فعلاً در دسترس نیست. دوباره به‌روزرسانی را بزن."}
    finally{refreshButton.disabled=false}
  }
  async function copyValue(value){try{await navigator.clipboard.writeText(value);notice.textContent="کپی شد؛ می‌توانی در Threads منتشرش کنی."}catch(_){notice.textContent="کپی خودکار در دسترس نیست؛ متن را از کادر انتخاب و کپی کن."}}
  copyButton.addEventListener("click",()=>{if(!currentDraft)return;const value=Array.isArray(currentDraft.posts)?currentDraft.posts.map(p=>p.text).join("\n\n──────────\n\n"):currentDraft.text;copyValue(value)});
  output.addEventListener("click",event=>{const button=event.target.closest("[data-copy-index]");if(!button||!currentDraft?.posts)return;const post=currentDraft.posts[Number(button.dataset.copyIndex)];if(post)copyValue(post.text)});
  threadsButton.addEventListener("click",()=>window.open("https://www.threads.com/","_blank","noopener,noreferrer"));
  kind.addEventListener("change",()=>{requestVersion++;reset();render()});
  format.addEventListener("change",()=>{if(activeItem){const item=activeItem;const button=[...list.querySelectorAll(".social-item")].find(n=>n.classList.contains("active"));if(button)selectItem(item,button)}});
  search.addEventListener("input",render);refreshButton.addEventListener("click",load);load();
})();
</script>`;
  return { content, script };
}
