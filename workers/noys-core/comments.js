const COOKIE_NAME = "__Host-noys_admin";
const ORIGIN = "https://noysdc.ir";
const encoder = new TextEncoder();
const fa = new Intl.NumberFormat("fa-IR");

function json(data, status = 200, headers = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", ...headers },
  });
}
function html(body, status = 200) {
  return new Response(body, {
    status,
    headers: {
      "content-type": "text/html; charset=utf-8",
      "cache-control": "private, no-store",
      "x-content-type-options": "nosniff",
      "referrer-policy": "same-origin",
      "content-security-policy": "default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; connect-src 'self'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'",
    },
  });
}
function clean(value, max) {
  return typeof value === "string" ? value.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, "").trim().slice(0, max) : "";
}
async function hash(value) {
  const digest = await crypto.subtle.digest("SHA-256", encoder.encode(value));
  return Array.from(new Uint8Array(digest), b => b.toString(16).padStart(2, "0")).join("");
}
function cookie(request, name) {
  for (const part of (request.headers.get("cookie") || "").split(";")) {
    const i = part.indexOf("=");
    if (i > -1 && part.slice(0, i).trim() === name) return part.slice(i + 1).trim();
  }
  return "";
}
async function isAdmin(request, env) {
  const token = cookie(request, COOKIE_NAME);
  if (!token || token.length > 128) return false;
  const tokenHash = await hash(token);
  const now = Math.floor(Date.now() / 1000);
  const row = await env.DB.prepare("SELECT token_hash FROM admin_sessions WHERE token_hash=? AND expires_at>?")
    .bind(tokenHash, now).first();
  return !!row;
}
async function rateAllowed(request, env) {
  const ip = request.headers.get("cf-connecting-ip") || "unknown";
  const ipHash = await hash((env.RATE_LIMIT_SECRET || "") + ":comments:" + ip);
  const now = Math.floor(Date.now() / 1000);
  const row = await env.DB.prepare(
    "INSERT INTO comments_rate_limits(ip_hash,window_start,request_count) VALUES(?,?,1) " +
    "ON CONFLICT(ip_hash) DO UPDATE SET " +
    "request_count=CASE WHEN excluded.window_start-comments_rate_limits.window_start>=3600 THEN 1 ELSE comments_rate_limits.request_count+1 END, " +
    "window_start=CASE WHEN excluded.window_start-comments_rate_limits.window_start>=3600 THEN excluded.window_start ELSE comments_rate_limits.window_start END " +
    "RETURNING request_count"
  ).bind(ipHash, now).first();
  return { allowed: Number(row?.request_count || 0) <= 5, ipHash };
}
function validPagePath(value) {
  return typeof value === "string" && value.length <= 300 && value.startsWith("/") &&
    !value.startsWith("//") && !/[?#\u0000-\u001f]/.test(value) && value !== "/admin/" &&
    !value.startsWith("/api/");
}
function base64url(bytes) {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\\+/g, "-").replace(/\\//g, "_").replace(/=+$/g, "");
}
async function signAction(payload, secret) {
  const key = await crypto.subtle.importKey("raw", encoder.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return base64url(new Uint8Array(await crypto.subtle.sign("HMAC", key, encoder.encode(payload))));
}
function safeEqual(a, b) {
  const aa = encoder.encode(a), bb = encoder.encode(b);
  let diff = aa.length ^ bb.length;
  for (let i = 0; i < Math.max(aa.length, bb.length); i++) diff |= (aa[i] || 0) ^ (bb[i] || 0);
  return diff === 0;
}
async function actionUrl(id, action, env) {
  const expires = Math.floor(Date.now() / 1000) + 7 * 86400;
  const payload = id + "." + action + "." + expires;
  const signature = await signAction(payload, env.COMMENTS_ACTION_SECRET);
  return ORIGIN + "/api/v1/comments/action?payload=" + encodeURIComponent(payload) + "&sig=" + encodeURIComponent(signature);
}
async function notifyTelegram(env, comment) {
  if (!env.TELEGRAM_BOT_TOKEN || !env.TELEGRAM_CHAT_ID) return;
  const text = [
    "📝 دیدگاه جدید در NOYS",
    "مقاله: " + comment.page_path,
    "نام: " + comment.author_name,
    "",
    comment.body,
    "",
    "برای بررسی و مدیریت:",
    "https://noysdc.ir/admin/comments/",
  ].join("\\n");
  const payload = { chat_id: env.TELEGRAM_CHAT_ID, text, disable_web_page_preview: true };
  if (env.COMMENTS_ACTION_SECRET) {
    const [approveUrl, rejectUrl] = await Promise.all([
      actionUrl(comment.id, "approve", env),
      actionUrl(comment.id, "reject", env),
    ]);
    payload.reply_markup = { inline_keyboard: [[
      { text: "تأیید دیدگاه", url: approveUrl },
      { text: "رد دیدگاه", url: rejectUrl },
    ]] };
  }
  try {
    await fetch("https://api.telegram.org/bot" + env.TELEGRAM_BOT_TOKEN + "/sendMessage", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(payload),
    });
  } catch (_) {
    // A Telegram outage must never undo a successfully stored comment.
  }
}
async function commentAction(request, env) {
  const url = new URL(request.url);
  const payload = url.searchParams.get("payload") || "";
  const signature = url.searchParams.get("sig") || "";
  if (!env.COMMENTS_ACTION_SECRET || !/^\\d+\\.(approve|reject)\\.\\d+$/.test(payload) || !signature) {
    return html("<!doctype html><html lang='fa' dir='rtl'><meta charset='utf-8'><title>پیوند نامعتبر</title><p>پیوند مدیریت دیدگاه معتبر نیست.</p></html>", 400);
  }
  const expected = await signAction(payload, env.COMMENTS_ACTION_SECRET);
  const [idText, action, expiresText] = payload.split(".");
  if (!safeEqual(signature, expected) || Number(expiresText) < Math.floor(Date.now() / 1000)) {
    return html("<!doctype html><html lang='fa' dir='rtl'><meta charset='utf-8'><title>پیوند منقضی</title><p>این پیوند معتبر نیست یا مهلتش تمام شده است.</p></html>", 403);
  }
  if (request.method === "GET") {
    const label = action === "approve" ? "تأیید دیدگاه" : "رد دیدگاه";
    const color = action === "approve" ? "#3d9b69" : "#b44c4c";
    return html(`<!doctype html><html lang="fa" dir="rtl"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${label} | NOYS</title><style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:#090b12;color:#f5f6fa;font:15px/2 Tahoma,Arial}.box{width:min(90vw,420px);padding:28px;border:1px solid #343946;border-radius:16px;background:#171a23;text-align:center}button{margin-top:16px;padding:12px 24px;border:0;border-radius:9px;background:${color};color:white;font:inherit;cursor:pointer}</style><main class="box"><h2>${label}</h2><p>برای نهایی شدن این عملیات، دکمه زیر را بزنید.</p><form method="post" action="/api/v1/comments/action?payload=${encodeURIComponent(payload)}&sig=${encodeURIComponent(signature)}"><button type="submit">تأیید نهایی</button></form></main></html>`);
  }
  if (request.method !== "POST") return json({ error: "Method not allowed" }, 405, { allow: "GET, POST" });
  const status = action === "approve" ? "approved" : "rejected";
  const result = await env.DB.prepare(
    "UPDATE comments SET status=?,moderated_at=?,moderated_by='telegram-link' WHERE id=? AND status='pending'"
  ).bind(status, Math.floor(Date.now() / 1000), Number(idText)).run();
  const message = result.meta?.changes
    ? (action === "approve" ? "دیدگاه با موفقیت تأیید شد و در سایت نمایش داده می‌شود." : "دیدگاه رد شد و در سایت نمایش داده نمی‌شود.")
    : "این دیدگاه قبلاً بررسی شده یا دیگر در صف انتظار نیست.";
  return html(`<!doctype html><html lang="fa" dir="rtl"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>نتیجه مدیریت دیدگاه | NOYS</title><style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:#090b12;color:#f5f6fa;font:15px/2 Tahoma,Arial}.box{width:min(90vw,420px);padding:28px;border:1px solid #343946;border-radius:16px;background:#171a23;text-align:center}a{color:#fff200}</style><main class="box"><h2>مدیریت دیدگاه</h2><p>${message}</p><a href="/admin/comments/">بازگشت به مدیریت دیدگاه‌ها</a></main></html>`, result.meta?.changes ? 200 : 409);
}
async function submitComment(request, env) {
  const origin = request.headers.get("origin") || "";
  if (origin !== ORIGIN) return json({ error: "درخواست از مبدأ مجاز ارسال نشده است." }, 403);
  if (request.method !== "POST") return json({ error: "Method not allowed" }, 405, { allow: "POST, OPTIONS" });
  if (!env.DB || !env.RATE_LIMIT_SECRET) return json({ error: "سامانه دیدگاه هنوز پیکربندی نشده است." }, 503);
  const length = Number(request.headers.get("content-length") || 0);
  if (length > 6000) return json({ error: "متن ارسالی بیش از حد مجاز است." }, 413);
  let body;
  try { body = await request.json(); } catch { return json({ error: "درخواست نامعتبر است." }, 400); }
  if (!body || typeof body !== "object" || Array.isArray(body)) return json({ error: "درخواست نامعتبر است." }, 400);
  // Honeypot: silently accept bot submissions without storing or notifying.
  if (clean(body.website, 200)) return json({ ok: true, message: "دیدگاه پس از بررسی نمایش داده می‌شود." }, 202);
  const pagePath = clean(body.page_path, 300);
  const author = clean(body.author_name, 60);
  const message = clean(body.body, 2000);
  if (!validPagePath(pagePath) || author.length < 2 || message.length < 3) {
    return json({ error: "نام یا متن دیدگاه معتبر نیست." }, 400);
  }
  const { allowed, ipHash } = await rateAllowed(request, env);
  if (!allowed) return json({ error: "تعداد ارسال‌ها زیاد است. یک ساعت دیگر دوباره تلاش کنید." }, 429, { "retry-after": "3600" });
  const normalized = message.toLocaleLowerCase("fa").replace(/\s+/g, " ");
  const contentHash = await hash(normalized);
  const now = Math.floor(Date.now() / 1000);
  const duplicate = await env.DB.prepare(
    "SELECT id FROM comments WHERE ip_hash=? AND content_hash=? AND created_at>? LIMIT 1"
  ).bind(ipHash, contentHash, now - 86400).first();
  if (duplicate) return json({ error: "این دیدگاه قبلاً ارسال شده است." }, 409);
  const result = await env.DB.prepare(
    "INSERT INTO comments(page_path,author_name,body,status,content_hash,ip_hash,created_at) VALUES(?,?,?,'pending',?,?,?)"
  ).bind(pagePath, author, message, contentHash, ipHash, now).run();
  const comment = { id: result.meta?.last_row_id, page_path: pagePath, author_name: author, body: message };
  await notifyTelegram(env, comment);
  return json({ ok: true, message: "دیدگاه شما ثبت شد و پس از بررسی نمایش داده می‌شود." }, 202);
}
async function listApproved(request, env) {
  const url = new URL(request.url);
  const pagePath = clean(url.searchParams.get("page"), 300);
  if (!validPagePath(pagePath)) return json({ error: "مسیر مقاله معتبر نیست." }, 400);
  const rows = await env.DB.prepare(
    "SELECT id, author_name, body, created_at FROM comments WHERE page_path=? AND status='approved' ORDER BY created_at ASC LIMIT 100"
  ).bind(pagePath).all();
  return json({ comments: rows.results || [] }, 200, { "access-control-allow-origin": ORIGIN, "vary": "Origin" });
}
function adminPage() {
  return html(`<!doctype html><html lang="fa" dir="rtl"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow"><title>مدیریت دیدگاه‌ها | NOYS</title>
<style>
:root{color-scheme:dark;--bg:#090b12;--panel:#171a23;--line:#343946;--muted:#a8adbb;--text:#f5f6fa;--yellow:#fff200}*{box-sizing:border-box}body{margin:0;padding:24px;background:var(--bg);color:var(--text);font:14px/1.9 Tahoma,Arial}.wrap{max-width:1000px;margin:auto}header{display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;margin-bottom:22px}h1{font-size:22px;margin:0}.muted{color:var(--muted);font-size:12px}.tabs{display:flex;gap:8px;flex-wrap:wrap;margin-bottom:16px}button{font:inherit;cursor:pointer;border:1px solid var(--line);border-radius:9px;padding:8px 13px;background:#202431;color:var(--text)}button.active{border-color:var(--yellow);color:var(--yellow)}.item{background:var(--panel);border:1px solid var(--line);border-radius:14px;padding:16px;margin:12px 0}.meta{display:flex;gap:12px;flex-wrap:wrap;color:var(--muted);font-size:11px}.body{white-space:pre-wrap;overflow-wrap:anywhere;margin:12px 0}.actions{display:flex;gap:8px}.approve{border-color:#377e57;color:#8ee0ae}.reject{border-color:#8b4141;color:#ff9a9a}.notice{padding:12px;border:1px solid var(--line);border-radius:10px;margin-bottom:14px;color:var(--muted)}a{color:var(--yellow)}@media(max-width:600px){body{padding:15px}}
</style><main class="wrap"><header><div><h1>مدیریت دیدگاه‌های NOYS</h1><div class="muted">دیدگاه‌ها پیش از تأیید در سایت نمایش داده نمی‌شوند.</div></div><a href="/admin/">بازگشت به پنل</a></header><div class="notice" id="notice">در حال دریافت دیدگاه‌ها…</div><nav class="tabs"><button data-status="pending" class="active">در انتظار بررسی</button><button data-status="approved">تأییدشده‌ها</button><button data-status="rejected">ردشده‌ها</button></nav><section id="items"></section></main>
<script>
(()=>{let status='pending';const items=document.getElementById('items'),notice=document.getElementById('notice');const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));const fmt=n=>new Date(Number(n)*1000).toLocaleString('fa-IR');async function load(){notice.textContent='در حال دریافت…';try{const r=await fetch('/admin/api/comments?status='+status,{credentials:'same-origin',cache:'no-store'});const d=await r.json();if(!r.ok)throw Error(d.error||'خطا در دریافت');items.innerHTML=(d.comments||[]).map(c=>'<article class="item"><div class="meta"><b>'+esc(c.author_name)+'</b><span>'+fmt(c.created_at)+'</span><a href="'+esc(c.page_path)+'" target="_blank" rel="noopener">مشاهده مقاله</a><span>شناسه: '+esc(c.id)+'</span></div><div class="body">'+esc(c.body)+'</div>'+(status==='pending'?'<div class="actions"><button class="approve" data-id="'+esc(c.id)+'" data-action="approve">تأیید</button><button class="reject" data-id="'+esc(c.id)+'" data-action="reject">رد دیدگاه</button></div>': '')+'</article>').join('')||'<p class="muted">موردی در این بخش وجود ندارد.</p>';notice.textContent='تعداد: '+(d.comments||[]).length}catch(e){notice.textContent=e.message}}document.querySelectorAll('[data-status]').forEach(b=>b.addEventListener('click',()=>{document.querySelectorAll('[data-status]').forEach(x=>x.classList.toggle('active',x===b));status=b.dataset.status;load()}));items.addEventListener('click',async e=>{const b=e.target.closest('[data-action]');if(!b)return;b.disabled=true;try{const r=await fetch('/admin/api/comments/'+b.dataset.id,{method:'POST',credentials:'same-origin',headers:{'content-type':'application/json'},body:JSON.stringify({action:b.dataset.action})});const d=await r.json();if(!r.ok)throw Error(d.error||'عملیات انجام نشد');await load()}catch(x){notice.textContent=x.message;b.disabled=false}});load()})();
</script></html>`);
}
async function adminCommentsApi(request, env) {
  if (request.method === "POST" && request.headers.get("origin") !== ORIGIN) return json({ error: "درخواست نامعتبر است." }, 403);
  if (!await isAdmin(request, env)) return json({ error: "Unauthorized" }, 401);
  if (request.method === "GET" && new URL(request.url).pathname === "/admin/api/comments") {
    const status = new URL(request.url).searchParams.get("status") || "pending";
    if (!["pending", "approved", "rejected"].includes(status)) return json({ error: "وضعیت نامعتبر است." }, 400);
    const rows = await env.DB.prepare(
      "SELECT id,page_path,author_name,body,status,created_at FROM comments WHERE status=? ORDER BY created_at DESC LIMIT 100"
    ).bind(status).all();
    return json({ comments: rows.results || [] });
  }
  const match = new URL(request.url).pathname.match(/^\/admin\/api\/comments\/(\d+)$/);
  if (request.method === "POST" && match) {
    const id = Number(match[1]);
    let body;
    try { body = await request.json(); } catch { return json({ error: "درخواست نامعتبر است." }, 400); }
    const action = body?.action;
    if (!["approve", "reject"].includes(action)) return json({ error: "عملیات نامعتبر است." }, 400);
    const status = action === "approve" ? "approved" : "rejected";
    const now = Math.floor(Date.now() / 1000);
    const result = await env.DB.prepare(
      "UPDATE comments SET status=?,moderated_at=?,moderated_by='admin' WHERE id=? AND status='pending'"
    ).bind(status, now, id).run();
    if (!result.meta?.changes) return json({ error: "این دیدگاه وجود ندارد یا قبلاً بررسی شده است." }, 409);
    return json({ ok: true, status });
  }
  return json({ error: "Not found" }, 404);
}
export async function handleCommentsRequest(request, env) {
  const path = new URL(request.url).pathname;
  if (path === "/api/v1/comments/action") return env.DB ? commentAction(request, env) : json({ error: "Database unavailable" }, 503);
  if (path === "/api/v1/comments") {
    if (!env.DB) return json({ error: "Database unavailable" }, 503);
    const origin = request.headers.get("origin") || "";
    if (request.method === "OPTIONS") {
      if (origin !== ORIGIN) return new Response(null, { status: 403 });
      return new Response(null, { status: 204, headers: {
        "access-control-allow-origin": ORIGIN, "access-control-allow-methods": "GET, POST, OPTIONS",
        "access-control-allow-headers": "content-type", "access-control-max-age": "86400", "vary": "Origin",
      }});
    }
    if (request.method === "GET") return listApproved(request, env);
    const response = await submitComment(request, env);
    const headers = new Headers(response.headers);
    if (origin === ORIGIN) { headers.set("access-control-allow-origin", ORIGIN); headers.set("vary", "Origin"); }
    return new Response(response.body, { status: response.status, statusText: response.statusText, headers });
  }
  if (path === "/admin/comments" || path === "/admin/comments/") {
    if (!await isAdmin(request, env)) return new Response(null, { status: 302, headers: { location: "/admin/login/", "cache-control": "no-store" } });
    return adminPage();
  }
  if (path === "/admin/api/comments" || /^\/admin\/api\/comments\/\d+$/.test(path)) {
    if (!env.DB) return json({ error: "Database unavailable" }, 503);
    return adminCommentsApi(request, env);
  }
  return null;
}
