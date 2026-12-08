import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const worker = readFileSync(new URL("../worker.js", import.meta.url), "utf8");
const migration = readFileSync(new URL("../migrations/0015_ad_campaign_manager.sql", import.meta.url), "utf8");
const placementMigration = readFileSync(new URL("../migrations/0016_ad_placement_scheduling.sql", import.meta.url), "utf8");
const managerScript = readFileSync(new URL("../../../assets/js/noys-ad-manager.js", import.meta.url), "utf8");
const slotInclude = readFileSync(new URL("../../../_includes/ad-slot.html", import.meta.url), "utf8");
const podcastLayout = readFileSync(new URL("../../../_layouts/podcast-post.html", import.meta.url), "utf8");

test("ad campaign management adds all seven placement definitions without deleting legacy analytics identifiers", () => {
  for (const id of ["homepage-feed", "article-middle", "article-after", "podcast-directory", "podcast-page", "case-page", "footer-banner"]) {
    assert.ok(worker.includes('id:"' + id + '"' ), "missing managed placement " + id);
    assert.ok((migration + placementMigration).includes("'" + id + "'"), "migration does not accept " + id);
  }
});

test("campaign manager API is protected by the existing admin session gate", () => {
  assert.ok(worker.includes('path.startsWith("/admin/api/ads/")'));
  const gate = worker.indexOf("const session = await currentSession(request, env)");
  const route = worker.indexOf('path.startsWith("/admin/api/ads/")');
  assert.ok(gate >= 0 && route > gate, "campaign APIs must be routed after session validation");
  assert.ok(worker.includes('if(!originIsValid(request))return json({error:"درخواست نامعتبر است."},403)'));
});

test("campaign records support scheduling, priority, caps, placement media, and audit history", () => {
  for (const field of ["start_date", "end_date", "priority", "total_impression_cap", "daily_impression_cap"]) {
    assert.ok(migration.includes(field));
    assert.ok(worker.includes(field));
  }
  assert.ok(placementMigration.includes("start_date TEXT"));
  assert.ok(placementMigration.includes("end_date TEXT"));
  assert.ok(worker.includes('path==="/admin/api/ads/placements"'));
  assert.ok(worker.includes("data-place-start") && worker.includes("data-place-toggle"));
  assert.ok(worker.includes("p.start_date IS NULL OR p.start_date<=?"));
  assert.ok(worker.includes("p.end_date IS NULL OR p.end_date>=?"));
  assert.ok(podcastLayout.includes('slot="podcast-page"'));
  for (const table of ["ad_campaigns", "ad_campaign_placements", "ad_assets", "ad_campaign_audit"]) {
    assert.ok(migration.includes("CREATE TABLE IF NOT EXISTS " + table));
  }
  assert.ok(worker.includes("AD_IMAGE_TYPES"));
  assert.ok(worker.includes("readLimitedJson(request,6500000)"));
  assert.ok(worker.includes("650000"));
});

test("campaign date validation accepts real dates and rejects malformed or impossible dates", () => {
  const start = worker.indexOf("function validAdDate(v){");
  const end = worker.indexOf("\nasync function readAdCampaign", start);
  assert.ok(start >= 0 && end > start, "campaign date validator must exist");
  const validAdDate = new Function("return (" + worker.slice(start, end) + ")")();
  assert.equal(validAdDate("2026-12-08"), true);
  assert.equal(validAdDate("2026-02-29"), false);
  assert.equal(validAdDate("2026-99-88"), false);
  assert.equal(validAdDate("08-12-2026"), false);
  assert.equal(validAdDate(""), true);
});

test("current PersianPod campaign is imported without touching existing event analytics", () => {
  assert.ok(migration.includes("'persianpod-intro'"));
  assert.ok(migration.includes("INSERT OR IGNORE INTO ad_campaigns"));
  assert.ok(migration.includes("INSERT OR IGNORE INTO ad_campaign_placements"));
  assert.ok(!migration.includes("DELETE FROM events"));
  assert.ok(!migration.includes("DROP TABLE events"));
});

test("public placement delivery is read-only and the static slot retains a fallback", () => {
  assert.ok(worker.includes('path==="/api/v1/ads/placement"'));
  assert.ok(worker.includes('path.startsWith("/api/v1/ads/assets/")'));
  assert.ok(managerScript.includes("Keep the existing static campaign visible"));
  assert.ok(slotInclude.includes("noys-ad-manager.js"));
});
