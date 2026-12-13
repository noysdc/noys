-- Link Telegram-originated admin replies to their Telegram message IDs for targeted deletion.
ALTER TABLE website_chat_messages ADD COLUMN telegram_message_id INTEGER;
CREATE UNIQUE INDEX IF NOT EXISTS idx_website_chat_messages_telegram_message_id
 ON website_chat_messages(telegram_message_id) WHERE telegram_message_id IS NOT NULL;
