import test from "node:test";
import assert from "node:assert/strict";
import { publicationCalendarDashboard } from "../calendar.js";

test("publication calendar includes read-only discovery diagnostics", () => {
  const page = publicationCalendarDashboard((title, subtitle, content, script) => ({
    title, subtitle, content, script
  }));

  assert.match(page.title, /تقویم انتشار/);
  assert.match(page.content, /calendar-discovery-metrics/);
  assert.match(page.content, /discovery-articles/);
  assert.match(page.content, /discovery-podcasts/);
  assert.match(page.content, /discovery-series/);
  assert.match(page.content, /discovery-baseline/);
  assert.match(page.content, /discovery-queued/);
  assert.match(page.script, /\/admin\/api\/distribution\/status/);
  assert.match(page.script, /function renderDiscovery/);
  assert.match(page.script, /آخرین اجرای موفق کشف/);
  assert.match(page.script, /بیش از ۳۰ دقیقه قبل/);
});

test("calendar keeps archive-baseline and manual scheduling safeguards visible", () => {
  const page = publicationCalendarDashboard((title, subtitle, content, script) => ({
    title, subtitle, content, script
  }));

  assert.match(page.script, /آرشیو مبنا/);
  assert.match(page.script, /خودکار بازنشر نمی‌شوند/);
  assert.match(page.content, /\/admin\/queue\//);
  assert.match(page.content, /\/admin\/publishing\//);
});

test("publication calendar renders and groups dates using the Persian Solar Hijri calendar", () => {
  const page = publicationCalendarDashboard((title, subtitle, content, script) => ({
    title, subtitle, content, script
  }));

  assert.match(page.script, /u-ca-persian/);
  assert.match(page.script, /function jalaliToEpoch/);
  assert.match(page.script, /getJalaliParts/);
  assert.match(page.script, /jalaliMonthDays/);
  assert.doesNotMatch(page.script, /fa-IR-u-ca-gregory/);
});
