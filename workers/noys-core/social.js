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
  return { text, character_count: Array.from(text).length, limit: 280 };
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
      return json({ ok: true, draft: buildSocialPost(item), item });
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
    <div class="section-head"><h2>متن آماده انتشار</h2><span class="sub">یک متن مشترک برای هر دو شبکه</span></div>
    <div class="social-selected" id="social-selected">هنوز محتوایی انتخاب نشده است.</div>
    <textarea class="social-copy" id="social-copy" placeholder="بعد از انتخاب یک مقاله، اپیزود یا پرونده، متن اینجا ساخته می‌شود." spellcheck="true"></textarea>
    <div class="social-actions"><button class="btn primary" id="social-copy-button" type="button" disabled>کپی متن</button><button class="btn" id="social-threads-button" type="button" disabled>بازکردن Threads</button><button class="btn" id="social-x-button" type="button" disabled>بازکردن X</button></div>
    <p class="social-note">انتشار خودکار هنوز فعال نشده است. ابتدا باید اپلیکیشن رسمی Meta و مجوز انتشار حساب Threads بررسی و تأیید شود. در این مرحله هیچ رمز یا توکنی در پنل وارد نمی‌کنی؛ فقط متن را کپی می‌کنی و دستی منتشر می‌کنی.</p>
  </section>
</div>`;
  const script = `
<script>
(() => {
  const kind=document.getElementById("social-kind"), search=document.getElementById("social-search"), list=document.getElementById("social-items");
  const notice=document.getElementById("social-notice"), count=document.getElementById("social-count"), selectedTitle=document.getElementById("social-selected");
  const copyText=document.getElementById("social-copy"), copyButton=document.getElementById("social-copy-button"), threadsButton=document.getElementById("social-threads-button"), xButton=document.getElementById("social-x-button"), refreshButton=document.getElementById("social-refresh");
  let content=null, activeItem=null, requestVersion=0;
  const labels={articles:"مقاله",podcasts:"اپیزود",series:"پرونده"}, number=v=>new Intl.NumberFormat("fa-IR").format(Number(v||0));
  function reset(){activeItem=null;selectedTitle.textContent="هنوز محتوایی انتخاب نشده است.";copyText.value="";copyButton.disabled=true;threadsButton.disabled=true;xButton.disabled=true}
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
    const version=++requestVersion;reset();selectedTitle.textContent=item.title;notice.textContent="در حال ساخت متن معرفی…";
    try{const r=await fetch("/admin/api/social/draft",{method:"POST",credentials:"same-origin",headers:{"content-type":"application/json"},body:JSON.stringify({kind:item.kind,url:item.url})});
      const d=await r.json();if(!r.ok)throw new Error(d.error||"متن ساخته نشد.");if(version!==requestVersion)return;
      activeItem=item;copyText.value=d.draft.text;copyButton.disabled=false;threadsButton.disabled=false;xButton.disabled=false;
      list.querySelectorAll(".social-item").forEach(n=>n.classList.remove("active"));button.classList.add("active");
      notice.textContent="متن آماده شد · "+number(d.draft.character_count)+" نویسه";
    }catch(e){if(version===requestVersion)notice.textContent="خطا در ساخت متن: "+e.message}
  }
  async function load(){
    refreshButton.disabled=true;notice.textContent="در حال دریافت فهرست از سایت NOYS…";
    try{const r=await fetch("/admin/api/social/content",{credentials:"same-origin",cache:"no-store"}),d=await r.json();if(!r.ok)throw new Error(d.error||"فهرست دریافت نشد.");
      content=d.content;reset();render();const total=content.articles.length+content.podcasts.length+content.series.length;notice.textContent="فهرست به‌روز شد · "+number(total)+" مورد در سه دسته";
    }catch(e){notice.textContent="خطا در دریافت فهرست: "+e.message;list.textContent="فهرست فعلاً در دسترس نیست. دوباره به‌روزرسانی را بزن."}
    finally{refreshButton.disabled=false}
  }
  copyButton.addEventListener("click",async()=>{try{await navigator.clipboard.writeText(copyText.value);notice.textContent="متن کپی شد؛ حالا می‌توانی در هر دو شبکه منتشرش کنی."}catch(_){copyText.focus();copyText.select();notice.textContent="متن انتخاب شد؛ اگر کپی خودکار انجام نشد، آن را کپی کن."}});
  threadsButton.addEventListener("click",()=>window.open("https://www.threads.com/","_blank","noopener,noreferrer"));
  xButton.addEventListener("click",()=>window.open("https://twitter.com/intent/tweet?text="+encodeURIComponent(copyText.value),"_blank","noopener,noreferrer"));
  kind.addEventListener("change",()=>{requestVersion++;reset();render()});search.addEventListener("input",render);refreshButton.addEventListener("click",load);load();
})();
</script>`;
  return { content, script };
}
