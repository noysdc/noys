const SESSION_TTL = 12 * 60 * 60;
const LOGIN_WINDOW = 15 * 60;
const IP_LIMIT = 5;
const GLOBAL_LIMIT = 30;
const COOKIE_NAME = "__Host-noys_admin";

const encoder = new TextEncoder();

function json(data, status = 200, headers = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", ...headers },
  });
}
function html(body, status = 200) {
  return new Response(body, { status, headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store", "x-content-type-options": "nosniff", "referrer-policy": "same-origin", "content-security-policy": "default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; connect-src 'self'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'" } });
}
function redirect(path, status = 303) {
  return new Response(null, { status, headers: { location: path, "cache-control": "no-store" } });
}
function b64url(bytes) {
  let s = "";
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}
async function sha256(value) {
  const digest = await crypto.subtle.digest("SHA-256", encoder.encode(value));
  return b64url(new Uint8Array(digest));
}
async function hmac(value, secret) {
  const key = await crypto.subtle.importKey("raw", encoder.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return b64url(new Uint8Array(await crypto.subtle.sign("HMAC", key, encoder.encode(value))));
}
function safeEqual(a, b) {
  const aa = encoder.encode(a), bb = encoder.encode(b);
  let diff = aa.length ^ bb.length;
  const n = Math.max(aa.length, bb.length);
  for (let i = 0; i < n; i++) diff |= (aa[i] || 0) ^ (bb[i] || 0);
  return diff === 0;
}
function getCookie(request, name) {
  const raw = request.headers.get("cookie") || "";
  for (const part of raw.split(";")) {
    const i = part.indexOf("=");
    if (i > -1 && part.slice(0, i).trim() === name) return part.slice(i + 1).trim();
  }
  return "";
}
function originIsValid(request) {
  const origin = request.headers.get("origin");
  return !origin || origin === new URL(request.url).origin;
}
async function rateState(db, scope, keyHash, now) {
  const row = await db.prepare("SELECT window_start, attempts, locked_until FROM auth_attempts WHERE scope=? AND key_hash=?").bind(scope, keyHash).first();
  if (!row || now - row.window_start >= LOGIN_WINDOW) return { blocked: false, attempts: 0 };
  return { blocked: row.locked_until > now, attempts: row.attempts };
}
async function recordFailure(db, scope, keyHash, now, limit) {
  await db.prepare(`INSERT INTO auth_attempts(scope,key_hash,window_start,attempts,locked_until)
    VALUES(?,?,?,1,?)
    ON CONFLICT(scope,key_hash) DO UPDATE SET
      attempts=CASE WHEN excluded.window_start-auth_attempts.window_start>=? THEN 1 ELSE auth_attempts.attempts+1 END,
      window_start=CASE WHEN excluded.window_start-auth_attempts.window_start>=? THEN excluded.window_start ELSE auth_attempts.window_start END,
      locked_until=CASE WHEN (CASE WHEN excluded.window_start-auth_attempts.window_start>=? THEN 1 ELSE auth_attempts.attempts+1 END)>=? THEN excluded.window_start+? ELSE auth_attempts.locked_until END`)
    .bind(scope, keyHash, now, 0, LOGIN_WINDOW, LOGIN_WINDOW, LOGIN_WINDOW, limit, LOGIN_WINDOW).run();
}
async function currentSession(request, env) {
  const token = getCookie(request, COOKIE_NAME);
  if (!token || token.length > 128) return null;
  const tokenHash = await sha256(token);
  const now = Math.floor(Date.now() / 1000);
  const row = await env.DB.prepare("SELECT token_hash, expires_at FROM admin_sessions WHERE token_hash=? AND expires_at>?").bind(tokenHash, now).first();
  if (!row) return null;
  await env.DB.prepare("UPDATE admin_sessions SET last_seen_at=? WHERE token_hash=?").bind(now, tokenHash).run();
  return { tokenHash, expiresAt: row.expires_at };
}
function loginPage() {
  return html(`<!doctype html><html lang="fa" dir="rtl"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>ورود مدیریت | NOYS</title><style>
  :root{color-scheme:dark}*{box-sizing:border-box}body{margin:0;min-height:100vh;display:grid;place-items:center;background:#101112;color:#f3f4f4;font:14px/1.9 Tahoma,Arial}.box{width:min(92vw,390px);background:#191b1d;border:1px solid #303438;border-radius:18px;padding:28px}.mark{display:grid;place-items:center;width:42px;height:42px;background:#fff200;color:#111;border-radius:12px;font-weight:900;font-size:22px}.muted{color:#9ba1a6;font-size:12px}h1{font-size:21px;margin:16px 0 4px}label{display:block;margin:22px 0 6px}input{width:100%;padding:14px;border:1px solid #454a4e;border-radius:10px;background:#101112;color:white;font-size:22px;letter-spacing:7px;text-align:center}button{width:100%;margin-top:16px;padding:12px;border:0;border-radius:10px;background:#fff200;color:#111;font-weight:800;font-size:14px;cursor:pointer}.error{color:#ff9999;min-height:25px;font-size:12px}</style>
  <main class="box"><div class="mark">N</div><h1>ورود به پنل مدیریت</h1><div class="muted">NOYS · دسترسی خصوصی</div><form id="f"><label for="pin">کد امنیتی هشت‌رقمی</label><input id="pin" name="pin" type="password" inputmode="numeric" pattern="[0-9]{8}" maxlength="8" autocomplete="one-time-code" required><div class="error" id="err" role="alert"></div><button>ورود</button></form></main>
  <script>document.getElementById('f').addEventListener('submit',async e=>{e.preventDefault();const pin=document.getElementById('pin').value;const err=document.getElementById('err');err.textContent='';try{const r=await fetch('/admin/api/login',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({pin})});const d=await r.json();if(!r.ok)throw new Error(d.error||'ورود انجام نشد');location.replace('/admin/')}catch(x){err.textContent=x.message;document.getElementById('pin').value=''}});</script></html>`);
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const path = url.pathname;
    if (!path.startsWith("/admin")) return new Response("Not found", { status: 404 });
    if (!env.DB || !env.ADMIN_PIN || !env.SESSION_SECRET || !env.RATE_LIMIT_SECRET) return new Response("Admin service is not configured.", { status: 503 });

    if (path === "/admin/login" || path === "/admin/login/") return request.method === "GET" ? loginPage() : new Response("Method not allowed", { status: 405 });

    if (path === "/admin/api/login" && request.method === "POST") {
      if (!originIsValid(request)) return json({ error: "درخواست نامعتبر است." }, 403);
      let body;
      try { body = await request.json(); } catch { return json({ error: "درخواست نامعتبر است." }, 400); }
      const pin = typeof body.pin === "string" ? body.pin : "";
      if (!/^\d{8}$/.test(pin)) return json({ error: "کد باید هشت رقم باشد." }, 400);

      const ip = request.headers.get("cf-connecting-ip") || "unknown";
      const ipHash = await hmac(ip, env.RATE_LIMIT_SECRET);
      const now = Math.floor(Date.now() / 1000);
      const ipState = await rateState(env.DB, "ip", ipHash, now);
      const globalState = await rateState(env.DB, "global", "all", now);
      if (ipState.blocked || ipState.attempts >= IP_LIMIT || globalState.blocked || globalState.attempts >= GLOBAL_LIMIT) {
        return json({ error: "تعداد تلاش‌ها بیش از حد مجاز است. کمی بعد دوباره امتحان کنید." }, 429, { "retry-after": String(LOGIN_WINDOW) });
      }
      if (!safeEqual(pin, env.ADMIN_PIN)) {
        await recordFailure(env.DB, "ip", ipHash, now, IP_LIMIT);
        await recordFailure(env.DB, "global", "all", now, GLOBAL_LIMIT);
        return json({ error: "کد واردشده صحیح نیست." }, 401);
      }
      await env.DB.prepare("DELETE FROM auth_attempts WHERE scope='ip' AND key_hash=?").bind(ipHash).run();
      const random = new Uint8Array(32); crypto.getRandomValues(random);
      const token = b64url(random);
      const tokenHash = await sha256(token);
      const expires = now + SESSION_TTL;
      await env.DB.prepare("INSERT INTO admin_sessions(token_hash,created_at,expires_at,last_seen_at) VALUES(?,?,?,?)").bind(tokenHash, now, expires, now).run();
      return json({ ok: true }, 200, { "set-cookie": `${COOKIE_NAME}=${token}; Path=/; Max-Age=${SESSION_TTL}; HttpOnly; Secure; SameSite=Strict` });
    }

    if (path === "/admin/api/logout" && request.method === "POST") {
      if (!originIsValid(request)) return json({ error: "درخواست نامعتبر است." }, 403);
      const session = await currentSession(request, env);
      if (session) await env.DB.prepare("DELETE FROM admin_sessions WHERE token_hash=?").bind(session.tokenHash).run();
      return json({ ok: true }, 200, { "set-cookie": `${COOKIE_NAME}=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=Strict` });
    }

    const session = await currentSession(request, env);
    if (!session) return redirect("/admin/login/");

    if (path === "/admin/api/me") return json({ authenticated: true, expires_at: session.expiresAt });
    if (path.startsWith("/admin/api/")) return json({ error: "Not found" }, 404);

    const assetResponse = await env.ASSETS.fetch(request);
    const headers = new Headers(assetResponse.headers);
    headers.set("cache-control", "private, no-store");
    headers.set("x-content-type-options", "nosniff");
    headers.set("referrer-policy", "same-origin");
    headers.set("x-frame-options", "DENY");
    return new Response(assetResponse.body, { status: assetResponse.status, statusText: assetResponse.statusText, headers });
  },
};
