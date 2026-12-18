/*
 * Настройки из переменных окружения (файл .env рядом с package.json).
 * Пример всех переменных — .env.example.
 */
import 'dotenv/config';

const required = ['BOT_TOKEN', 'ADMIN_CHAT_ID'];
const missing = required.filter((name) => !process.env[name]);
if (missing.length) {
  console.error(
    `Не заданы переменные: ${missing.join(', ')}.\n` +
      'Скопируйте .env.example в .env и заполните его (инструкция в README, раздел «Заявки в Telegram»).'
  );
  process.exit(1);
}

const list = (value) =>
  String(value || '')
    .split(',')
    .map((s) => s.trim().replace(/\/$/, ''))
    .filter(Boolean);

export const config = {
  botToken: process.env.BOT_TOKEN,
  adminChatId: process.env.ADMIN_CHAT_ID,
  allowedOrigins: list(process.env.ALLOWED_ORIGINS),
  host: process.env.HOST || '127.0.0.1',
  port: Number(process.env.PORT) || 3000,
  // За nginx берём IP клиента из X-Real-IP; без прокси этот заголовок может подделать кто угодно
  trustProxy: process.env.TRUST_PROXY === '1',
  rateLimit: {
    max: Number(process.env.RATE_LIMIT_MAX) || 5,
    windowMs: (Number(process.env.RATE_LIMIT_WINDOW_MIN) || 10) * 60 * 1000,
  },
  // Только для локальных тестов с поддельным Telegram API
  apiRoot: process.env.TELEGRAM_API_ROOT || undefined,
};
