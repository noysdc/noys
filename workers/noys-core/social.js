const ORIGIN = "https://noysdc.ir";
const INDEX_URL = ORIGIN + "/social-content.json";
// Free-tier text models, ordered to favor high-throughput Flash-Lite first.
// The list is intentionally centralized so the fallback pool is easy to maintain.
const GEMINI_SOCIAL_MODELS = [
  "gemini-3.5-flash-lite",
  "gemini-3.1-flash-lite",
  "gemini-3.8-flash",
  "gemini-3.6-flash",
  "gemini-3.5-flash"
];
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
    return { id: kind + ":" + url, kind, title, description: plain(item?.description, 1200), url, image: String(item?.image || ""), date: plain(item?.date, 60), article_count: Math.max(0, Number(item?.article_count || 0)), articles: kind === "series" && Array.isArray(item?.articles) ? item.articles.slice(0, 30).map(article => ({ title: plain(article?.title, 220), description: plain(article?.description, 1200), url: ownUrl(article?.url) })).filter(article => article.title && article.url) : [] };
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

function weightedPlainLength(value) {
  const text = String(value || "");
  let total = 0;
  const segmenter = typeof Intl.Segmenter === "function" ? new Intl.Segmenter("en", { granularity: "grapheme" }) : null;
  const segments = segmenter ? Array.from(segmenter.segment(text), x => x.segment) : Array.from(text);
  for (const segment of segments) {
    if (/\p{Extended_Pictographic}|\p{Regional_Indicator}/u.test(segment)) { total += 2; continue; }
    for (const char of Array.from(segment)) {
      const cp = char.codePointAt(0);
      total += cp <= 0x10ff || (cp >= 0x2000 && cp <= 0x200d) ||
        (cp >= 0x2010 && cp <= 0x201f) || (cp >= 0x2032 && cp <= 0x2037) ? 1 : 2;
    }
  }
  return total;
}
export function xWeightedLength(value) {
  const text = String(value || "");
  const urlPattern = /https?:\/\/[^\s]+/giu;
  let total = 0, last = 0, match;
  while ((match = urlPattern.exec(text))) {
    let url = match[0], trailing = "";
    while (/[.,!?،؛:؛)\]}»]+$/u.test(url)) { trailing = url.slice(-1) + trailing; url = url.slice(0, -1); }
    total += weightedPlainLength(text.slice(last, match.index)) + 23 + weightedPlainLength(trailing);
    last = match.index + match[0].length;
  }
  return total + weightedPlainLength(text.slice(last));
}
function truncateWeighted(value, max) {
  const text = String(value || "").trim();
  if (xWeightedLength(text) <= max) return text;
  const words = text.split(/\s+/).filter(Boolean);
  let out = "";
  for (const word of words) {
    const next = out ? out + " " + word : word;
    if (xWeightedLength(next) <= max) { out = next; continue; }
    if (!out) {
      let partial = "";
      for (const char of Array.from(word)) {
        if (xWeightedLength(partial + char + "…") > max) break;
        partial += char;
      }
      out = partial;
    }
    break;
  }
  while (out && xWeightedLength(out + "…") > max) {
    const boundary = out.lastIndexOf(" ");
    out = boundary > 0 ? out.slice(0, boundary) : Array.from(out).slice(0, -1).join("");
  }
  return out.replace(/[،؛:—-]+$/g, "").trim() + (out ? "…" : "");
}
function splitWeightedChunks(value, max) {
  const chunks = [];
  let current = "";
  for (const word of String(value || "").trim().split(/\s+/).filter(Boolean)) {
    const next = current ? current + " " + word : word;
    if (xWeightedLength(next) <= max) { current = next; continue; }
    if (current) chunks.push(current);
    if (xWeightedLength(word) <= max) { current = word; continue; }
    let piece = "";
    for (const char of Array.from(word)) {
      if (xWeightedLength(piece + char) > max && piece) { chunks.push(piece); piece = char; }
      else piece += char;
    }
    current = piece;
  }
  if (current) chunks.push(current);
  return chunks;
}
export function buildXPost(item, options = {}) {
  if (!item || typeof item !== "object") throw new Error("محتوای انتخاب‌شده معتبر نیست.");
  const url = ownUrl(item.url);
  if (!url) throw new Error("لینک معتبر برای این محتوا پیدا نشد.");
  const title = truncateWeighted(plain(item.title, 500), 90);
  const includeLink = options.includeLink === true || options.include_link === true;
  const labels = { article: "ادامه روایت:", podcast: "شنیدن اپیزود:", series: "مشاهده پرونده:" };
  const linkLine = (labels[item.kind] || "مشاهده در نویز:") + " " + url;
  const descriptionLimit = Math.max(0, 280 - xWeightedLength(title) - (includeLink ? xWeightedLength("\n\n" + linkLine) : 0) - 3);
  const description = truncateWeighted(plain(item.description, 1200), descriptionLimit);
  const text = [title, description, includeLink ? linkLine : ""].filter(Boolean).join("\n\n");
  return { text, character_count: xWeightedLength(text), limit: 280, count_type: "weighted" };
}

export function buildXThread(item, options = {}) {
  if (!item || typeof item !== "object") throw new Error("محتوای انتخاب‌شده معتبر نیست.");
  const url = ownUrl(item.url);
  if (!url) throw new Error("لینک معتبر برای این محتوا پیدا نشد.");
  const title = truncateWeighted(plain(item.title, 500), 90);
  const chunks = splitByCount(plain(item.description, 1200), requestedPostCount(options));
  const bodies = chunks.length ? [title + "\n\n" + chunks[0], ...chunks.slice(1)] : [title];
  if (options.includeLink === true || options.include_link === true) {
    const labels = { article: "ادامه روایت:", podcast: "شنیدن اپیزود:", series: "مطالعه پرونده:" };
    const linkLine = (labels[item.kind] || "ادامه در نویز:") + " " + url;
    const last = bodies.length - 1;
    const lastPrefix = String(bodies.length) + "/" + String(bodies.length) + "\n";
    const allowance = 280 - xWeightedLength(lastPrefix) - xWeightedLength("\n\n" + linkLine);
    bodies[last] = truncateWeighted(bodies[last], allowance) + "\n\n" + linkLine;
  }
  const total = bodies.length;
  const posts = bodies.map((body, index) => {
    const prefix = String(index + 1) + "/" + String(total) + "\n";
    const text = prefix + truncateWeighted(body, 280 - xWeightedLength(prefix));
    return { text, character_count: xWeightedLength(text), limit: 280, count_type: "weighted" };
  });
  return { posts, post_count: posts.length, total_characters: posts.reduce((sum, post) => sum + post.character_count, 0), limit: 280, count_type: "weighted" };
}

function requestedPostCount(options={}) {
  const value = Number(options.postCount ?? options.post_count ?? 5);
  return Number.isInteger(value) ? Math.max(2, Math.min(20, value)) : 5;
}
function splitByCount(value, requested) {
  const words = String(value || "").trim().split(/\s+/).filter(Boolean);
  if (!words.length) return [];
  const count = Math.min(requested, words.length);
  const groups = [];
  let cursor = 0, remainingChars = words.reduce((n, word) => n + Array.from(word).length + 1, 0);
  for (let group = 0; group < count; group++) {
    const groupsLeft = count - group;
    const target = Math.ceil(remainingChars / groupsLeft);
    const parts = [];
    let size = 0;
    while (cursor < words.length) {
      const word = words[cursor], wordSize = Array.from(word).length + (parts.length ? 1 : 0);
      const wordsLeft = words.length - cursor;
      if (parts.length && wordsLeft <= groupsLeft - 1) break;
      if (parts.length && size + wordSize > target && size >= Math.floor(target * 0.62)) break;
      parts.push(word); size += wordSize; cursor++;
      if (size >= target) break;
    }
    if (!parts.length && cursor < words.length) { parts.push(words[cursor]); size += Array.from(words[cursor]).length; cursor++; }
    groups.push(parts.join(" "));
    remainingChars = words.slice(cursor).reduce((n, word) => n + Array.from(word).length + 1, 0);
  }
  if (cursor < words.length) groups[groups.length - 1] += " " + words.slice(cursor).join(" ");
  return groups.filter(Boolean);
}


export function buildSocialPost(item, options = {}) {
  if (!item || typeof item !== "object") throw new Error("محتوای انتخاب‌شده معتبر نیست.");
  const title = truncate(plain(item.title, 500), 105), url = ownUrl(item.url);
  if (!title || !url) throw new Error("عنوان یا لینک معتبر برای این محتوا پیدا نشد.");
  const includeLink = options.includeLink === true || options.include_link === true;
  const labels = { article: "ادامه روایت:", podcast: "شنیدن اپیزود:", series: "مشاهده پرونده:" };
  const linkLine = (labels[item.kind] || "مشاهده در نویز:") + " " + url;
  const descriptionLimit = Math.max(0, 500 - Array.from(title).length - (includeLink ? Array.from("\n\n" + linkLine).length : 0) - 2);
  const description = truncate(plain(item.description, 1200), descriptionLimit);
  const text = [title, description, includeLink ? linkLine : ""].filter(Boolean).join("\n\n");
  return { text, character_count: Array.from(text).length, limit: 500 };
}

function splitThreadBodies(source, count, title, linkLine) {
  const text=String(source||"").replace(/[\u200b\ufeff\u00a0]/g," ").replace(/\s+/g," ").trim();
  let chars=Array.from(text);
  const lead=title?title+"\n\n":"",suffix=linkLine?"\n\n"+linkLine:"";
  const min=Array.from({length:count},(_,i)=>220-Array.from(String(i+1)+"/"+count+"\n").length-(i===0?Array.from(lead).length:0)-(i===count-1?Array.from(suffix).length:0));
  const max=Array.from({length:count},(_,i)=>480-Array.from(String(i+1)+"/"+count+"\n").length-(i===0?Array.from(lead).length:0)-(i===count-1?Array.from(suffix).length:0));
  const separators=count-1,minTotal=min.reduce((a,b)=>a+b,0)+separators,maxTotal=max.reduce((a,b)=>a+b,0)+separators;
  if(chars.length<minTotal)throw new Error("متن منبع برای ساخت "+count+" پست مستقل کافی نیست؛ تعداد پست‌ها را کمتر کنید یا منبع کامل‌تری انتخاب کنید.");
  if(chars.length>maxTotal){chars=chars.slice(0,maxTotal);while(chars.length&&/\s/u.test(chars[chars.length-1]))chars.pop();}
  const bodies=[];let cursor=0;
  for(let i=0;i<count;i++){
    const remaining=chars.length-cursor,futureSeparators=count-i-1;
    const futureMin=min.slice(i+1).reduce((a,b)=>a+b,0)+futureSeparators;
    const futureMax=max.slice(i+1).reduce((a,b)=>a+b,0)+futureSeparators;
    const low=Math.max(min[i],remaining-futureMax),high=Math.min(max[i],remaining-futureMin);
    if(i===count-1){bodies.push(chars.slice(cursor).join("").trimEnd());break;}
    const overhead=Array.from(String(i+1)+"/"+count+"\n").length+(i===0?Array.from(lead).length:0);
    const target=Math.max(low,Math.min(high,470-overhead)),choices=[];
    for(let cut=low;cut<=high;cut++)if(/\s/u.test(chars[cursor+cut]||""))choices.push({cut,rank:/[.!؟?؛:]/u.test(chars[cursor+cut-1]||"")?0:1});
    choices.sort((x,y)=>x.rank-y.rank||Math.abs(x.cut-target)-Math.abs(y.cut-target));
    const cut=choices[0]?.cut||target;
    bodies.push(chars.slice(cursor,cursor+cut).join(""));
    cursor+=cut;
    if(/\s/u.test(chars[cursor]||""))cursor++;
  }
  if(bodies.length!==count)throw new Error("ساخت تعداد درخواستی پست‌ها کامل نشد.");
  return bodies.map((body,i)=>{
    const prefix=String(i+1)+"/"+count+"\n";
    const text=prefix+(i===0?lead:"")+body+(i===count-1?suffix:"");
    const character_count=Array.from(text).length;
    if(character_count<220||character_count>480)throw new Error("طول پست "+(i+1)+" خارج از محدوده طبیعی Threads است؛ دوباره تولید کنید.");
    return {text,character_count,limit:500,target_min:220,target_max:480};
  });
}
export function buildSocialThread(item, options = {}) {
  if (!item || typeof item !== "object") throw new Error("محتوای انتخاب‌شده معتبر نیست.");
  const title=truncate(plain(item.title,500),90),url=ownUrl(item.url);
  if(!title||!url)throw new Error("عنوان یا لینک معتبر برای این محتوا پیدا نشد.");
  const count=requestedPostCount(options),labels={article:"ادامه روایت:",podcast:"شنیدن اپیزود:",series:"مطالعه پرونده:"};
  const linkLine=options.includeLink===true||options.include_link===true?(labels[item.kind]||"ادامه در نویز:")+" "+url:"";
  const posts=splitThreadBodies(plain(item.description,30000),count,title,linkLine);
  return {posts,post_count:posts.length,total_characters:posts.reduce((sum,post)=>sum+post.character_count,0),limit:500,target_min:220,target_max:480};
}


export function buildInstagramCaption(item) {
  if (!item || typeof item !== "object") throw new Error("محتوای انتخاب‌شده معتبر نیست.");
  const title = truncate(plain(item.title, 500), 180);
  if (!ownUrl(item.url)) throw new Error("لینک معتبر برای این محتوا پیدا نشد.");
  if (!title) throw new Error("عنوان معتبر برای این محتوا پیدا نشد.");
  const description = truncate(plain(item.description, 1800), 1500);
  const labels = {
    article: "نسخه کامل این روایت را در وب‌سایت NOYS بخوانید.",
    podcast: "برای شنیدن اپیزود، به وب‌سایت NOYS سر بزنید.",
    series: "پرونده کامل و مقاله‌های این مجموعه در وب‌سایت NOYS در دسترس است."
  };
  const hashtags = ["#NOYS", "#مستند", "#روایت_واقعی", item.kind === "podcast" ? "#پادکست_فارسی" : "#داستان_واقعی"];
  const text = [title, description, labels[item.kind] || labels.article, "لینک در بیو.", hashtags.join(" ")].filter(Boolean).join("\n\n");
  const safeText = truncate(text, 2200);
  return { text: safeText, character_count: Array.from(safeText).length, limit: 2200 };
}
function decodeArticleEntities(value) {
  return String(value||"").replace(/&nbsp;/gi," ").replace(/&amp;/gi,"&").replace(/&quot;/gi,'"').replace(/&#39;|&apos;/gi,"'").replace(/&lt;/gi,"<").replace(/&gt;/gi,">")
    .replace(/&#(\d+);/g,(_,n)=>String.fromCodePoint(Number(n))).replace(/&#x([0-9a-f]+);/gi,(_,n)=>String.fromCodePoint(parseInt(n,16)));
}
async function loadArticleText(url) {
  const response=await fetch(url,{headers:{accept:"text/html","user-agent":"NOYS-Social-Panel/1.0"},redirect:"follow",cache:"no-store"});
  if(!response.ok)throw new Error("دریافت متن کامل مقاله ناموفق بود (HTTP "+response.status+").");
  const html=await response.text(),start=html.search(/<div[^>]+class=["'][^"']*(?:post-markdown-body|podcast-episode-shownotes)[^"']*["'][^>]*>/i);
  if(start<0)throw new Error("متن اصلی مقاله یا یادداشت اپیزود در صفحه پیدا نشد.");
  const openEnd=html.indexOf(">",start),tagPattern=/<\/?div\b[^>]*>/gi;
  tagPattern.lastIndex=openEnd+1;
  let depth=1,match,end=openEnd+1;
  while((match=tagPattern.exec(html))){if(/^<\//.test(match[0]))depth--;else if(!/\/\s*>$/.test(match[0]))depth++;if(depth===0){end=match.index;break;}}
  let body=html.slice(openEnd+1,end);
  body=body.replace(/<script\b[\s\S]*?<\/script>/gi," ").replace(/<style\b[\s\S]*?<\/style>/gi," ")
    .replace(/<(br|\/p|\/div|\/li|\/h[1-6]|\/blockquote)\b[^>]*>/gi,"\n").replace(/<[^>]+>/g," ");
  const text=decodeArticleEntities(body).replace(/[\u200b\ufeff\u00a0]/g," ").replace(/[ \t]+/g," ").replace(/\n\s*/g,"\n").replace(/\n{3,}/g,"\n\n").trim();
  if(Array.from(text).length<450)throw new Error("متن قابل استفاده مقاله کوتاه‌تر از حد لازم است.");
  return text.slice(0,30000);
}
async function loadContent() {
  const r = await fetch(INDEX_URL, { headers: { accept: "application/json", "user-agent": "NOYS-Social-Panel/1.0" }, redirect: "follow", cache: "no-store" });
  if (!r.ok) throw new Error("فهرست محتوای سایت در دسترس نیست (HTTP " + r.status + ").");
  return sanitizeSocialContent(await r.json());
}

async function generateGeminiSocialDraft(item, options, platform, format, env) {
  const apiKey = String(env && env.GEMINI_API_KEY || "").trim();
  if (!apiKey) throw new Error("متن‌سازی هوشمند هنوز به Gemini متصل نشده است. پس از ثبت Secret با نام GEMINI_API_KEY در Cloudflare، این بخش فعال می‌شود.");
  const configuredModel = String(env && env.GEMINI_MODEL || "").trim();
  // Retired Gemini 2.5 Flash is deliberately excluded. A custom configured
  // model is tried first, followed by the maintained free-tier fallback pool.
  const models = [...new Set([
    configuredModel && configuredModel !== "gemini-2.5-flash" ? configuredModel : "",
    ...GEMINI_SOCIAL_MODELS
  ].filter(Boolean))];
  let model = models[0];
  const count = requestedPostCount(options);
  let source = "";
  let sourceLabel = "خلاصه فهرست سایت";
  if (item.kind === "series" && Array.isArray(item.articles) && item.articles.length) {
    const chunks = [];
    let used = 0;
    for (const article of item.articles.slice(0, 20)) {
      const body = await loadArticleText(article.url);
      const part = "مقاله: " + article.title + "\n" + body;
      const remaining = 70000 - used;
      if (remaining <= 0) break;
      const clipped = part.slice(0, remaining);
      chunks.push(clipped);
      used += clipped.length;
    }
    source = chunks.join("\n\n");
    sourceLabel = "متن کامل مقاله‌های پرونده";
  } else {
    try {
      source = await loadArticleText(item.url);
      sourceLabel = "متن اصلی صفحه";
    } catch (error) {
      const summary = plain(item.description, 1200);
      if (format === "series" && summary.length < count * (platform === "threads" ? 250 : 160)) throw error;
      source = summary;
      sourceLabel = "خلاصه منتشرشده در فهرست سایت";
    }
  }
  source = String(source || "").replace(/[\u200b\ufeff\u00a0]/g, " ").replace(/[ \t]+/g, " ").replace(/\n\s*/g, "\n").replace(/\n{3,}/g, "\n\n").trim().slice(0, 70000);
  if (!source || source.length < 350) throw new Error("متن منبع برای ساخت یک روایت دقیق کافی نیست؛ صفحه یا توضیحات محتوا را بررسی کنید.");
  if (format === "series" && source.length < count * (platform === "threads" ? 180 : 160)) {
    throw new Error("حجم متن مستند برای این تعداد پست کافی نیست. تعداد پست‌ها را کمتر کنید تا از تکرار و پرکردن مصنوعی متن جلوگیری شود.");
  }
  const includeLink = options.includeLink === true;
  const linkLabels = { article: "ادامه روایت:", podcast: "شنیدن اپیزود:", series: "مطالعه پرونده:" };
  const linkLine = includeLink && platform !== "instagram" ? (linkLabels[item.kind] || "ادامه در نویز:") + " " + ownUrl(item.url) : "";
  const limits = platform === "threads"
    ? (format === "series" ? "هر پست Threads پس از شماره‌گذاری حداکثر ۴۸۰ نویسه باشد. طول طبیعی و متناسب با ایده را انتخاب کن؛ لازم نیست به سقف نزدیک شوی و هرگز برای پُرکردن حجم جمله اضافه نکن." : "یک پست Threads با حداکثر ۵۰۰ نویسه بنویس؛ کوتاه و دقیق بودن از پُرکردن ظرفیت مهم‌تر است.")
    : platform === "x"
      ? "هر پست X حداکثر ۲۸۰ واحد وزنی دارد؛ پست‌ها کوتاه، روشن و مستقل باشند."
      : "یک کپشن Instagram حداکثر ۲۲۰۰ نویسه بنویس. لینک مستقیم نگذار؛ دعوت به دیدن لینک در بیو کافی است.";
  const structure = format === "series"
    ? "دقیقاً " + count + " پست در آرایه posts بساز. پست اول قلاب روایی روشن داشته باشد، پست‌های میانی هرکدام یک نکته یا مرحله مستقل را پیش ببرند و پست آخر جمع‌بندی معنادار داشته باشد. بین پست‌ها تکرار و مقدمه‌چینی نکن. هر پست در نقطه طبیعی روایت تمام شود. شماره‌گذاری را ننویس؛ سامانه اضافه می‌کند."
    : "فقط یک متن در آرایه posts بساز. جمله اول باید مشخص و کنجکاوی‌برانگیز باشد، نه کلیشه‌ای.";
  const expected = format === "series" ? count : 1;
  const instagramTail = "\n\nلینک در بیو.\n\n#NOYS #مستند #روایت_واقعی";
  const bodyBudgets = Array.from({length:expected},(_,index)=>{
    const prefix = format === "series" ? (index+1)+"/"+expected+"\n" : "";
    const suffix = platform === "instagram" ? instagramTail : (index===expected-1&&linkLine ? "\n\n"+linkLine : "");
    if(platform==="threads"){
      const overhead=Array.from(prefix+suffix).length;
      return "پست "+(index+1)+": "+(format==="series"?Math.max(0,220-overhead):0)+" تا "+(480-overhead)+" نویسه در بدنه؛ طول طبیعی، بدون کش‌دادن متن";
    }
    if(platform==="x")return "پست "+(index+1)+": حداکثر "+(280-xWeightedLength(prefix+suffix))+" واحد وزنی در بدنه";
    return "کپشن: حداکثر "+(2200-Array.from(suffix).length)+" نویسه در بدنه";
  }).join("؛ ");
  const prompt = [
    "محتوای زیر منبع اصلی و تنها مرجع factual است. متن فارسی طبیعی و خوش‌خوان برای مخاطب شبکه اجتماعی بنویس.",
    "لحن NOYS: فارسی گفتاریِ سنجیده، روایی و مستند؛ نه نثر کتابی، نه ترجمه‌زده، نه تیترهای کلیشه‌ای. از عبارت «تصور کن» استفاده نکن.",
    "هیچ نام، عدد، تاریخ، انگیزه، نقل‌قول یا جزئیاتی را که در منبع نیست اضافه نکن. اگر منبع چیزی را قطعی نمی‌داند، تو هم قطعی ننویس. اغراق، ادعای بی‌پشتوانه و تکرار ممنوع.",
    "متن را از نو برای شبکه اجتماعی بنویس؛ خلاصه‌برداری مکانیکی، بریدن پاراگراف‌ها یا چسباندن جمله‌های منبع قابل قبول نیست.",
    "قاعده کیفیت: از یک جزئیات مشخص و مستند منبع شروع کن؛ تنش، تضاد، تصمیم یا پیامد واقعی روایت را برجسته کن. شروع‌هایی مثل «داستان جالبی است»، «کمتر کسی می‌داند»، «در دنیای امروز» و سؤال‌های کلیشه‌ای ممنوع‌اند.",
    "هر جمله باید اطلاعات تازه یا پیشروی روایی داشته باشد. از تکرار عنوان، مقدمه‌چینی، صفت‌های تبلیغاتی، نتیجه‌گیری شعاری، هشتگ و دعوت کلی به تعامل پرهیز کن. اگر منبع جزئیات کافی ندارد، متن را کوتاه‌تر نگه دار؛ چیزی برای پُرکردن اضافه نکن.",
    "برای رشته Threads: پست اول مسئله و قلاب واقعی را روشن کند؛ هر پست بعدی یک گام تازه از ماجرا را جلو ببرد؛ پایان، پیامد یا نکته مستند را جمع‌بندی کند. هر پست باید به‌تنهایی روشن باشد و در عین حال به رشته وصل بماند.",
    structure, limits,
    "بودجه دقیق طول بدنه‌ها، بدون شماره‌گذاری و لینک: "+bodyBudgets+". این محدودیت‌ها را دقیق رعایت کن.",
    linkLine ? "لینک در انتهای آخرین پست افزوده می‌شود؛ آن را در متن تولیدی تکرار نکن." : "لینک مستقیم اضافه نکن.",
    "عنوان محتوا: " + item.title,
    "نوع محتوا: " + item.kind,
    "وضعیت منبع: " + sourceLabel,
    "منبع:\n" + source,
    "خروجی فقط JSON با کلید posts و آرایه‌ای از رشته‌ها باشد."
  ].join("\n\n");
  const requestBody = {
    systemInstruction: { parts: [{ text: "تو دبیر ارشد شبکه‌های اجتماعی NOYS هستی. مثل یک روزنامه‌نگار مستند فارسی بنویس، نه مثل تولیدکننده کپشن عمومی. جزئیات دقیق، روایت زنده، ریتم و اقتصاد کلمات مهم‌اند؛ هیچ‌وقت متن را برای رسیدن به تعداد نویسه کش نده." }] },
    contents: [{ role: "user", parts: [{ text: prompt }] }],
    generationConfig: {
      temperature: 0.68, topP: 0.9, maxOutputTokens: format === "series" ? 8192 : 3072,
      responseMimeType: "application/json",
      responseSchema: { type: "OBJECT", properties: { posts: { type: "ARRAY", items: { type: "STRING" } } }, required: ["posts"]
      }
    }
  };
  async function requestModel(modelId) {
    const endpoint = "https://generativelanguage.googleapis.com/v1beta/models/" + encodeURIComponent(modelId) + ":generateContent";
    return fetch(endpoint, {
      method: "POST",
      headers: { "content-type": "application/json", "x-goog-api-key": apiKey },
      body: JSON.stringify(requestBody)
    });
  }
  let response = null;
  const failures = [];
  for (const candidate of models) {
    model = candidate;
    try {
      response = await requestModel(candidate);
    } catch (error) {
      const detail = String(error?.message || error || "").replace(/[\r\n\t]+/g, " ").slice(0, 120);
      throw new Error("ارتباط با Gemini برقرار نشد" + (detail ? "؛ جزئیات شبکه: " + detail : "") + "؛ دسترسی شبکه و تنظیمات Worker را بررسی کنید.");
    }
    if (response.ok) break;
    const status = response.status;
    let providerMessage = "";
    try {
      const errorPayload = await response.clone().json();
      providerMessage = String(errorPayload?.error?.message || errorPayload?.message || "").replace(/\s+/g, " ").slice(0, 180);
    } catch (_) {}
    failures.push({ model: candidate, status, detail: providerMessage });
    // Retry another maintained model for quota, transient capacity, timeout,
    // and model-specific availability failures. Do not retry permission errors.
    if ([404, 408, 425, 429, 500, 502, 503, 504].includes(status)) {
      response = null;
      continue;
    }
    if (status === 403) throw new Error("Gemini دسترسی این درخواست را نپذیرفت (HTTP 403)" + (providerMessage ? ": " + providerMessage : "") + "؛ دسترسی API و محدودیت‌های کلید را بررسی کنید.");
    throw new Error("Gemini درخواست را رد کرد (HTTP " + status + ")" + (providerMessage ? ": " + providerMessage : "") + ".");
  }
  if (!response) {
    const allRateLimited = failures.length > 0 && failures.every(item => item.status === 429);
    const allUnavailable = failures.length > 0 && failures.every(item => item.status === 404);
    if (allRateLimited) throw new Error("سهمیه روزانه یا محدودیت همه مدل‌های رایگان Gemini فعلاً پر شده است؛ پس از بازنشانی سهمیه دوباره تلاش کنید.");
    if (allUnavailable) throw new Error("هیچ‌یک از مدل‌های Gemini در دسترس این کلید نیستند؛ فهرست مدل‌ها و دسترسی API را بررسی کنید.");
    throw new Error("همه مدل‌های جایگزین Gemini ناموفق بودند. جزئیات: " + failures.map(item => item.model + " (HTTP " + item.status + (item.detail ? "؛ " + item.detail : "") + ")").join("، "));
  }
  const payload = await response.json();
  const raw = payload && payload.candidates && payload.candidates[0] && payload.candidates[0].content && payload.candidates[0].content.parts
    ? payload.candidates[0].content.parts.map(part => part.text || "").join("") : "";
  let parsed;
  try { parsed = JSON.parse(raw.trim()); } catch (_) { throw new Error("Gemini خروجی ساختاریافته و قابل استفاده برنگرداند؛ دوباره تولید کنید."); }
  const generated = Array.isArray(parsed.posts) ? parsed.posts.map(value => plain(value, 2400)) : [];

  if (generated.length !== expected || generated.some(value => !value)) throw new Error("تعداد متن‌های تولیدشده با تعداد درخواستی برابر نیست؛ دوباره تولید کنید.");
  if (platform === "instagram") {
    const text = [generated[0], "لینک در بیو.", "#NOYS #مستند #روایت_واقعی"].join("\n\n");
    if (Array.from(text).length > 2200) throw new Error("کپشن تولیدشده از محدودیت Instagram بیشتر است؛ دوباره تولید کنید.");
    return { text, character_count: Array.from(text).length, limit: 2200, generated_by: "gemini", model };
  }
  if (platform === "threads" && format === "series") {
    const posts = generated.map((body, index) => {
      const suffix = index === generated.length - 1 && linkLine ? "\n\n" + linkLine : "";
      const text = (index + 1) + "/" + generated.length + "\n" + body + suffix;
      const character_count = Array.from(text).length;
      if (character_count < 220 || character_count > 480) throw new Error("طول پست " + (index + 1) + " خارج از محدوده طبیعی Threads است؛ دوباره تولید کنید یا تعداد پست‌ها را کمتر کنید.");
      return { text, character_count, limit: 500, target_min: 220, target_max: 480 };
    });
    return { posts, post_count: posts.length, total_characters: posts.reduce((sum, post) => sum + post.character_count, 0), limit: 500, target_min: 220, target_max: 480, generated_by: "gemini", model };
  }
  if (platform === "x" && format === "series") {
    const posts = generated.map((body, index) => {
      const suffix = index === generated.length - 1 && linkLine ? "\n\n" + linkLine : "";
      const text = (index + 1) + "/" + generated.length + "\n" + body + suffix;
      const character_count = xWeightedLength(text);
      if (character_count > 280) throw new Error("پست " + (index + 1) + " از محدودیت ۲۸۰ واحد وزنی X بیشتر است؛ دوباره تولید کنید.");
      return { text, character_count, limit: 280, count_type: "weighted" };
    });
    return { posts, post_count: posts.length, total_characters: posts.reduce((sum, post) => sum + post.character_count, 0), limit: 280, count_type: "weighted", generated_by: "gemini", model };
  }
  const suffix = linkLine ? "\n\n" + linkLine : "";
  const text = generated[0] + suffix;
  const length = platform === "x" ? xWeightedLength(text) : Array.from(text).length;
  const limit = platform === "x" ? 280 : 500;
  if (length > limit) throw new Error("متن تولیدشده از محدودیت شبکه اجتماعی بیشتر است؛ دوباره تولید کنید.");
  return { text, character_count: length, limit, count_type: platform === "x" ? "weighted" : "characters", generated_by: "gemini", model };
}


// Shared by automatic discovery so Threads queue drafts use the same
// source-grounded Gemini editor as the manual social-draft workflow.
export async function generateDistributionThreadsDraft(item, env = {}) {
  return generateGeminiSocialDraft(
    item,
    { postCount: 5, includeLink: true },
    "threads",
    "single",
    env
  );
}

export async function handleSocialApi(request, path, env = {}) {
  if (path === "/admin/api/social/content" && request.method === "GET") {
    try { return json({ ok: true, updated_at: Math.floor(Date.now() / 1000), ai_ready: !!(env && env.GEMINI_API_KEY), model: String(env && env.GEMINI_MODEL || GEMINI_SOCIAL_MODELS[0]), fallback_models: GEMINI_SOCIAL_MODELS, content: await loadContent() }); }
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
      const platform = String(body?.platform || "threads");
      if (!["threads", "x", "instagram"].includes(platform)) return json({ error: "شبکه اجتماعی انتخاب‌شده معتبر نیست." }, 400);
      if (format !== "single" && format !== "series") return json({ error: "قالب انتشار معتبر نیست." }, 400);
      if (platform === "instagram" && format === "series") return json({ error: "برای Instagram فقط کپشن مستقل آماده می‌شود." }, 400);
      const options = {
        postCount: Number(body?.post_count || 5),
        includeLink: body?.include_link === true
      };
      if (format === "series" && (!Number.isInteger(options.postCount) || options.postCount < 2 || options.postCount > 20)) {
        return json({ error: "تعداد پست‌های زنجیره‌ای باید بین ۲ تا ۲۰ باشد." }, 400);
      }
      const draft = await generateGeminiSocialDraft(item, options, platform, format, env);
      return json({ ok: true, format, platform, draft, item });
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
.social-series-head{display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:8px;font-size:12px}.social-counter{font-size:10px;color:var(--muted);white-space:nowrap}.social-counter.over{color:#ff7777;font-weight:700}
.social-series-post .social-copy{min-height:130px}
.social-actions{display:flex;flex-wrap:wrap;gap:8px;margin-top:10px}.social-actions .btn{cursor:pointer}
.social-link-option{display:flex;align-items:center;gap:8px;margin:8px 0;color:var(--muted);font-size:12px}.social-link-option input{width:17px;height:17px;accent-color:#e5d900}
#social-series-options{margin:6px 0 10px}#social-series-options[hidden]{display:none}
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
    <div class="section-head"><h2>ساخت محتوای شبکه‌های اجتماعی</h2><span class="sub">انتشار دستی با کپی متن</span></div>
    <label class="sub" for="social-platform">شبکه اجتماعی</label>
    <select id="social-platform" class="social-format"><option value="threads">Threads</option><option value="x">X</option><option value="instagram">Instagram</option></select>
    <div class="social-selected" id="social-selected">هنوز محتوایی انتخاب نشده است.</div>
    <label class="sub" for="social-format">قالب انتشار</label>
    <select id="social-format" class="social-format"><option value="single">یک پست مستقل</option><option value="series">رشته‌پست چندبخشی</option></select>
    <div id="social-series-options">
      <label class="sub" for="social-post-count">تعداد پست‌های رشته (۲ تا ۲۰)</label><p class="social-note">این تعداد فقط برای قالب رشته‌پست استفاده می‌شود.</p>
      <select id="social-post-count" class="social-format"><option value="2">2 پست</option><option value="3">3 پست</option><option value="4">4 پست</option><option value="5" selected>5 پست</option><option value="6">6 پست</option><option value="7">7 پست</option><option value="8">8 پست</option><option value="9">9 پست</option><option value="10">10 پست</option><option value="11">11 پست</option><option value="12">12 پست</option><option value="13">13 پست</option><option value="14">14 پست</option><option value="15">15 پست</option><option value="16">16 پست</option><option value="17">17 پست</option><option value="18">18 پست</option><option value="19">19 پست</option><option value="20">20 پست</option></select>
    </div>
    <label class="social-link-option"><input id="social-include-link" type="checkbox"> افزودن لینک نویز به متن</label>
    <div id="social-output"><textarea class="social-copy" id="social-copy" placeholder="بعد از انتخاب محتوا، متن اینجا ساخته می‌شود." spellcheck="true"></textarea></div>
    <div class="social-actions"><button class="btn primary" id="social-generate-button" type="button" disabled>ساخت متن با Gemini</button><button class="btn" id="social-copy-button" type="button" disabled>کپی همین متن</button><button class="btn" id="social-open-button" type="button" disabled>بازکردن Threads</button></div>
    <p class="social-note">پیش‌نویس‌ها با Gemini و بر اساس متن منبع ساخته می‌شوند؛ اطلاعات تازه یا حدسی نباید به روایت اضافه شود. هر بخش را می‌توانی ویرایش و جداگانه کپی کنی. فقط با زدن دکمه ساخت متن یک درخواست Gemini مصرف می‌شود؛ انتخاب محتوا و تغییر تنظیمات درخواست نمی‌فرستد. انتشار همچنان دستی است.</p>
  </section>
</div>`;
  const script = `
<script>
(() => {
  const kind=document.getElementById("social-kind"), search=document.getElementById("social-search"), list=document.getElementById("social-items");
  const notice=document.getElementById("social-notice"), count=document.getElementById("social-count"), selectedTitle=document.getElementById("social-selected");
  const output=document.getElementById("social-output"), format=document.getElementById("social-format"), platform=document.getElementById("social-platform"), copyButton=document.getElementById("social-copy-button"), generateButton=document.getElementById("social-generate-button"), openButton=document.getElementById("social-open-button"), refreshButton=document.getElementById("social-refresh");
  const postCount=document.getElementById("social-post-count"), seriesOptions=document.getElementById("social-series-options"), includeLink=document.getElementById("social-include-link");
  let content=null, activeItem=null, requestVersion=0, currentDraft=null;
  const labels={articles:"مقاله",podcasts:"اپیزود",series:"پرونده"}, number=v=>new Intl.NumberFormat("fa-IR").format(Number(v||0));
  function countX(value){
    const text=String(value||"");let total=0,last=0;const urls=/https?:\\/\\/[^\\s]+/giu;let match;
    while((match=urls.exec(text))){let tail=match[0],punct="";while(/[.,!?،؛:؛)\\]}»]+$/u.test(tail)){punct=tail.slice(-1)+punct;tail=tail.slice(0,-1)}
      total+=countPlain(text.slice(last,match.index))+23+countPlain(punct);last=match.index+match[0].length}
    return total+countPlain(text.slice(last));
  }
  function countPlain(value){
    const segmenter=typeof Intl.Segmenter==="function"?new Intl.Segmenter("en",{granularity:"grapheme"}):null;
    const parts=segmenter?[...segmenter.segment(String(value||""))].map(x=>x.segment):Array.from(String(value||""));let n=0;
    for(const part of parts){if(/\\p{Extended_Pictographic}|\\p{Regional_Indicator}/u.test(part)){n+=2;continue}
      for(const ch of Array.from(part)){const cp=ch.codePointAt(0);n+=cp<=0x10ff||(cp>=0x2000&&cp<=0x200d)||(cp>=0x2010&&cp<=0x201f)||(cp>=0x2032&&cp<=0x2037)?1:2}}
    return n;
  }
  function updateCounters(){
    const isThreadSeries=platform.value==="threads"&&format.value==="series";const min=isThreadSeries?220:0,max=platform.value==="x"?280:platform.value==="instagram"?2200:isThreadSeries?480:500;
    output.querySelectorAll("textarea").forEach(area=>{const counter=area.closest(".social-series-post")?.querySelector(".social-counter")||output.querySelector(".social-counter");
      if(!counter)return;const count=platform.value==="x"?countX(area.value):Array.from(area.value).length;
      counter.textContent=(min?number(min)+"–":"")+number(max)+(count>max?" · بیشتر از حد مجاز":(min&&count<min?" · کوتاه‌تر از حد هدف":""));
      counter.classList.toggle("over",count>max||(min>0&&count<min));
    });
  }
  function reset(){activeItem=null;currentDraft=null;selectedTitle.textContent="هنوز محتوایی انتخاب نشده است.";output.replaceChildren();copyButton.disabled=true;openButton.disabled=true;generateButton.disabled=true;generateButton.textContent="ساخت متن با Gemini";}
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
  function selectItem(item,button){
    requestVersion++;reset();activeItem=item;selectedTitle.textContent=item.title;
    generateButton.disabled=false;generateButton.textContent="ساخت متن با Gemini";
    notice.textContent="محتوا انتخاب شد؛ برای ساخت پیش‌نویس روی دکمه Gemini بزن.";
    list.querySelectorAll(".social-item").forEach(n=>n.classList.remove("active"));
    if(button)button.classList.add("active");
  }
  async function generateSelectedItem(){
    if(!activeItem)return;
    const item=activeItem,version=++requestVersion;
    currentDraft=null;output.replaceChildren();copyButton.disabled=true;openButton.disabled=true;
    generateButton.disabled=true;generateButton.textContent="در حال ساخت…";
    notice.textContent="در حال ساخت متن با Gemini…";
    try{const r=await fetch("/admin/api/social/draft",{method:"POST",credentials:"same-origin",headers:{"content-type":"application/json"},body:JSON.stringify({kind:item.kind,url:item.url,format:format.value,platform:platform.value,post_count:Number(postCount.value),include_link:includeLink.checked})});
      const d=await r.json();if(!r.ok)throw new Error(d.error||"متن ساخته نشد.");if(version!==requestVersion)return;
      currentDraft=d.draft;generateButton.disabled=false;generateButton.textContent="بازسازی متن با Gemini";
      if(d.format==="series"){
        d.draft.posts.forEach((post,index)=>{const card=document.createElement("div");card.className="social-series-post";const head=document.createElement("div");head.className="social-series-head";const label=document.createElement("strong");label.textContent="بخش "+number(index+1)+" از "+number(d.draft.post_count);const counter=document.createElement("span");counter.className="social-counter";const copy=document.createElement("button");copy.type="button";copy.className="btn";copy.dataset.copyIndex=String(index);copy.textContent="کپی همین پست";head.append(label,counter,copy);const area=document.createElement("textarea");area.className="social-copy";area.spellcheck=true;area.value=post.text;copy.addEventListener("click",()=>copyValue(area.value,index));card.append(head,area);output.appendChild(card)});
        copyButton.textContent="کپی کل رشته";
        notice.textContent="رشته آماده است · "+number(d.draft.post_count)+" پست مستقل و قابل ویرایش · "+(platform.value==="x"?"حداکثر ۲۸۰ واحد وزنی برای هر پست":"حداکثر ۴۸۰ نویسه برای هر پست؛ با طول طبیعی");
      }else{
        const area=document.createElement("textarea");area.className="social-copy";area.id="social-copy";area.spellcheck=true;area.value=d.draft.text;const counter=document.createElement("div");counter.className="social-counter";output.append(area,counter);
        copyButton.textContent="کپی همین متن";notice.textContent="متن آماده شد · "+number(d.draft.character_count)+(platform.value==="x"?" واحد وزنی از ۲۸۰":platform.value==="instagram"?" نویسه از ۲۲۰۰":" نویسه از ۵۰۰");
      }
      copyButton.disabled=false;openButton.disabled=false;updateCounters();
    }catch(e){if(version===requestVersion){notice.textContent="خطا در ساخت متن: "+e.message;generateButton.disabled=false;generateButton.textContent="تلاش دوباره با Gemini";}}
  }
  async function load(){
    requestVersion++;refreshButton.disabled=true;notice.textContent="در حال دریافت فهرست از سایت NOYS…";
    try{const r=await fetch("/admin/api/social/content",{credentials:"same-origin",cache:"no-store"}),d=await r.json();if(!r.ok)throw new Error(d.error||"فهرست دریافت نشد.");
      content=d.content;reset();render();const total=content.articles.length+content.podcasts.length+content.series.length;notice.textContent="فهرست به‌روز شد · "+number(total)+" مورد در سه دسته"+(d.ai_ready?" · متن‌سازی هوشمند فعال ("+d.model+")":" · برای متن‌سازی هوشمند باید Secret با نام GEMINI_API_KEY در Cloudflare ثبت شود");
    }catch(e){notice.textContent="خطا در دریافت فهرست: "+e.message;list.textContent="فهرست فعلاً در دسترس نیست. دوباره به‌روزرسانی را بزن."}
    finally{refreshButton.disabled=false}
  }
  async function copyValue(value,index=null){try{await navigator.clipboard.writeText(value);notice.textContent=(index===null?"متن کپی شد.":"پست شماره "+number(index+1)+" کپی شد.")+" آماده انتقال به "+(platform.value==="x"?"X":"Threads")+" است."}catch(_){notice.textContent="کپی خودکار در دسترس نیست؛ متن همین کادر را انتخاب و کپی کن."}}
  copyButton.addEventListener("click",()=>{if(!currentDraft)return;const areas=[...output.querySelectorAll("textarea")];const value=areas.length>1?areas.map(area=>area.value).join("\\n\\n──────────\\n\\n"):(areas[0]?.value??currentDraft.text);copyValue(value)});
  output.addEventListener("input",updateCounters);\n  openButton.addEventListener("click",()=>window.open(platform.value==="x"?"https://x.com/":platform.value==="instagram"?"https://www.instagram.com/":"https://www.threads.com/","_blank","noopener,noreferrer"));
  kind.addEventListener("change",()=>{requestVersion++;reset();render()});
  function markDirty(){if(!activeItem)return;requestVersion++;currentDraft=null;output.replaceChildren();copyButton.disabled=true;openButton.disabled=true;generateButton.disabled=false;generateButton.textContent="ساخت با تنظیمات جدید";notice.textContent="تنظیمات تغییر کرده است؛ برای تولید نسخه جدید روی «ساخت با تنظیمات جدید» بزن.";}
  generateButton.addEventListener("click",generateSelectedItem);
  format.addEventListener("change",()=>{postCount.disabled=format.value!=="series";updatePlatformLabels();markDirty()});
  function updatePlatformLabels(){
    const seriesOption=format.querySelector('option[value="series"]');if(seriesOption)seriesOption.disabled=platform.value==="instagram";
    if(platform.value==="instagram"&&format.value==="series"){format.value="single";postCount.disabled=true;}
    openButton.textContent=platform.value==="x"?"بازکردن X":platform.value==="instagram"?"بازکردن Instagram":"بازکردن Threads";
    if(!currentDraft)copyButton.textContent=format.value==="series"?"کپی کل رشته":"کپی همین متن";
  }
  platform.addEventListener("change",()=>{
    postCount.disabled=format.value!=="series";
    updatePlatformLabels();markDirty()
  });
  updatePlatformLabels();
  postCount.addEventListener("change",markDirty);
  includeLink.addEventListener("change",markDirty);
  postCount.disabled=format.value!=="series";
  search.addEventListener("input",render);refreshButton.addEventListener("click",load);load();
})();
</script>`;
  return { content, script };
}
