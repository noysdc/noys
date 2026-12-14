import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
const worker=readFileSync(new URL("../worker.js",import.meta.url),"utf8"),migration=readFileSync(new URL("../migrations/0018_website_live_chat.sql",import.meta.url),"utf8"),migration19=readFileSync(new URL("../migrations/0019_telegram_chat_reply_delete.sql",import.meta.url),"utf8"),widget=readFileSync(new URL("../../../assets/js/noys-chat.js",import.meta.url),"utf8"),layout=readFileSync(new URL("../../../_layouts/default.html",import.meta.url),"utf8");
test("website chat uses isolated persistent session and message tables",()=>{for(const t of ["website_chat_sessions","website_chat_messages","website_chat_rate_limits"])assert.ok(migration.includes("CREATE TABLE IF NOT EXISTS "+t));assert.ok(worker.includes("async function websiteChatApi"));assert.ok(worker.includes("x-noys-chat-token"));});
test("Telegram messages identify NOYS, visitor name and signed reply target",()=>{assert.ok(worker.includes("NOYS WEBSITE CHAT"));assert.ok(worker.includes("👤 نام مخاطب: "));assert.ok(worker.includes("[noys-chat:"));assert.ok(worker.includes("handleTelegramWebsiteChatReply"));assert.ok(worker.includes("DELETE")&&worker.includes("/api/v1/chat/session"));assert.ok(worker.includes("adminWebsiteChatApi")&&worker.includes("websiteChatAdminDashboard"));});
test("widget is globally loaded and remembers visitor session",()=>{assert.ok(layout.includes("noys-chat.html"));assert.ok(widget.includes("noys-website-chat-v1"));assert.ok(widget.includes("localStorage"));assert.ok(widget.includes("noys-chat-clear"));});

test("visitor deletion is routed and admin inbox reads and replies to the same D1 conversation",()=>{
 assert.ok(worker.includes('path === "/api/v1/chat/session"'));
 assert.ok(worker.includes('path==="/admin/api/chat/messages"&&request.method==="GET"'));
 assert.ok(worker.includes('path==="/admin/api/chat/reply"&&request.method==="POST"'));
 assert.ok(worker.includes("INSERT INTO website_chat_messages(session_id,sender,body,created_at) VALUES(?,'admin',?,?)"));
 assert.ok(worker.includes('SELECT id,sender,body,created_at FROM website_chat_messages WHERE session_id=? ORDER BY id ASC'));
 assert.ok(worker.includes("مشاهده گفتگو")&&worker.includes("ارسال پاسخ"));
});

test("Telegram admin can delete one Telegram-originated website chat reply without deleting other messages",()=>{
 assert.ok(migration19.includes("ADD COLUMN telegram_message_id INTEGER"));
 assert.ok(migration19.includes("idx_website_chat_messages_telegram_message_id"));
 assert.ok(worker.includes("telegram_message_id) VALUES(?,'admin',?,?,?,?)"));
 assert.ok(worker.includes("WHERE sender='admin' AND telegram_message_id=?"));
 assert.ok(worker.includes("DELETE FROM website_chat_messages WHERE id=? AND session_id=? AND sender='admin'"));
 assert.ok(worker.includes("/delete_chat_reply"));
 assert.ok(worker.includes("حذف_پاسخ"));
 assert.ok(worker.includes('if (command === "delete_chat_reply" || command === "حذف_پاسخ") return false;'));
 assert.ok(worker.includes("Number(m.message_id)"));
 assert.ok(worker.includes("برای حذفش، روی همین پیام Reply بزن و /delete_chat_reply را بفرست."));
});

test("Telegram website chat reply confirmation offers an inline delete button",()=>{
 assert.ok(worker.includes('text:"🗑 حذف این پاسخ از تاریخچه سایت"'));
 assert.ok(worker.includes('callback_data:"wc_del_id:"+Number(r.meta?.last_row_id)'));
 assert.ok(worker.includes('data.match(/^wc_del:(\\d+)$/)'));
 assert.ok(worker.includes('data.match(/^wc_del_id:(\\d+)$/)'));
 assert.ok(worker.includes("WHERE id=? AND sender='admin'"));
 assert.ok(worker.includes('DELETE FROM website_chat_messages WHERE id=? AND session_id=? AND sender=\'admin\''));
 assert.ok(worker.includes('editMessageReplyMarkup'));
});

test("visitor widget serializes message polling and deduplicates message IDs",()=>{
 assert.ok(widget.includes("loading:false,seen:new Set()"));
 assert.ok(widget.includes("if(s.loading||!s.token)return"));
 assert.ok(widget.includes("s.seen.has(id)"));
 assert.ok(widget.includes("s.seen.clear()"));
});
test("Telegram chat deletion uses a verified D1 row and reports callback failures",()=>{
 assert.ok(worker.includes("SELECT id FROM website_chat_messages WHERE telegram_update_id=? AND sender='admin'"));
 assert.ok(worker.includes("ORDER BY id DESC LIMIT 1"));
 assert.ok(worker.includes("NOYS Telegram website chat deletion failed"));
 assert.ok(worker.includes("NOYS admin chat page failed"));
});


test("visitor can delete only their own single website chat message",()=>{
 assert.ok(worker.includes('POST"&&url.pathname==="/api/v1/chat/messages/delete"'));
 assert.ok(worker.includes("DELETE FROM website_chat_messages WHERE id=? AND session_id=? AND sender='visitor'"));
 assert.ok(widget.includes("/messages/delete"));
 assert.ok(widget.includes("حذف پیام"));
});
test("visitor chat keeps the full-history deletion control",()=>{
 assert.ok(widget.includes("'حذف تاریخچه'"));
 assert.ok(widget.includes("api('/session',{method:'DELETE'})"));
});


test("admin chat dashboard is exposed outside the comments module and refresh reconciles deleted messages",()=>{
 assert.ok(worker.includes("handleCommentsRequest.websiteChatAdminDashboard = websiteChatAdminDashboard"));
 assert.ok(worker.includes("handleCommentsRequest.websiteChatAdminDashboard()"));
 assert.ok(worker.includes("function drawMessages(messages,reset){const atBottom=thread.scrollHeight-thread.scrollTop-thread.clientHeight<48;thread.replaceChildren();lastMessage=0;"));
});
test("Telegram text deletion accepts both the original reply and the bot confirmation reference",()=>{
 assert.ok(worker.includes("[noys-chat-reply:"));
 assert.ok(worker.includes("confirmationRef?await env.DB.prepare"));
 assert.ok(worker.includes("telegram_message_id=?"));
});


test("visitor chat sync removes messages deleted from the shared history",()=>{
 assert.ok(worker.includes('url.searchParams.get("sync")==="1"'));
 assert.ok(worker.includes('ORDER BY id DESC LIMIT 100'));
 assert.ok(widget.includes("api('/messages?sync=1'"));
 assert.ok(widget.includes("s.seen.delete(id)"));
});


test("chat widget cache version advances with deletion sync behavior",()=>{
 assert.ok(include.includes("v=20261214-10"));
});
