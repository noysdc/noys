import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
const worker=readFileSync(new URL("../worker.js",import.meta.url),"utf8"),migration=readFileSync(new URL("../migrations/0018_website_live_chat.sql",import.meta.url),"utf8"),widget=readFileSync(new URL("../../../assets/js/noys-chat.js",import.meta.url),"utf8"),layout=readFileSync(new URL("../../../_layouts/default.html",import.meta.url),"utf8");
test("website chat uses isolated persistent session and message tables",()=>{for(const t of ["website_chat_sessions","website_chat_messages","website_chat_rate_limits"])assert.ok(migration.includes("CREATE TABLE IF NOT EXISTS "+t));assert.ok(worker.includes("async function websiteChatApi"));assert.ok(worker.includes("x-noys-chat-token"));});
test("Telegram messages identify NOYS, visitor name and signed reply target",()=>{assert.ok(worker.includes("NOYS WEBSITE CHAT"));assert.ok(worker.includes("👤 نام مخاطب: "));assert.ok(worker.includes("[noys-chat:"));assert.ok(worker.includes("handleTelegramWebsiteChatReply"));});
test("widget is globally loaded and remembers visitor session",()=>{assert.ok(layout.includes("noys-chat.html"));assert.ok(widget.includes("noys-website-chat-v1"));assert.ok(widget.includes("localStorage"));});
