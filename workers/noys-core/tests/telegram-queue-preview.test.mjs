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

test("arithmetic slot finder returns the shared daily batch start and skips past recovery", () => {
  const api = vm.runInNewContext(
    [offset, fn("nextTelegramArticleSlot")].join("\n") + "\n({ nextTelegramArticleSlot })");
  const afterTuesday = Date.parse("2026-12-08T14:32:00Z") / 1000;
  const first = api.nextTelegramArticleSlot(afterTuesday);
  assert.equal(new Date(first * 1000).toISOString(), "2026-12-09T14:30:00.000Z");
  const second = api.nextTelegramArticleSlot(first);
  assert.equal(second, first, "the two articles share one 18:00 batch");
  const afterWednesdayRecovery = Date.parse("2026-12-09T15:00:01Z") / 1000;
  assert.equal(
    new Date(api.nextTelegramArticleSlot(afterWednesdayRecovery) * 1000).toISOString(),
    "2026-12-12T14:30:00.000Z",
    "after the 18:30 recovery boundary, the next batch is Saturday 18:00"
  );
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
  assert.match(source, /destination_type: destinations\.length > 1 \? "both"/);
  assert.match(source, /destination_statuses:/);
  assert.doesNotMatch(source, /for \(const destination of destinations \{/);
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
