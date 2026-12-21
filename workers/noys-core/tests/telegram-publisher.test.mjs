import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";
const worker = readFileSync(new URL("../worker.js", import.meta.url), "utf8");
const helperStart = worker.indexOf("async function telegramApiRequest", worker.indexOf("// Telegram Bot API helper for routes outside"));
const helperEnd = worker.indexOf("\nasync function telegramApi(", helperStart);
const start = worker.indexOf("function telegramFeedDecode");
const end = worker.indexOf("\n\nexport default {", start);
assert.ok(helperStart >= 0 && helperEnd > helperStart, "Telegram API helper must remain present");
assert.ok(start >= 0 && end > start, "Telegram publisher block must remain present");
const publisherSource = worker.slice(helperStart, helperEnd) + "\n" + worker.slice(start, end);
function loadPublisher(fetchImpl) {
  return vm.runInNewContext(publisherSource + "\n;({ parseTelegramFeed, telegramPublicationText, sendTelegramPublication, sendTelegramPoll, telegramRetryDelaySeconds, claimTelegramPublication, telegramInitialQueueStatus, isTelegramRetryExhaustedForAllDestinations, TELEGRAM_MAX_ATTEMPTS })",
    { ORIGIN: "https://noysdc.ir", URL, AbortSignal, fetch: fetchImpl, console });
}
const articleUrl = "https://noysdc.ir/example-story/";
const atom = `<?xml version="1.0"?><feed xmlns="http://www.w3.org/2005/Atom"><entry>
<title>پرونده آزمایشی نویز</title><id>${articleUrl}</id><link rel="alternate" href="${articleUrl}"/>
<category term="article"/><summary type="html">&lt;p&gt;معرفی کوتاه پرونده.&lt;/p&gt;</summary>
<content type="html">&lt;p&gt;متن اصلی مقاله.&lt;/p&gt;&lt;img src="https://noysdc.ir/assets/story.webp"&gt;</content>
</entry></feed>`;
test("private /start registers the Telegram command menu after the admin-chat gate", () => {
  const commandStart = worker.indexOf("async function handleTelegramCommand");
  const webhookStart = worker.indexOf("async function telegramWebhook");
  const source = worker.slice(commandStart, webhookStart);
  const gate = source.indexOf('String(chatId) !== String(env.TELEGRAM_CHAT_ID)');
  const startBranch = source.indexOf('if (command === "start")');
  const menuCall = source.indexOf('telegramApi(env, "setMyCommands"');
  assert.ok(gate >= 0 && startBranch > gate && menuCall > startBranch);
  assert.match(source.slice(menuCall, menuCall + 1800), /scope:\s*\{\s*type:\s*"chat",\s*chat_id:\s*chatId\s*\}/);
  assert.match(source.slice(menuCall, menuCall + 1800), /command: "health"/);
  assert.match(source.slice(menuCall, menuCall + 1800), /command: "publish"/);
});
test("new episode poll is a single anonymous poll with four response options", async () => {
  const calls = [];
  const { sendTelegramPoll } = loadPublisher(async (url, options) => {
    calls.push({ url, payload: JSON.parse(options.body) });
    return new Response(JSON.stringify({ ok: true, result: { message_id: 9 } }), { status: 200 });
  });
  await sendTelegramPoll({ TELEGRAM_BOT_TOKEN: "test" }, "-100123", { title: "اپیزود آزمایشی" });
  assert.equal(calls.length, 1);
  assert.ok(calls[0].url.endsWith("/sendPoll"));
  assert.equal(calls[0].payload.chat_id, "-100123");
  assert.equal(calls[0].payload.options.length, 4);
  assert.equal(calls[0].payload.is_anonymous, true);
});
test("group moderation blocks links from non-owner and duplicate messages", () => {
  const start = worker.indexOf("async function moderateTelegramGroupMessage");
  const end = worker.indexOf("\nasync function telegramWebhook", start);
  const source = worker.slice(start, end);
  assert.ok(start >= 0 && end > start);
  assert.match(source, /TELEGRAM_ADMIN_USER_ID/);
  assert.match(source, /deleteMessage/);
  assert.match(source, /telegram_group_moderation/);
  assert.match(source, /now - 600/);
});
test("automatic articles follow the Tehran publishing days and window while podcasts bypass it", () => {
  assert.match(worker, /function isTelegramArticleScheduleDay/);
  assert.match(worker, /hour === 18 && minute <= 30/);
  assert.ok(worker.includes('item.kind === "podcast"'));
  assert.match(worker, /sendTelegramPoll/);
});
test("Telegram forecast batches both daily articles at 18:00 and treats 18:30 only as recovery", () => {
  const start = worker.indexOf("function nextTelegramArticleSlot");
  const end = worker.indexOf("\nfunction isTelegramAutoExcludedArticle", start);
  assert.ok(start >= 0 && end > start, "preview slot helper must remain present");
  const nextSlot = vm.runInNewContext(worker.slice(start, end) + "\nnextTelegramArticleSlot", { Date, TELEGRAM_TEHRAN_OFFSET_SECONDS: Number(worker.match(/^const TELEGRAM_TEHRAN_OFFSET_SECONDS = (\d+);/m)?.[1]) });
  const mondayAt1800 = Date.parse("2026-12-14T14:30:00Z"); // 18:00 Tehran
  assert.equal(nextSlot(Date.parse("2026-12-14T14:32:00Z") / 1000) * 1000, mondayAt1800);
  assert.equal(nextSlot(Date.parse("2026-12-14T15:00:01Z") / 1000) * 1000, Date.parse("2026-12-16T14:30:00Z"));
  assert.match(worker, /nextTelegramArticleSlot\(endOfDailyWindow \+ 1\)/);
  assert.match(worker, /daily_article_limit: 2/);
});
test("feed parser extracts title, teaser, canonical link and cover", () => {
  const { parseTelegramFeed } = loadPublisher(async () => {});
  const [item] = parseTelegramFeed(atom);
  assert.equal(item.title, "پرونده آزمایشی نویز");
  assert.equal(item.excerpt, "معرفی کوتاه پرونده.");
  assert.equal(item.url, articleUrl);
  assert.equal(item.image, "https://noysdc.ir/assets/story.webp");
});
test("duplicate RSS entries for the same canonical URL are collapsed before queueing", () => {
  const { parseTelegramFeed } = loadPublisher(async () => {});
  const entry = atom.slice(atom.indexOf("<entry>"), atom.indexOf("</entry>") + 8);
  const duplicatedFeed = atom.replace("</feed>", entry + "</feed>");
  const items = parseTelegramFeed(duplicatedFeed);
  assert.equal(items.length, 1);
  assert.equal(items[0].url, articleUrl);
});
test("backlog migration is intentionally a no-op and cannot release old articles", () => {
  const migration = readFileSync(new URL("../migrations/0017_telegram_article_backlog.sql", import.meta.url), "utf8");
  assert.match(migration, /SELECT 1;/);
  assert.doesNotMatch(migration, /UPDATE telegram_publications/);
});

test("queue rebuild migration removes padded duplicates and requeues only the approved article archive", () => {
  const migration = readFileSync(new URL("../migrations/0018_rebuild_telegram_article_queue.sql", import.meta.url), "utf8");
  assert.ok(migration.includes("destination_id <> TRIM(destination_id)"));
  assert.ok(migration.includes("canonical.entry_key = telegram_publications.entry_key"));
  assert.match(migration, /SET status = 'pending'/);
  assert.match(migration, /attempts = 0/);
  assert.match(migration, /entry_kind = 'article'/);
  assert.match(migration, /saudi-detention-centres/);
  assert.equal(migration.includes("DELETE FROM telegram_publications;"), false);
});
test("channel and group copy differ and each has one link", () => {
  const { parseTelegramFeed, telegramPublicationText } = loadPublisher(async () => {});
  const [item] = parseTelegramFeed(atom);
  const channel = telegramPublicationText(item, "channel"), group = telegramPublicationText(item, "group");
  assert.notEqual(channel, group);
  assert.equal(channel.split(articleUrl).length - 1, 1);
  assert.equal(group.split(articleUrl).length - 1, 1);
  assert.match(channel, /تازه در نویز/);
  assert.match(group, /گفت‌وگو/);
});
test("full article content is preferred over RSS summary and clipped into one distinct teaser per destination", () => {
  const { parseTelegramFeed, telegramPublicationText } = loadPublisher(async () => {});
  const body = "این متن اصلی مقاله است. ".repeat(18);
  const encoded = body.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  const feed = `<feed><entry><title>مقاله کامل</title><id>${articleUrl}</id><link rel="alternate" href="${articleUrl}"/><category term="article"/><summary>خلاصه کوتاه فید</summary><content type="html">&lt;p&gt;${encoded}&lt;/p&gt;</content></entry></feed>`;
  const [item] = parseTelegramFeed(feed);
  assert.match(item.excerpt, /متن اصلی مقاله/);
  assert.doesNotMatch(item.excerpt, /خلاصه کوتاه فید/);
  const channel = telegramPublicationText(item, "channel");
  const group = telegramPublicationText(item, "group");
  assert.notEqual(channel, group);
  for (const message of [channel, group]) {
    assert.ok(message.length <= 1024);
    assert.equal(message.split(articleUrl).length - 1, 1);
  }
  assert.match(group, /پرسش این پرونده/);
});
test("text-only publication sends one message with one link", async () => {
  const calls = [];
  const { sendTelegramPublication } = loadPublisher(async (url, options) => {
    calls.push({ url, payload: JSON.parse(options.body) });
    return new Response(JSON.stringify({ ok: true, result: { message_id: 7 } }), { status: 200 });
  });
  const result = await sendTelegramPublication({ TELEGRAM_BOT_TOKEN: "test" }, { id: "-1001", type: "channel" },
    { title: "عنوان", excerpt: "متن معرفی", url: articleUrl, image: "", kind: "article" });
  assert.equal(result.method, "sendMessage");
  assert.equal(calls.length, 1);
  assert.ok(calls[0].url.endsWith("/sendMessage"));
  assert.equal(calls[0].payload.text.split(articleUrl).length - 1, 1);
});
test("cover image is included in the same single post when caption fits", async () => {
  const calls = [];
  const { sendTelegramPublication } = loadPublisher(async (url, options) => {
    calls.push({ url, payload: JSON.parse(options.body) });
    return new Response(JSON.stringify({ ok: true, result: { message_id: 8 } }), { status: 200 });
  });
  const result = await sendTelegramPublication({ TELEGRAM_BOT_TOKEN: "test" }, { id: "-1001", type: "group" },
    { title: "عنوان", excerpt: "متن معرفی", url: articleUrl, image: "https://noysdc.ir/cover.webp", kind: "article" });
  assert.equal(result.method, "sendPhoto");
  assert.equal(calls.length, 1);
  assert.ok(calls[0].url.endsWith("/sendPhoto"));
  assert.ok(calls[0].payload.caption.length <= 1024);
});
test("real Telegram error is preserved when both photo and text delivery fail", async () => {
  let call = 0;
  const { sendTelegramPublication } = loadPublisher(async () => {
    call++;
    return new Response(JSON.stringify({ ok: false, description: call === 1 ? "not enough rights to send photos" : "bot was kicked from the group" }), { status: 403 });
  });
  await assert.rejects(sendTelegramPublication({ TELEGRAM_BOT_TOKEN: "test" }, { id: "-1001", type: "group" },
    { title: "عنوان", excerpt: "متن معرفی", url: articleUrl, image: "https://noysdc.ir/cover.webp", kind: "article" }),
    /bot was kicked from the group/);
  assert.equal(call, 2);
});

test("feed parser handles more than the former 40-entry cap", () => {
  const { parseTelegramFeed } = loadPublisher(async () => {});
  const entries = Array.from({ length: 45 }, (_, i) => {
    const url = `https://noysdc.ir/archive-${i}/`;
    return `<entry><title>مطلب ${i}</title><id>${url}</id><link rel="alternate" href="${url}"/><category term="article"/><summary>خلاصه</summary></entry>`;
  }).join("");
  assert.equal(parseTelegramFeed(`<feed>${entries}</feed>`).length, 45);
});
test("first-run and legacy podcast ledgers are baselined without suppressing future episodes", () => {
  const { telegramInitialQueueStatus } = loadPublisher(async () => {});
  assert.equal(telegramInitialQueueStatus({ kind: "article" }, false, false), "baseline");
  assert.equal(telegramInitialQueueStatus({ kind: "podcast" }, true, false), "baseline");
  assert.equal(telegramInitialQueueStatus({ kind: "podcast" }, true, true), "pending");
  assert.equal(telegramInitialQueueStatus({ kind: "article" }, true, false), "pending");
  assert.match(worker, /if \(manual && selectedItem && item\.key === selectedItem\.key\)/);
});
test("Telegram retries use exponential backoff and a five-attempt automatic ceiling", () => {
  const { telegramRetryDelaySeconds, TELEGRAM_MAX_ATTEMPTS } = loadPublisher(async () => {});
  assert.equal(TELEGRAM_MAX_ATTEMPTS, 5);
  assert.deepEqual([1, 2, 3, 4, 5].map(telegramRetryDelaySeconds), [900, 1800, 3600, 7200, 14400]);
  assert.match(worker, /row\.status === "failed" \|\| row\.status === "sending"/);
});
test("Telegram publication claim is atomic and reports a lost race", async () => {
  const calls = [];
  const db = changes => ({
    prepare(sql) {
      calls.push(sql);
      return { bind(...args) { calls.push(args); return { run: async () => ({ meta: { changes } }) }; } };
    }
  });
  const { claimTelegramPublication } = loadPublisher(async () => {});
  assert.equal(await claimTelegramPublication(db(1), "-1001", "entry-a", 1000, false), true);
  assert.equal(await claimTelegramPublication(db(0), "-1001", "entry-a", 1000, false), false);
  assert.match(calls[0], /UPDATE telegram_publications/);
  assert.match(calls[0], /status IN \('pending','failed'\)/);
  assert.match(calls[0], /updated_at<=\?/);
  assert.match(calls[0], /status='sent'/);
});

test("untracked podcast archive is baselined once while future episodes remain auto-publishable", () => {
  const { telegramInitialQueueStatus } = loadPublisher(async () => {});
  const episode = { kind: "podcast" }, article = { kind: "article" };
  assert.equal(telegramInitialQueueStatus(episode, true, false), "baseline");
  assert.equal(telegramInitialQueueStatus(episode, true, true), "pending");
  assert.equal(telegramInitialQueueStatus(article, true, false), "pending");
  assert.equal(telegramInitialQueueStatus(episode, false, false), "baseline");
  assert.equal(telegramInitialQueueStatus(episode, true, false, true), "pending");
});
test("retry-exhausted articles do not block the next daily slot", () => {
  const { isTelegramRetryExhaustedForAllDestinations } = loadPublisher(async () => {});
  assert.equal(isTelegramRetryExhaustedForAllDestinations([{ status: "failed", attempts: 5 }, { status: "failed", attempts: 5 }]), true);
  assert.equal(isTelegramRetryExhaustedForAllDestinations([{ status: "failed", attempts: 5 }, { status: "pending", attempts: 0 }]), false);
  assert.equal(isTelegramRetryExhaustedForAllDestinations([{ status: "baseline", attempts: 0 }, { status: "sent", attempts: 1 }]), true);
});
test("metadata-only feed parsing keeps the Atom summary without parsing full content", () => {
  const { parseTelegramFeed } = loadPublisher(async () => {});
  const [item] = parseTelegramFeed(atom, { metadataOnly: true });
  assert.equal(item.excerpt, "معرفی کوتاه پرونده.");
  assert.equal(item.image, "https://noysdc.ir/assets/story.webp");
});


test("ambiguous Telegram transport failure never falls back to a second send", async () => {
  let calls = 0;
  const { sendTelegramPublication } = loadPublisher(async () => {
    calls++;
    throw new Error("simulated network timeout");
  });
  await assert.rejects(
    sendTelegramPublication({ TELEGRAM_BOT_TOKEN: "test" }, { id: "-1001", type: "channel" },
      { title: "عنوان", excerpt: "متن", url: articleUrl, image: "https://noysdc.ir/cover.webp", kind: "article" }),
    error => error.deliveryUncertain === true
  );
  assert.equal(calls, 1);
});
test("Telegram rate limits preserve retry_after instead of attempting a second photo/text send", async () => {
  let calls = 0;
  const { sendTelegramPublication } = loadPublisher(async () => {
    calls++;
    return new Response(JSON.stringify({ ok: false, error_code: 429, description: "Too Many Requests", parameters: { retry_after: 37 } }), { status: 429 });
  });
  await assert.rejects(
    sendTelegramPublication({ TELEGRAM_BOT_TOKEN: "test" }, { id: "-1001", type: "channel" },
      { title: "عنوان", excerpt: "متن", url: articleUrl, image: "", kind: "article" }),
    error => error.retryAfter === 37
  );
  assert.equal(calls, 1);
});
test("scheduled D1 automations use the configured 15-minute, six-hour and daily Cron invocations", () => {
  const config = readFileSync(new URL("../wrangler.jsonc", import.meta.url), "utf8");
  for (const cron of ["*/15 * * * *", "0 0 * * *", "0 */6 * * *"]) assert.ok(config.includes(cron));
  assert.ok(worker.includes('cron === "0 0 * * *"'));
  assert.ok(worker.includes('cron === "0 */6 * * *"'));
  assert.ok(worker.includes('runTelegramPublisher(env)'));
  assert.ok(worker.includes('createSubstackAutoDraft(env)'));
  assert.ok(worker.includes('discoverNewDistributionContent(env)'));
  assert.ok(!worker.includes("Promise.all([telegramTask, substackTask, distributionTask])"));
});

test("publisher performs one bulk ledger read and batches new ledger rows", () => {
  const publisherStart = worker.indexOf("async function runTelegramPublisher");
  const publisherEnd = worker.indexOf("\\nconst MANAGED_AD_PLACEMENTS", publisherStart);
  const source = worker.slice(publisherStart, publisherEnd);
  assert.match(source, /SELECT destination_id,entry_key,status,updated_at,attempts/);
  assert.match(source, /AND entry_key IN/);
  assert.ok(source.includes("env.DB.batch(inserts.slice"));
  assert.doesNotMatch(source, /SELECT status,attempts,updated_at,entry_kind,poll_sent_at,sent_at,created_at FROM telegram_publications WHERE destination_id=\\?/);
});

test("D1 backup uses the authenticated Cloudflare export API and does not store dumps in the repository", () => {
  const backup = readFileSync(new URL("../backup.js", import.meta.url), "utf8");
  const worker = readFileSync(new URL("../worker.js", import.meta.url), "utf8");
  assert.match(backup, /CLOUDFLARE_API_TOKEN/);
  assert.match(backup, /output_format: "polling"/);
  assert.match(backup, /current_bookmark: payload\.bookmark/);
  assert.match(backup, /signed_url/);
  assert.match(backup, /expiresAt: Math.floor\(Date.now\(\) \/ 1000\) \+ 30 \* 60/);
  assert.match(backup, /payload\.expiresAt <= Math.floor\(Date.now\(\) \/ 1000\)/);
  assert.match(worker, /path === "\/admin\/api\/backup\/start"/);
  assert.match(worker, /path === "\/admin\/api\/backup\/poll"/);
  assert.doesNotMatch(backup, /NOYS_D1_BACKUP_PASSPHRASE/);
});
