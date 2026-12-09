import { buildSocialPost, buildInstagramCaption, generateDistributionThreadsDraft } from "./social.js";
const ORIGIN = "https://noysdc.ir";
const PLATFORMS = new Set(["telegram", "threads", "x", "instagram", "substack", "newsletter"]);
const KINDS = { article: "articles", podcast: "podcasts", series: "series" };
const STATUSES = new Set(["pending", "approved", "copied", "scheduled", "published", "failed"]);

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", "x-content-type-options": "nosniff" }
  });
}
function ownUrl(value) {
  try {
    const url = new URL(String(value || "").trim());
    return url.protocol === "https:" && (url.hostname === "noysdc.ir" || url.hostname.endsWith(".noysdc.ir")) ? url.href : "";
  } catch (_) { return ""; }
}
function plain(value, max = 6000) {
  return String(value ?? "").replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, "").slice(0, max);
}
async function loadContent() {
  const response = await fetch(ORIGIN + "/social-content.json", {
    headers: { accept: "application/json", "user-agent": "NOYS-Distribution-Queue/1.0" },
    redirect: "manual",
    cache: "no-store"
  });
  if (!response.ok) throw new Error("فهرست محتوای سایت در دسترس نیست (HTTP " + response.status + ").");
  const raw = await response.json();
  const clean = (items, kind) => Array.isArray(items) ? items.slice(0, 500).map(item => {
    const url = ownUrl(item && item.url);
    const title = plain(item && item.title, 240).trim();
    if (!url || !title) return null;
    return { kind, title, url, description: plain(item.description, 1200), date: plain(item.date, 60) };
  }).filter(Boolean) : [];
  return {
    articles: clean(raw.articles, "article"),
    podcasts: clean(raw.podcasts, "podcast"),
    series: clean(raw.series, "series")
  };
}
const AUTO_DESTINATIONS = ["telegram", "threads", "instagram", "newsletter"];
async function distributionDraft(item, platform, env) {
  if (platform === "threads") {
    try {
      const draft = await generateDistributionThreadsDraft(item, env);
      return draft.text;
    } catch (error) {
      // Keep discovery resilient when Gemini quota/network is unavailable.
      // Never disguise a mechanical title+description concatenation as a
      // finished Threads post; leave a clear, actionable queue placeholder.
      const detail = String(error?.message || error || "خطای نامشخص").replace(/[\r\n\t]+/g, " ").slice(0, 220);
      return [
        "پیش‌نویس هوشمند Threads هنوز آماده نشده است.",
        "برای ساخت متن، این محتوا را در پنل توزیع انتخاب کن و «تولید متن مقصد» را بزن.",
        "علت: " + detail,
        "منبع: " + item.url
      ].join("\n\n");
    }
  }
  if (platform === "instagram") return buildInstagramCaption(item).text;
  if (platform === "newsletter") return ["موضوع: " + item.title, item.description, "ادامه مطلب: " + item.url].filter(Boolean).join("\n\n");
  return [item.title, item.description, "ادامه در نویز: " + item.url].filter(Boolean).join("\n\n");
}
function isPublishedAfterDiscoveryBaseline(value, baselineAt) {
  const raw = String(value || "").trim();
  if (!raw) return false;
  const publishedAt = Date.parse(raw);
  // Date-only values resolve to midnight. They cannot prove that a same-day item
  // was published after the baseline, so the conservative archive safeguard wins.
  return Number.isFinite(publishedAt) && publishedAt > Number(baselineAt || 0) * 1000;
}
export async function discoverNewDistributionContent(env) {
  if (!env || !env.DB) return { skipped: "database_unavailable" };
  const content = await loadContent();
  const now = Math.floor(Date.now() / 1000);
  await env.DB.prepare("INSERT OR IGNORE INTO distribution_discovery_state(id,initialized,updated_at) VALUES(1,0,?)").bind(now).run();
  const state = await env.DB.prepare("SELECT initialized,updated_at FROM distribution_discovery_state WHERE id=1").first();
  const baselineRow = await env.DB.prepare("SELECT MIN(first_seen_at) AS baseline_at FROM distribution_discovery_items").first();
  const baselineAt = Number(baselineRow?.baseline_at || state?.updated_at || now);
  if (!state || Number(state.initialized) !== 1) {
    let baseline = 0;
    for (const [kind, items] of Object.entries(content)) {
      for (const item of items) {
        await env.DB.prepare("INSERT OR IGNORE INTO distribution_discovery_items(source_url,source_kind,first_seen_at,auto_queued) VALUES(?,?,?,0)")
          .bind(item.url, item.kind, now).run();
        baseline++;
      }
    }
    await env.DB.prepare("UPDATE distribution_discovery_state SET initialized=1,updated_at=? WHERE id=1").bind(now).run();
    return { initialized: true, baseline_items: baseline, queued_items: 0 };
  }
  let discovered = 0, queued = 0, baselineBackfilled = 0;
  for (const items of Object.values(content)) {
    for (const item of items) {
      const seen = await env.DB.prepare("SELECT source_url FROM distribution_discovery_items WHERE source_url=?").bind(item.url).first();
      if (seen) continue;
      // Only an explicit publication timestamp later than the first-seen baseline
      // can enter the queue. Date-only, undated and older items stay read-only archive.
      if (!isPublishedAfterDiscoveryBaseline(item.date, baselineAt)) {
        await env.DB.prepare("INSERT OR IGNORE INTO distribution_discovery_items(source_url,source_kind,first_seen_at,auto_queued) VALUES(?,?,?,0)")
          .bind(item.url, item.kind, now).run();
        baselineBackfilled++;
        continue;
      }
      for (const platform of AUTO_DESTINATIONS) {
        await env.DB.prepare("INSERT OR IGNORE INTO distribution_queue(source_kind,source_url,source_title,platform,status,content_text,created_at,updated_at) VALUES(?,?,?,?,'pending',?,?,?)")
          .bind(item.kind, item.url, item.title, platform, await distributionDraft(item, platform, env), now, now).run();
        queued++;
      }
      await env.DB.prepare("INSERT OR IGNORE INTO distribution_discovery_items(source_url,source_kind,first_seen_at,auto_queued) VALUES(?,?,?,1)")
        .bind(item.url, item.kind, now).run();
      discovered++;
    }
  }
  await env.DB.prepare("UPDATE distribution_discovery_state SET updated_at=? WHERE id=1").bind(now).run();
  return { initialized: true, discovered_items: discovered, queued_items: queued, baseline_backfilled_items: baselineBackfilled };
}
async function selectedSource(kind, url) {
  const collection = KINDS[kind];
  if (!collection || !ownUrl(url)) return null;
  const content = await loadContent();
  return content[collection].find(item => item.url === url) || null;
}
function metricsJson(value) {
  if (!value || typeof value !== "object" || Array.isArray(value)) return "{}";
  const allowed = ["views", "clicks", "reactions", "comments", "shares"];
  const clean = {};
  for (const key of allowed) {
    if (value[key] === undefined || value[key] === null || value[key] === "") continue;
    const n = Number(value[key]);
    if (Number.isFinite(n) && n >= 0 && n <= 1000000000) clean[key] = Math.floor(n);
  }
  return JSON.stringify(clean);
}
export async function handleDistributionApi(request, env, path) {
  if (!env || !env.DB) return json({ error: "اتصال دیتابیس در دسترس نیست." }, 503);
  if (request.method === "GET" && path === "/admin/api/distribution/status") {
    try {
      const catalogue = await loadContent();
      let discovery = { available: false, initialized: false, updated_at: null, total_items: 0, auto_queued_items: 0, error: "" };
      try {
        const [state, totals, trackedRows] = await Promise.all([
          env.DB.prepare("SELECT initialized,updated_at FROM distribution_discovery_state WHERE id=1").first(),
          env.DB.prepare("SELECT COUNT(*) AS total,COALESCE(SUM(auto_queued),0) AS auto_queued FROM distribution_discovery_items").first(),
          env.DB.prepare("SELECT source_url FROM distribution_discovery_items").all()
        ]);
        const trackedUrls = new Set((trackedRows.results || []).map(row => row.source_url));
        const missingItems = [...catalogue.articles, ...catalogue.podcasts, ...catalogue.series]
          .filter(item => !trackedUrls.has(item.url))
          .map(item => ({ kind: item.kind, title: item.title, url: item.url, date: item.date }));
        discovery = { available: true, initialized: !!(state && Number(state.initialized) === 1), updated_at: Number(state?.updated_at || 0) || null, total_items: Number(totals?.total || 0), auto_queued_items: Number(totals?.auto_queued || 0), untracked_items: missingItems.length, missing_items: missingItems, error: "" };
      } catch (error) {
        discovery.error = "وضعیت کشف خودکار در دسترس نیست؛ اجرای migration شماره ۰۰۱۴ را بررسی کن.";
      }
      return json({ ok: true, catalogue: { articles: catalogue.articles.length, podcasts: catalogue.podcasts.length, series: catalogue.series.length, total: catalogue.articles.length + catalogue.podcasts.length + catalogue.series.length }, discovery, updated_at: Math.floor(Date.now() / 1000) });
    } catch (error) {
      return json({ error: String(error.message || error).slice(0, 220) }, 503);
    }
  }
  if (request.method === "GET" && path === "/admin/api/distribution/content") {
    try { return json({ ok: true, content: await loadContent() }); }
    catch (error) { return json({ error: String(error.message || error).slice(0, 220) }, 503); }
  }
  if (request.method === "GET" && path === "/admin/api/distribution/queue") {
    try {
      const result = await env.DB.prepare("SELECT id,source_kind,source_url,source_title,platform,status,content_text,scheduled_at,published_url,metrics_json,created_at,updated_at FROM distribution_queue ORDER BY CASE status WHEN 'pending' THEN 0 WHEN 'approved' THEN 1 WHEN 'scheduled' THEN 2 WHEN 'copied' THEN 3 WHEN 'failed' THEN 4 ELSE 5 END, COALESCE(scheduled_at,updated_at) ASC LIMIT 150").all();
      return json({ ok: true, items: result.results || [], updated_at: Math.floor(Date.now() / 1000) });
    } catch (error) {
      return json({ error: "جدول صف توزیع آماده نیست؛ migration شماره ۰۰۱۱ باید اجرا شود." }, 503);
    }
  }
  if (request.method !== "POST") return json({ error: "Method not allowed" }, 405);
  const origin = request.headers.get("origin");
  if (!origin || origin !== new URL(request.url).origin) return json({ error: "درخواست نامعتبر است." }, 403);
  let body;
  try { body = await request.json(); } catch (_) { return json({ error: "بدنه درخواست معتبر نیست." }, 400); }

  if (path === "/admin/api/distribution/queue") {
    const kind = String(body.kind || "");
    const platform = String(body.platform || "");
    const url = ownUrl(body.url);
    if (!KINDS[kind] || !PLATFORMS.has(platform) || !url) return json({ error: "نوع محتوا، مقصد یا لینک معتبر نیست." }, 400);
    try {
      const item = await selectedSource(kind, url);
      if (!item) return json({ error: "این محتوا در فهرست منتشرشده فعلی نویز پیدا نشد." }, 404);
      const contentText = plain(body.content_text, 6000);
      const scheduledAt = body.scheduled_at ? Number(body.scheduled_at) : null;
      if (scheduledAt !== null && (!Number.isSafeInteger(scheduledAt) || scheduledAt < 0)) return json({ error: "زمان‌بندی معتبر نیست." }, 400);
      const now = Math.floor(Date.now() / 1000);
      await env.DB.prepare("INSERT INTO distribution_queue (source_kind,source_url,source_title,platform,status,content_text,scheduled_at,created_at,updated_at) VALUES(?,?,?,?,'pending',?,?,?,?) ON CONFLICT(source_url,platform) DO UPDATE SET source_kind=excluded.source_kind,source_title=excluded.source_title,content_text=CASE WHEN excluded.content_text!='' THEN excluded.content_text ELSE distribution_queue.content_text END,scheduled_at=COALESCE(excluded.scheduled_at,distribution_queue.scheduled_at),updated_at=excluded.updated_at")
        .bind(kind, item.url, item.title, platform, contentText, scheduledAt, now, now).run();
      const saved = await env.DB.prepare("SELECT id,source_kind,source_url,source_title,platform,status,content_text,scheduled_at,published_url,metrics_json,created_at,updated_at FROM distribution_queue WHERE source_url=? AND platform=? LIMIT 1").bind(item.url, platform).first();
      return json({ ok: true, item: saved });
    } catch (error) {
      return json({ error: "ذخیره در صف انجام نشد: " + String(error.message || error).slice(0, 180) }, 503);
    }
  }

  if (path === "/admin/api/distribution/update") {
    const id = Number(body.id);
    const status = String(body.status || "");
    if (!Number.isSafeInteger(id) || id < 1 || !STATUSES.has(status)) return json({ error: "شناسه یا وضعیت معتبر نیست." }, 400);
    const scheduledAt = body.scheduled_at === null || body.scheduled_at === "" || body.scheduled_at === undefined ? null : Number(body.scheduled_at);
    if (scheduledAt !== null && (!Number.isSafeInteger(scheduledAt) || scheduledAt < 0)) return json({ error: "زمان‌بندی معتبر نیست." }, 400);
    let publishedUrl = null;
    if (body.published_url) {
      try {
        const url = new URL(String(body.published_url).trim());
        if (url.protocol !== "https:" || url.href.length > 1000) return json({ error: "لینک انتشار باید HTTPS باشد." }, 400);
        publishedUrl = url.href;
      } catch (_) { return json({ error: "لینک انتشار معتبر نیست." }, 400); }
    }
    const metrics = body.metrics === undefined ? null : metricsJson(body.metrics);
    const now = Math.floor(Date.now() / 1000);
    try {
      const current = await env.DB.prepare("SELECT status,published_url FROM distribution_queue WHERE id=?").bind(id).first();
      if (!current) return json({ error: "موردی با این شناسه پیدا نشد." }, 404);
      const transitions = { pending: ["pending", "approved", "failed"], approved: ["approved", "copied", "scheduled", "published", "failed"], copied: ["copied", "scheduled", "published", "failed"], scheduled: ["scheduled", "approved", "published", "failed"], published: ["published"], failed: ["failed", "pending"] };
      if (!(transitions[current.status] || []).includes(status)) return json({ error: "این تغییر وضعیت مجاز نیست؛ ابتدا مرحله تأیید را انجام بده." }, 409);
      if (status === "published" && !publishedUrl && !current.published_url) return json({ error: "برای ثبت انتشار، لینک واقعی پست منتشرشده لازم است." }, 400);
      const result = await env.DB.prepare("UPDATE distribution_queue SET status=?,scheduled_at=?,published_url=COALESCE(?,published_url),metrics_json=COALESCE(?,metrics_json),updated_at=? WHERE id=?")
        .bind(status, scheduledAt, publishedUrl, metrics, now, id).run();
      if (!Number(result && result.meta && result.meta.changes || 0)) return json({ error: "موردی با این شناسه پیدا نشد." }, 404);
      const item = await env.DB.prepare("SELECT id,source_kind,source_url,source_title,platform,status,content_text,scheduled_at,published_url,metrics_json,created_at,updated_at FROM distribution_queue WHERE id=?").bind(id).first();
      return json({ ok: true, item });
    } catch (error) { return json({ error: "به‌روزرسانی وضعیت انجام نشد." }, 503); }
  }

  if (path === "/admin/api/distribution/delete") {
    const id = Number(body.id);
    if (!Number.isSafeInteger(id) || id < 1) return json({ error: "شناسه معتبر نیست." }, 400);
    try {
      const result = await env.DB.prepare("DELETE FROM distribution_queue WHERE id=?").bind(id).run();
      if (!Number(result && result.meta && result.meta.changes || 0)) return json({ error: "موردی با این شناسه پیدا نشد." }, 404);
      return json({ ok: true, id });
    } catch (_) { return json({ error: "حذف مورد از صف انجام نشد." }, 503); }
  }
  return json({ error: "Not found" }, 404);
}

export function distributionDashboard() {
  const content = `
<style>
.dist-toolbar{display:grid;grid-template-columns:150px minmax(160px,1fr);gap:9px;margin:12px 0}
.dist-toolbar select,.dist-toolbar input,.dist-work textarea,.dist-work select,.dist-work input{width:100%;min-width:0;padding:11px 12px;border:1px solid var(--line);border-radius:10px;background:rgba(0,0,0,.22);color:var(--text);font:inherit}
.dist-layout{display:grid;grid-template-columns:minmax(230px,.8fr) minmax(300px,1.2fr);gap:14px}
.dist-list{display:grid;gap:8px;max-height:430px;overflow:auto}
.dist-source{display:block;width:100%;text-align:right;padding:11px;border:1px solid var(--line);border-radius:10px;background:rgba(255,255,255,.035);color:var(--text);font:inherit;cursor:pointer;line-height:1.8}
.dist-source.active{border-color:rgba(255,242,0,.5);background:rgba(255,242,0,.08)}
.dist-source strong,.dist-source small{display:block}.dist-source small{color:var(--muted);font-size:10px}
.dist-work label{display:block;margin:10px 0 5px;color:var(--muted);font-size:12px}
.dist-work textarea{min-height:180px;resize:vertical;line-height:1.9}
.dist-actions{display:flex;flex-wrap:wrap;gap:8px;margin-top:12px}
.dist-actions .btn{min-height:42px}
.dist-status{font-size:11px;color:var(--muted);margin-top:8px}
.dist-table-wrap{overflow:auto;-webkit-overflow-scrolling:touch}
.dist-table-wrap table{min-width:760px}
.dist-empty{padding:18px;text-align:center;color:var(--muted);font-size:12px}
.dist-platform{font-weight:700}
.dist-row-actions{display:flex;gap:6px;flex-wrap:wrap}
.dist-row-actions .btn{font-size:11px;padding:5px 8px;min-height:34px}
@media(max-width:760px){.dist-layout{grid-template-columns:1fr}.dist-list{max-height:260px}.dist-toolbar{grid-template-columns:1fr}.dist-work textarea{min-height:150px}.dist-actions>*{flex:1 1 100%}.dist-actions .btn{width:100%;justify-content:center}.dist-table-wrap{max-width:100%}}
</style>
<div class="notice" id="dist-notice">در حال بارگذاری فهرست محتوا و صف توزیع…</div><div class="notice" id="dist-source-status">در حال بررسی فهرست محتوای ورودی و زمان آخرین کشف…</div>
<section class="grid" id="dist-metrics">
 <article class="card"><div class="metric-top">کل موارد صف</div><div class="metric" id="dist-total">—</div></article>
 <article class="card"><div class="metric-top">در انتظار تأیید</div><div class="metric" id="dist-pending">—</div></article>
 <article class="card"><div class="metric-top">زمان‌بندی‌شده</div><div class="metric" id="dist-scheduled">—</div></article>
 <article class="card"><div class="metric-top">منتشرشده</div><div class="metric" id="dist-published">—</div></article>
</section>
<section class="section card">
 <div class="section-head"><h2>ساخت خروجی از محتوای منتشرشده</h2><span class="sub">مقاله، اپیزود یا پرونده</span></div>
 <div class="dist-toolbar"><select id="dist-kind"><option value="articles">مقالات</option><option value="podcasts">پادکست‌ها</option><option value="series">پرونده‌ها</option></select><input id="dist-search" type="search" placeholder="جست‌وجو در عنوان و توضیحات…"></div>
 <div class="dist-layout">
  <div class="dist-list" id="dist-sources"><div class="dist-empty">در انتظار فهرست محتوا…</div></div>
  <div class="dist-work">
   <div class="muted" id="dist-selected">ابتدا یک محتوای منتشرشده انتخاب کن.</div>
   <label for="dist-platform">مقصد</label>
   <select id="dist-platform"><option value="telegram">تلگرام · آماده‌سازی دستی / ارسال از پنل تلگرام</option><option value="threads">Threads · کپی دستی</option><option value="x">X · کپی دستی</option><option value="instagram">Instagram · کپشن و هشتگ · کپی دستی</option><option value="substack">Substack · ساخت پیش‌نویس دستی</option><option value="newsletter">خبرنامه · کپی دستی</option></select>
   <label for="dist-text">متن آماده یا یادداشت انتشار</label>
   <textarea id="dist-text" placeholder="پس از انتخاب محتوا، متن خروجی را بساز یا ویرایش کن."></textarea>
   <label for="dist-schedule">تاریخ و ساعت انتشار (به وقت تهران، اختیاری)</label>
   <input id="dist-schedule" type="datetime-local" aria-describedby="dist-schedule-preview">
   <div class="dist-status" id="dist-schedule-preview" aria-live="polite">هنوز تاریخ و ساعتی انتخاب نشده است؛ این زمان فقط یادآور انتشار است.</div>
   <div class="dist-actions">
    <button class="btn" id="dist-generate" type="button" disabled>تولید متن مقصد</button>
    <button class="btn" id="dist-substack" type="button" disabled>ساخت پیش‌نویس Substack</button>
    <button class="btn" id="dist-copy" type="button" disabled>کپی متن</button>
    <button class="btn primary" id="dist-save" type="button" disabled>ذخیره در صف توزیع</button>
   </div>
   <div class="dist-status" id="dist-work-status" role="status">محتوای تازه به‌صورت خودکار در صف انتظار تأیید قرار می‌گیرد؛ انتشار شبکه‌های اجتماعی همچنان دستی است و زمان‌بندی فقط یادآور است.</div>
  </div>
 </div>
</section>
<section class="section card">
 <div class="section-head"><div><h2>صف یکپارچه توزیع</h2><span class="sub">برای مشاهده برنامه زمانی همه مقصدها، تقویم انتشار را باز کن.</span></div><div class="dist-actions"><a class="btn" href="/admin/calendar/">تقویم انتشار</a><button class="btn" id="dist-refresh" type="button">به‌روزرسانی</button></div></div>
 <div class="dist-table-wrap"><table><thead><tr><th>محتوا</th><th>مقصد</th><th>وضعیت</th><th>تاریخ و ساعت انتشار</th><th>لینک انتشار</th><th>آمار</th><th>اقدامات</th></tr></thead><tbody id="dist-rows"><tr><td colspan="6">در انتظار داده…</td></tr></tbody></table></div>
</section>
<section class="section card">
 <div class="section-head"><h2>سوابق ارسال تلگرام</h2><a class="btn" href="/admin/publishing/">مدیریت ارسال تلگرام</a></div>
 <div class="dist-table-wrap"><table><thead><tr><th>مقصد</th><th>محتوا</th><th>وضعیت</th><th>زمان ارسال / آخرین تغییر</th><th>خطا</th></tr></thead><tbody id="dist-telegram"><tr><td colspan="5">در انتظار داده…</td></tr></tbody></table></div>
</section>`;
  const script = `<script>
(() => {
 const $=id=>document.getElementById(id), number=v=>new Intl.NumberFormat("fa-IR").format(Number(v||0));
 const labels={telegram:"تلگرام",threads:"Threads",x:"X",instagram:"Instagram",substack:"Substack",newsletter:"خبرنامه"};
 const statuses={pending:"در انتظار تأیید",approved:"تأییدشده",copied:"کپی‌شده",scheduled:"زمان‌بندی‌شده",published:"منتشرشده",failed:"ناموفق"};
 let content={articles:[],podcasts:[],series:[]}, selected=null, items=[], telegramUpcoming=[];
 const req=async(path,options={})=>{const response=await fetch(path,{credentials:"same-origin",cache:"no-store",...options,headers:{...(options.headers||{}),...(options.body?{"content-type":"application/json"}:{})}});const data=await response.json();if(!response.ok)throw Error(data.error||"درخواست ناموفق بود");return data};
 function renderSources(){
  const kind=$("dist-kind").value,q=$("dist-search").value.trim().toLocaleLowerCase("fa"),list=$("dist-sources");
  const found=(content[kind]||[]).filter(x=>(x.title+" "+x.description).toLocaleLowerCase("fa").includes(q));
  list.replaceChildren();
  if(!found.length){const empty=document.createElement("div");empty.className="dist-empty";empty.textContent="محتوایی با این جست‌وجو پیدا نشد.";list.appendChild(empty);return}
  for(const item of found){const button=document.createElement("button");button.type="button";button.className="dist-source"+(selected&&selected.url===item.url?" active":"");const title=document.createElement("strong");title.textContent=item.title;const meta=document.createElement("small");meta.textContent=item.kind==="article"?"مقاله":item.kind==="podcast"?"اپیزود پادکست":"پرونده";button.append(title,meta);button.addEventListener("click",()=>{selected=item;$("dist-selected").textContent=item.title;$("dist-generate").disabled=false;$("dist-substack").disabled=false;$("dist-save").disabled=false;renderSources()});list.appendChild(button)}
 }
 function toEpoch(value){if(!value)return null;const parts=String(value).split(/[-T:]/).map(Number);if(parts.length!==5||parts.some(x=>!Number.isFinite(x)))return null;const target=Date.UTC(parts[0],parts[1]-1,parts[2],parts[3],parts[4]);let guess=target;const formatter=new Intl.DateTimeFormat("en-US-u-ca-gregory",{timeZone:"Asia/Tehran",year:"numeric",month:"2-digit",day:"2-digit",hour:"2-digit",minute:"2-digit",hourCycle:"h23"});for(let i=0;i<4;i++){const p=Object.fromEntries(formatter.formatToParts(new Date(guess)).filter(x=>x.type!=="literal").map(x=>[x.type,x.value]));guess+=target-Date.UTC(Number(p.year),Number(p.month)-1,Number(p.day),Number(p.hour),Number(p.minute))}return Math.floor(guess/1000)}
 function setLocalDate(epoch){if(!epoch)return "";const formatter=new Intl.DateTimeFormat("en-US-u-ca-gregory",{timeZone:"Asia/Tehran",year:"numeric",month:"2-digit",day:"2-digit",hour:"2-digit",minute:"2-digit",hourCycle:"h23"});const p=Object.fromEntries(formatter.formatToParts(new Date(Number(epoch)*1000)).filter(x=>x.type!=="literal").map(x=>[x.type,x.value]));return p.year+"-"+p.month+"-"+p.day+"T"+p.hour+":"+p.minute}
 function updateSchedulePreview(){
  const value=$("dist-schedule").value,preview=$("dist-schedule-preview");
  if(!value){preview.textContent="هنوز تاریخ و ساعتی انتخاب نشده است؛ این زمان فقط یادآور انتشار است.";return}
  const epoch=toEpoch(value);
  preview.textContent=epoch?("زمان انتخاب‌شده: "+new Date(epoch*1000).toLocaleString("fa-IR-u-ca-persian",{timeZone:"Asia/Tehran",dateStyle:"full",timeStyle:"short"})):"تاریخ یا ساعت واردشده معتبر نیست.";
 }
 async function generate(){
  if(!selected)return;
  const platform=$("dist-platform").value,button=$("dist-generate");button.disabled=true;$("dist-work-status").textContent="در حال تولید متن…";
  try{
   if(platform==="threads"||platform==="x"||platform==="instagram"){
    const data=await req("/admin/api/social/draft",{method:"POST",body:JSON.stringify({kind:selected.kind,url:selected.url,format:"single",platform})});
    $("dist-text").value=data.draft.text||"";
   }else if(platform==="telegram"){
    $("dist-text").value=[selected.title,selected.description,"ادامه در نویز: "+selected.url].filter(Boolean).join("\\n\\n");
   }else if(platform==="newsletter"){
    $("dist-text").value="موضوع: "+selected.title+"\\n\\n"+(selected.description||"")+"\\n\\nادامه مطلب: "+selected.url;
   }else{
    $("dist-text").value="برای این محتوا پیش‌نویس Substack ساخته می‌شود؛ انتشار نهایی پس از بازبینی دستی انجام می‌شود.\\n"+selected.url;
   }
   $("dist-copy").disabled=!$("dist-text").value.trim();$("dist-work-status").textContent="متن آماده شد؛ می‌توانی ویرایش و سپس در صف ذخیره کنی.";
  }catch(error){$("dist-work-status").textContent="تولید متن ناموفق بود: "+error.message}
  finally{button.disabled=false}
 }
 async function createSubstack(){
  if(!selected)return;
  const button=$("dist-substack");button.disabled=true;$("dist-work-status").textContent="در حال ساخت پیش‌نویس Substack…";
  try{
   const data=await req("/admin/api/substack/create-from-source",{method:"POST",body:JSON.stringify({kind:selected.kind,url:selected.url})});
   $("dist-platform").value="substack";$("dist-text").value="پیش‌نویس Substack "+(data.existing?"از قبل وجود داشت و باز شد.":"ساخته شد.")+"\\n"+data.draft.title+"\\n"+selected.url;
   $("dist-copy").disabled=false;$("dist-work-status").textContent="پیش‌نویس ساخته شد؛ برای ویرایش و کپی به صفحه Substack برو.";
   await req("/admin/api/distribution/queue",{method:"POST",body:JSON.stringify({kind:selected.kind,url:selected.url,platform:"substack",content_text:$("dist-text").value,scheduled_at:toEpoch($("dist-schedule").value)})});
   await loadQueue();
  }catch(error){$("dist-work-status").textContent="ساخت پیش‌نویس انجام نشد: "+error.message}
  finally{button.disabled=false}
 }
 async function save(){
  if(!selected)return;
  const platform=$("dist-platform").value;
  try{await req("/admin/api/distribution/queue",{method:"POST",body:JSON.stringify({kind:selected.kind,url:selected.url,platform,content_text:$("dist-text").value,scheduled_at:toEpoch($("dist-schedule").value)})});$("dist-work-status").textContent="در صف توزیع ذخیره شد؛ برای انتشار، مرحله تأیید را انجام بده.";await loadQueue()}
  catch(error){$("dist-work-status").textContent="ذخیره در صف ناموفق بود: "+error.message}
 }
 async function updateItem(item,status){
  let published_url=null;
  if(status==="published"){published_url=prompt("لینک انتشار HTTPS را وارد کن:");if(!published_url)return}
  let scheduled_at=item.scheduled_at||null;
  if(status==="scheduled"){const value=prompt("زمان انتشار محلی را به شکل YYYY-MM-DDTHH:mm وارد کن:",setLocalDate(scheduled_at));if(value===null)return;scheduled_at=toEpoch(value);if(!scheduled_at){$("dist-work-status").textContent="زمان واردشده معتبر نیست.";return}}
  try{await req("/admin/api/distribution/update",{method:"POST",body:JSON.stringify({id:item.id,status,published_url,scheduled_at})});await loadQueue()}
  catch(error){$("dist-work-status").textContent="به‌روزرسانی صف ناموفق بود: "+error.message}
 }
 async function deleteItem(item){if(!confirm("این مورد از صف توزیع حذف شود؟"))return;try{await req("/admin/api/distribution/delete",{method:"POST",body:JSON.stringify({id:item.id})});await loadQueue()}catch(error){$("dist-work-status").textContent=error.message}}
 async function recordMetrics(item){
  const current=(()=>{try{return JSON.parse(item.metrics_json||"{}")}catch(_){return {}}})();
  const ask=(label,key)=>prompt(label,String(current[key]??""));
  const views=ask("تعداد بازدید:", "views");if(views===null)return;
  const clicks=ask("تعداد کلیک:", "clicks");if(clicks===null)return;
  const reactions=ask("تعداد واکنش:", "reactions");if(reactions===null)return;
  const comments=ask("تعداد دیدگاه:", "comments");if(comments===null)return;
  try{await req("/admin/api/distribution/update",{method:"POST",body:JSON.stringify({id:item.id,status:item.status,scheduled_at:item.scheduled_at,published_url:item.published_url,metrics:{views,clicks,reactions,comments}})});await loadQueue()}
  catch(error){$("dist-work-status").textContent="ثبت آمار ناموفق بود: "+error.message}
 }
 function renderQueue(){
  const body=$("dist-rows");body.replaceChildren();
  const counts={pending:0,scheduled:0,published:0};for(const item of items){if(item.status==="pending")counts.pending++;if(["pending","approved","copied","scheduled"].includes(item.status)&&Number(item.scheduled_at)>0)counts.scheduled++;if(item.status==="published")counts.published++}
  $("dist-total").textContent=number(items.length);$("dist-pending").textContent=number(counts.pending);$("dist-scheduled").textContent=number(counts.scheduled);$("dist-published").textContent=number(counts.published);
  if(!items.length&&!telegramUpcoming.length){const row=document.createElement("tr"),cell=document.createElement("td");cell.colSpan=7;cell.textContent="صف توزیع و پیش‌بینی خودکار تلگرام هنوز موردی برای نمایش ندارند.";row.appendChild(cell);body.appendChild(row);return}
  for(const item of items){
   const row=document.createElement("tr");
   const values=[item.source_title,labels[item.platform]||item.platform,statuses[item.status]||item.status,item.scheduled_at?new Date(item.scheduled_at*1000).toLocaleString("fa-IR-u-ca-persian",{timeZone:"Asia/Tehran",dateStyle:"medium",timeStyle:"short"}):"—",item.published_url||"—"];
   values.forEach((value,index)=>{const cell=document.createElement("td");if(index===0&&item.source_url){const a=document.createElement("a");a.href=item.source_url;a.target="_blank";a.rel="noopener noreferrer";a.textContent=String(value);cell.appendChild(a)}else if(index===4&&item.published_url){const a=document.createElement("a");a.href=item.published_url;a.target="_blank";a.rel="noopener noreferrer";a.textContent="مشاهده";cell.appendChild(a)}else cell.textContent=String(value);row.appendChild(cell)});
   const metricsCell=document.createElement("td");let metrics={};try{metrics=JSON.parse(item.metrics_json||"{}")}catch(_){}
   const metricLabels=[["views","بازدید"],["clicks","کلیک"],["reactions","واکنش"],["comments","دیدگاه"]];
   metricsCell.textContent=metricLabels.filter(([key])=>metrics[key]!==undefined).map(([key,label])=>label+": "+number(metrics[key])).join(" · ")||"—";row.appendChild(metricsCell);
   const actions=document.createElement("td"),group=document.createElement("div");group.className="dist-row-actions";
   const add=(label,status)=>{const b=document.createElement("button");b.type="button";b.className="btn";b.textContent=label;b.addEventListener("click",()=>updateItem(item,status));group.appendChild(b)};
   if(item.status==="pending")add("تأیید","approved");
   if(item.status==="approved")add("کپی شد","copied");
   if(["approved","copied","scheduled"].includes(item.status))add("منتشر شد","published");
   if(item.status==="published"){const metrics=document.createElement("button");metrics.type="button";metrics.className="btn";metrics.textContent="ثبت آمار";metrics.addEventListener("click",()=>recordMetrics(item));group.appendChild(metrics)}
   if(["approved","copied","scheduled"].includes(item.status))add("زمان‌بندی","scheduled");
   if(item.status==="failed")add("بازگردانی به انتظار","pending");
   const remove=document.createElement("button");remove.type="button";remove.className="btn";remove.textContent="حذف";remove.addEventListener("click",()=>deleteItem(item));group.appendChild(remove);
   actions.appendChild(group);row.appendChild(actions);body.appendChild(row);
  }
  for(const item of telegramUpcoming){
   const row=document.createElement("tr");
   const titleCell=document.createElement("td");
   if(item.url){const a=document.createElement("a");a.href=item.url;a.target="_blank";a.rel="noopener noreferrer";a.textContent=item.title||item.url;titleCell.appendChild(a)}else titleCell.textContent=item.title||"مقاله تازه";
   row.appendChild(titleCell);
   const destination=document.createElement("td");destination.textContent="تلگرام · "+(item.destination_type==="channel"?"کانال":"گروه")+" · خودکار";row.appendChild(destination);
   const status=document.createElement("td");status.textContent=Number(item.scheduled_at)>0?"پیش‌بینی‌شده · غیرقطعی":"در حال بررسی";row.appendChild(status);
   const date=document.createElement("td");date.textContent=Number(item.scheduled_at)>0?new Date(Number(item.scheduled_at)*1000).toLocaleString("fa-IR-u-ca-persian",{timeZone:"Asia/Tehran",dateStyle:"medium",timeStyle:"short"}):"زمان هنوز قابل پیش‌بینی نیست";row.appendChild(date);
   for(const value of ["—","—"]){const td=document.createElement("td");td.textContent=value;row.appendChild(td)}
   const actions=document.createElement("td"),link=document.createElement("a");link.className="btn";link.href="/admin/calendar/";link.textContent="مشاهده در تقویم";actions.appendChild(link);row.appendChild(actions);
   body.appendChild(row);
  }
 }
 async function loadStatus(){
  const box=$("dist-source-status");
  try{
   const data=await req("/admin/api/distribution/status"),c=data.catalogue||{},s=data.discovery||{};
   const counts=number(c.articles)+" مقاله · "+number(c.podcasts)+" اپیزود · "+number(c.series)+" پرونده";
   if(!s.available)box.textContent="فهرست محتوا دریافت شد ("+counts+")؛ وضعیت کشف خودکار در دسترس نیست. "+(s.error||"");
   else if(!s.initialized)box.textContent="فهرست ورودی سالم است ("+counts+")؛ اولین بررسی خودکار هنوز انجام نشده است.";
   else box.textContent="منبع: social-content.json · "+counts+" · آخرین بررسی: "+(s.updated_at?new Date(s.updated_at*1000).toLocaleString("fa-IR"):"نامشخص")+" · "+number(s.auto_queued_items)+" مورد تازه به‌طور خودکار وارد صف شده‌اند.";
  }catch(error){box.textContent="بررسی فهرست محتوای ورودی ناموفق بود: "+error.message}
 }
 async function loadQueue(){try{const data=await req("/admin/api/distribution/queue");items=data.items||[];renderQueue();$("dist-notice").textContent="صف توزیع به‌روزرسانی شد · "+number(items.length)+" مورد · "+new Date().toLocaleTimeString("fa-IR")}catch(error){$("dist-notice").textContent="خطا در دریافت صف توزیع: "+error.message}}
 async function loadTelegram(){
  telegramUpcoming=[];
  try{const data=await req("/admin/api/telegram/queue"),body=$("dist-telegram");telegramUpcoming=data.upcoming||[];renderQueue();body.replaceChildren();const rows=(data.items||[]).slice(0,100);
   if(!rows.length){const tr=document.createElement("tr"),td=document.createElement("td");td.colSpan=5;td.textContent="هنوز سابقه‌ای برای تلگرام ثبت نشده است.";tr.appendChild(td);body.appendChild(tr);return}
   for(const item of rows){const tr=document.createElement("tr");[item.destination_type==="channel"?"کانال":"گروه",item.entry_title||item.entry_url,item.status,(item.sent_at||item.updated_at)?new Date((item.sent_at||item.updated_at)*1000).toLocaleString("fa-IR",{timeZone:"Asia/Tehran",dateStyle:"medium",timeStyle:"short"}):"—",item.last_error||"—"].forEach(value=>{const td=document.createElement("td");td.textContent=String(value);tr.appendChild(td)});body.appendChild(tr)}
  }catch(error){telegramUpcoming=[];renderQueue();$("dist-telegram").textContent="دریافت سوابق تلگرام ممکن نشد: "+error.message}
 }
 async function loadContent(){try{const data=await req("/admin/api/distribution/content");content=data.content||content;renderSources();$("dist-source-status").textContent="فهرست محتوای منتشرشده بارگذاری شد · "+number(content.articles.length)+" مقاله · "+number(content.podcasts.length)+" اپیزود · "+number(content.series.length)+" پرونده"}catch(error){$("dist-source-status").textContent="خطا در دریافت محتوای منتشرشده: "+error.message}}
 $("dist-kind").addEventListener("change",()=>{selected=null;$("dist-selected").textContent="ابتدا یک محتوا انتخاب کن.";$("dist-generate").disabled=true;$("dist-substack").disabled=true;$("dist-save").disabled=true;renderSources()});
 $("dist-search").addEventListener("input",renderSources);$("dist-platform").addEventListener("change",()=>{$("dist-generate").disabled=!selected;$("dist-substack").disabled=!selected||$("dist-platform").value!=="substack"});$("dist-schedule").addEventListener("input",updateSchedulePreview);$("dist-schedule").addEventListener("change",updateSchedulePreview);
 $("dist-generate").addEventListener("click",generate);$("dist-substack").addEventListener("click",createSubstack);$("dist-save").addEventListener("click",save);$("dist-copy").addEventListener("click",async()=>{try{await navigator.clipboard.writeText($("dist-text").value);$("dist-work-status").textContent="متن کپی شد؛ انتشار همچنان دستی است."}catch(_){$("dist-work-status").textContent="کپی خودکار در دسترس نیست؛ متن را انتخاب و کپی کن."}});
 $("dist-refresh").addEventListener("click",()=>{loadQueue();loadTelegram();loadContent();loadStatus()});
 $("dist-platform").addEventListener("change",()=>{$("dist-substack").hidden=$("dist-platform").value!=="substack";$("dist-generate").textContent=$("dist-platform").value==="substack"?"ساخت متن توضیحی":"تولید متن مقصد"});
 $("dist-substack").hidden=true;
 loadContent();loadQueue();loadTelegram();loadStatus();
})();
</script>`;
  return { content, script };
}
