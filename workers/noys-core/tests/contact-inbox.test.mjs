import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const worker = readFileSync(new URL("../worker.js", import.meta.url), "utf8");
const contactPage = readFileSync(new URL("../../../contact.md", import.meta.url), "utf8");
const migration = readFileSync(new URL("../migrations/0009_contact_inbox_upgrade.sql", import.meta.url), "utf8");

test("unified contact form exposes all request types and dynamic topic selection", () => {
  for (const type of ["topic_suggestion", "article_error", "documentary_tip", "collaboration", "general_contact"]) {
    assert.ok(contactPage.includes(type), "missing request type " + type);
    assert.ok(worker.includes(type), "worker does not recognize " + type);
  }
  assert.ok(contactPage.includes('id="contactTopic"'));
  assert.ok(contactPage.includes("topicOptions"));
});

test("contact request storage preserves existing data and supports the four inbox states", () => {
  for (const status of ["pending", "in_progress", "answered", "archived"]) assert.ok(migration.includes("'" + status + "'"));
  assert.ok(migration.includes("FROM contact_requests_legacy"));
  assert.ok(migration.includes("metadata_json"));
  assert.ok(migration.includes("admin_note"));
});

test("admin and Telegram share the same inbox state transitions", () => {
  for (const status of ["in_progress", "answered", "archived"]) assert.ok(worker.includes(status));
  assert.ok(worker.includes('command === "feedback" || command === "inbox"'));
  assert.ok(worker.includes("/admin/api/requests"));
  assert.ok(worker.includes("UPDATE contact_requests SET status=?"));
  assert.ok(worker.includes('"/inbox — صندوق درخواست‌ها'));
  assert.ok(worker.includes('command === "note"'));
  assert.ok(worker.includes('request_type=?'));
  assert.ok(worker.includes("const TELEGRAM_CONTACT_TYPES ="));
  assert.ok(worker.includes("TELEGRAM_CONTACT_TYPES[arg]"));
  assert.ok(worker.indexOf("const TELEGRAM_CONTACT_TYPES =") < worker.indexOf("async function handleTelegramCommand("), "Telegram request type labels must be defined in handler scope");
  assert.ok(worker.includes('const conditions = [], values = []'));
  assert.ok(worker.includes('if (values.length) query = query.bind(...values)'));
  assert.ok(worker.includes('type:'));
});

test("comments and inbox admin routes reuse the canonical dashboard session validator", () => {
  const start = worker.indexOf("async function isAdmin(request, env) {");
  const end = worker.indexOf("\\n}", start);
  assert.ok(start >= 0 && end > start, "isAdmin helper must exist");
  const helper = worker.slice(start, end + 2);
  assert.match(helper, /currentSession\\(request, env\\)/);
  assert.doesNotMatch(helper, /hash\\(token\\)|SELECT token_hash FROM admin_sessions/);
  assert.ok(worker.includes('if (path === "/admin/comments" || path === "/admin/comments/")'));
  assert.ok(worker.includes('if (path === "/admin/requests" || path === "/admin/requests/")'));
});
