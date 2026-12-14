import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

const worker = readFileSync(new URL("../worker.js", import.meta.url), "utf8");
const fn = name => {
  const start = worker.search(new RegExp("^(async )?function " + name + "\\(", "m"));
  assert.ok(start >= 0, name);
  return worker.slice(start, worker.indexOf("\n}\n", start) + 3);
};
const offset = worker.match(/^const TELEGRAM_TEHRAN_OFFSET_SECONDS = \d+;/m)[0];

test("arithmetic slot finder matches the Intl-based publishing window", () => {
  const api = vm.runInNewContext(
    [offset, fn("nextTelegramArticleSlot"), fn("isTelegramArticleScheduleDay"), fn("isTelegramArticleScheduleWindow"),
      "({ nextTelegramArticleSlot, isTelegramArticleScheduleWindow })"].join("\n"));
  const from = Date.parse("2026-12-01T00:00:00Z") / 1000;
  const to = from + 40 * 86400;
  // Reference: every eligible five-minute slot according to the publisher's own window check.
  const slots = [];
  for (let t = from; t <= to + 14 * 86400; t += 300) {
    if (api.isTelegramArticleScheduleWindow(new Date(t * 1000))) slots.push(t);
  }
  let index = 0;
  for (let t = from; t < to; t += 137) {
    while (slots[index] <= t) index++;
    assert.equal(api.nextTelegramArticleSlot(t), slots[index], "after " + t);
  }
});

test("metadata-only feed parsing keeps the publisher's keys, URLs and kinds", () => {
  const start = worker.indexOf("function telegramFeedDecode");
  const end = worker.indexOf("\n}\n", worker.indexOf("function parseTelegramFeed")) + 3;
  const parse = vm.runInNewContext(worker.slice(start, end) + ";parseTelegramFeed", { ORIGIN: "https://noysdc.ir", URL });
  const xml = ["article", "podcast"].map(kind => `<entry><title>${kind}</title><id>https://noysdc.ir/${kind}/</id>
<link rel="alternate" href="https://noysdc.ir/${kind}/"/><category term="${kind}"/><content type="html">&lt;p&gt;x&lt;/p&gt;</content></entry>`).join("");
  const pick = items => JSON.stringify(items.map(({ key, url, title, kind }) => ({ key, url, title, kind })));
  assert.equal(pick(parse(xml, { metadataOnly: true })), pick(parse(xml)));
});


test("Telegram destination IDs are trimmed before they can split the D1 ledger", () => {
  const start = worker.indexOf("function normalizeTelegramDestinationId");
  const end = worker.indexOf("\n}", start) + 2;
  assert.ok(start >= 0 && end > start);
  const normalize = vm.runInNewContext(worker.slice(start, end) + ";normalizeTelegramDestinationId");
  assert.equal(normalize(" -1005754922105"), "-1005754922105");
  assert.equal(normalize("-1005754922105 "), "-1005754922105");
  assert.equal(normalize("  "), "");
});

test("Telegram queue preview builds one shared forecast from all configured destination ledgers", () => {
  const start = worker.indexOf("async function adminTelegramQueue");
  const end = worker.indexOf("\nasync function ", start + 10);
  const source = worker.slice(start, end > start ? end : undefined);
  assert.ok(source.includes("WHERE destination_id IN (${placeholders})"));
  assert.match(source, /destination_type: destinations\\.length > 1 \? "both"/);
  assert.match(source, /destination_statuses:/);
  assert.doesNotMatch(source, /for \\(const destination of destinations\\) \\{/);
});

test("Telegram queue labels both destinations instead of mislabeling them as group", () => {
  const start = worker.indexOf("function telegramQueueDestinationLabel");
  const end = worker.indexOf("\n}", start) + 2;
  assert.ok(start >= 0 && end > start);
  const label = vm.runInNewContext(worker.slice(start, end) + ";telegramQueueDestinationLabel");
  assert.equal(label("channel"), "کانال");
  assert.equal(label("group"), "گروه");
  assert.equal(label("both"), "کانال و گروه");
  const dashboardStart = worker.indexOf("function telegramQueueDashboard");
  const dashboardEnd = worker.indexOf("\nfunction ", dashboardStart + 10);
  const dashboard = worker.slice(dashboardStart, dashboardEnd);
  assert.equal((dashboard.match(/telegramQueueDestinationLabel\(item\.destination_type\)/g) || []).length, 2);
  assert.ok(dashboard.includes('pending:"نوبت پیش‌بینی‌شده"'));
  assert.ok(dashboard.includes("upcomingLabels[item.status]||item.status"));
});
