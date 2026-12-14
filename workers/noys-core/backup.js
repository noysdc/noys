const D1_DATABASE_ID = "a659b8e9-e234-49c8-a258-35a5ea2bf0fa";
const encoder = new TextEncoder();

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store",
      "x-content-type-options": "nosniff"
    }
  });
}

function originIsValid(request) {
  const origin = request.headers.get("origin");
  return !origin || origin === new URL(request.url).origin;
}

function base64UrlEncode(value) {
  const bytes = encoder.encode(value);
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

function base64UrlDecode(value) {
  const normalized = value.replace(/-/g, "+").replace(/_/g, "/");
  const binary = atob(normalized + "=".repeat((4 - normalized.length % 4) % 4));
  const bytes = Uint8Array.from(binary, character => character.charCodeAt(0));
  return new TextDecoder().decode(bytes);
}

async function sign(value, secret) {
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const signature = new Uint8Array(await crypto.subtle.sign("HMAC", key, encoder.encode(value)));
  let binary = "";
  for (const byte of signature) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

function safeEqual(left, right) {
  const a = encoder.encode(left);
  const b = encoder.encode(right);
  let difference = a.length ^ b.length;
  for (let index = 0; index < Math.max(a.length, b.length); index++) {
    difference |= (a[index] || 0) ^ (b[index] || 0);
  }
  return difference === 0;
}

async function createPollToken(bookmark, secret) {
  const payload = base64UrlEncode(JSON.stringify({
    bookmark,
    expiresAt: Math.floor(Date.now() / 1000) + 30 * 60
  }));
  return payload + "." + await sign(payload, secret);
}

async function readPollToken(token, secret) {
  if (typeof token !== "string" || token.length > 4096) return null;
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const expected = await sign(parts[0], secret);
  if (!safeEqual(parts[1], expected)) return null;
  try {
    const payload = JSON.parse(base64UrlDecode(parts[0]));
    if (
      typeof payload.bookmark !== "string" ||
      !payload.bookmark ||
      payload.bookmark.length > 2048 ||
      !Number.isSafeInteger(payload.expiresAt) ||
      payload.expiresAt <= Math.floor(Date.now() / 1000)
    ) return null;
    return payload;
  } catch {
    return null;
  }
}

function cloudflareConfig(env) {
  const accountId = String(env.CLOUDFLARE_ACCOUNT_ID || "").trim();
  const apiToken = String(env.CLOUDFLARE_API_TOKEN || "").trim();
  if (!/^[a-f0-9]{32}$/i.test(accountId) || !apiToken) return null;
  return { accountId, apiToken };
}

async function requestExport(env, body) {
  const config = cloudflareConfig(env);
  if (!config) throw new Error("تنظیمات اتصال امن Cloudflare کامل نیست.");
  const endpoint = "https://api.cloudflare.com/client/v4/accounts/" +
    encodeURIComponent(config.accountId) + "/d1/database/" +
    D1_DATABASE_ID + "/export";
  const response = await fetch(endpoint, {
    method: "POST",
    headers: {
      "authorization": "Bearer " + config.apiToken,
      "content-type": "application/json"
    },
    body: JSON.stringify(body)
  });
  let payload;
  try {
    payload = await response.json();
  } catch {
    throw new Error("پاسخ معتبری از Cloudflare دریافت نشد.");
  }
  if (!response.ok || !payload?.success || !payload?.result) {
    const detail = (payload?.errors || [])
      .map(item => item?.message)
      .filter(Boolean)
      .join(" ");
    throw new Error(String(payload?.result?.error || detail || "Cloudflare نتوانست از دیتابیس خروجی بگیرد.").slice(0, 260));
  }
  return payload.result;
}

async function exportResponse(result, pollToken) {
  if (result.status === "error") {
    return json({ status: "error", error: String(result.error || "ساخت بکاپ ناموفق بود.").slice(0, 260) }, 502);
  }
  if (result.status === "complete") {
    if (!result.result?.signed_url) return json({ status: "error", error: "لینک دانلود از Cloudflare دریافت نشد." }, 502);
    const filename = String(result.result.filename || "noys-core-db.sql").replace(/[\\r\\n"\\\\]/g, "_");
    let download;
    try {
      download = await fetch(result.result.signed_url, { method: "GET", redirect: "follow" });
    } catch {
      return json({ status: "error", error: "دریافت فایل بکاپ از Cloudflare ناموفق بود. دوباره تلاش کنید." }, 502);
    }
    if (!download.ok || !download.body) {
      return json({ status: "error", error: "فایل بکاپ از Cloudflare قابل دریافت نیست. دوباره بکاپ بگیرید." }, 502);
    }
    const headers = new Headers({
      "content-type": "application/sql; charset=utf-8",
      "content-disposition": "attachment; filename=" + JSON.stringify(filename),
      "x-backup-filename": filename,
      "cache-control": "no-store",
      "x-content-type-options": "nosniff"
    });
    return new Response(download.body, { status: 200, headers });
  }
  if (result.status === "active" && pollToken) {
    return json({ status: "active", poll_token: pollToken });
  }
  return json({ status: "error", error: "وضعیت خروجی دیتابیس قابل تشخیص نیست." }, 502);
}

export async function handleBackupStart(request, env) {
  if (request.method !== "POST") return json({ error: "Method not allowed" }, 405);
  if (!originIsValid(request)) return json({ error: "درخواست نامعتبر است." }, 403);
  if (!cloudflareConfig(env)) return json({ error: "برای فعال‌سازی بکاپ، توکن و شناسه حساب Cloudflare باید در تنظیمات Worker ثبت شوند." }, 503);
  if (!env.RATE_LIMIT_SECRET) return json({ error: "تنظیم امنیتی Worker موجود نیست." }, 503);
  try {
    const result = await requestExport(env, { output_format: "polling" });
    const pollToken = result.status === "active" && result.at_bookmark
      ? await createPollToken(result.at_bookmark, env.RATE_LIMIT_SECRET)
      : null;
    return exportResponse(result, pollToken);
  } catch (error) {
    return json({ error: String(error?.message || "شروع بکاپ ناموفق بود.").slice(0, 280) }, 502);
  }
}

export async function handleBackupPoll(request, env) {
  if (request.method !== "POST") return json({ error: "Method not allowed" }, 405);
  if (!originIsValid(request)) return json({ error: "درخواست نامعتبر است." }, 403);
  if (!env.RATE_LIMIT_SECRET) return json({ error: "تنظیم امنیتی Worker موجود نیست." }, 503);
  if (!cloudflareConfig(env)) return json({ error: "تنظیمات اتصال امن Cloudflare کامل نیست." }, 503);
  let body;
  try {
    body = await request.json();
  } catch {
    return json({ error: "درخواست پیگیری بکاپ معتبر نیست." }, 400);
  }
  const token = typeof body?.poll_token === "string" ? body.poll_token : "";
  const payload = await readPollToken(token, env.RATE_LIMIT_SECRET);
  if (!payload) return json({ error: "مهلت پیگیری بکاپ تمام شده یا درخواست معتبر نیست. دوباره بکاپ بگیرید." }, 401);
  try {
    const result = await requestExport(env, {
      output_format: "polling",
      current_bookmark: payload.bookmark
    });
    return exportResponse(result, token);
  } catch (error) {
    return json({ error: String(error?.message || "پیگیری بکاپ ناموفق بود.").slice(0, 280) }, 502);
  }
}

export function backupDashboard(adminSectionPage) {
  const content = '<section class="section card"><div class="section-head"><h2>نسخه پشتیبان دیتابیس اصلی</h2><span class="pill">دانلود مستقیم</span></div><p class="footnote">با شروع عملیات، از ساختار و تمام اطلاعات دیتابیس NOYS Core خروجی SQL گرفته می‌شود. فایل در مخزن سایت یا فضای ذخیره‌سازی پنل ثبت نمی‌شود.</p><div class="notice" style="margin:16px 0">توجه: هنگام تهیه خروجی، Cloudflare ممکن است دیتابیس را موقتاً از دسترس درخواست‌های سایت خارج کند. تا آماده‌شدن لینک دانلود، این صفحه را باز نگه دارید.</div><div class="actions"><button class="btn primary" id="backup-start" type="button">ساخت بکاپ و آماده‌سازی دانلود</button><a class="btn" id="backup-download" hidden rel="noopener noreferrer">دانلود فایل بکاپ</a></div><p class="footnote" id="backup-status" role="status" aria-live="polite">برای شروع، دکمه را بزنید. هیچ بکاپی به‌صورت خودکار یا زمان‌بندی‌شده ساخته نمی‌شود.</p><p class="footnote">لینک دانلود Cloudflare پس از آماده‌شدن، یک ساعت اعتبار دارد. فایل را روی سیستم خود ذخیره کنید.</p></section>';
  const script = '<script>(()=>{const button=document.getElementById("backup-start");const status=document.getElementById("backup-status");const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));async function call(path,body){const response=await fetch(path,{method:"POST",credentials:"same-origin",cache:"no-store",headers:{"content-type":"application/json"},body:JSON.stringify(body||{})});if(response.headers.get("content-disposition")?.toLowerCase().includes("attachment")){if(!response.ok)throw new Error("دانلود فایل بکاپ ناموفق بود.");const blob=await response.blob();const url=URL.createObjectURL(blob);const link=document.createElement("a");link.href=url;link.download=response.headers.get("x-backup-filename")||"noys-core-db.sql";document.body.appendChild(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);return {status:"downloaded"}}let data={};try{data=await response.json()}catch{}if(!response.ok)throw new Error(data.error||"ارتباط با سرویس بکاپ ناموفق بود.");return data}async function run(){if(!window.confirm("تهیه بکاپ ممکن است برای مدت کوتاهی دسترسی سایت به دیتابیس را مختل کند. ادامه می‌دهید؟"))return;button.disabled=true;status.textContent="در حال شروع خروجی‌گرفتن از دیتابیس…";try{let result=await call("/admin/api/backup/start",{});while(result.status==="active"){if(!result.poll_token)throw new Error("اطلاعات پیگیری بکاپ دریافت نشد.");status.textContent="در حال تهیه بکاپ؛ لطفاً این صفحه را باز نگه دارید…";await wait(3000);result=await call("/admin/api/backup/poll",{poll_token:result.poll_token})}if(result.status==="downloaded"){status.textContent="بکاپ با موفقیت دریافت شد و دانلود آن آغاز شد."}else{throw new Error(result.error||"فایل بکاپ آماده نشد.")}}catch(error){status.textContent=error.message||"ساخت بکاپ ناموفق بود."}finally{button.disabled=false}}button.addEventListener("click",run)})();</script>';
  return adminSectionPage("بکاپ دیتابیس", "تهیه نسخه پشتیبان از دیتابیس اصلی NOYS و دانلود مستقیم روی دستگاه", content, script);
}
