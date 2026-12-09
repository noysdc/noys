import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const source = readFileSync(new URL("../worker.js", import.meta.url), "utf8");

test("admin HTML advertises an installable PWA and iOS home-screen icon", () => {
  assert.ok(source.includes('rel="manifest" href="/admin/manifest.webmanifest"'));
  assert.ok(source.includes('rel="apple-touch-icon" href="/admin/pwa/apple-touch-icon.png"'));
  assert.ok(source.includes('name="apple-mobile-web-app-capable" content="yes"'));
  assert.ok(source.includes('navigator.serviceWorker.register("/admin/pwa-sw.js",{scope:"/admin/"})'));
});

test("PWA manifest is scoped only to the private admin application", () => {
  assert.ok(source.includes('path === "/admin/manifest.webmanifest"'));
  assert.ok(source.includes('start_url: "/admin/"'));
  assert.ok(source.includes('scope: "/admin/"'));
  assert.ok(source.includes('display: "standalone"'));
  assert.ok(source.includes('src: "/admin/pwa/icon-maskable-512.png"'));
});

test("PWA metadata and icons are served before the authenticated admin gate", () => {
  const router = source.slice(source.indexOf("async fetch(request"), source.indexOf("async fetch(request") + 12000);
  const pwaRoute = router.indexOf('path === "/admin/manifest.webmanifest"');
  const adminGate = router.indexOf('if (!env.DB || !env.ADMIN_PIN || !env.RATE_LIMIT_SECRET)');
  assert.ok(pwaRoute >= 0 && adminGate > pwaRoute, "public install metadata must be reachable before login checks");
  assert.ok(source.includes('"service-worker-allowed": "/admin/"'));
});

test("admin PWA service worker is network-only and never caches private admin data", () => {
  assert.ok(source.includes('event.respondWith(fetch(event.request))'));
  assert.ok(!source.includes('caches.open("noys-admin'));
  assert.ok(source.includes('"cache-control": "no-store"'));
});
