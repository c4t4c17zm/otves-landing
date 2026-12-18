/* Точка входа: запускает бота (long polling) и HTTP-эндпоинт для заявок */
import { config } from './config.js';
import { bot } from './bot.js';
import { createServer } from './server.js';

const server = createServer();
server.listen(config.port, config.host, () => {
  console.log(`Эндпоинт заявок: http://${config.host}:${config.port}/lead`);
  if (!config.allowedOrigins.length) {
    console.warn('ALLOWED_ORIGINS не задан: заявки принимаются с любого сайта. Для продакшена укажите адрес лендинга.');
  }
});

await bot.api.setMyCommands([
  { command: 'start', description: 'О боте' },
  { command: 'id', description: 'Показать chat_id' },
]).catch((e) => console.warn('Не удалось задать меню команд:', e.description || e.message));

bot
  .start({
    drop_pending_updates: true,
    onStart: (me) => console.log(`Бот @${me.username} запущен`),
  })
  .catch((err) => {
    // Например, неверный токен или бот уже запущен в другом месте (409 Conflict).
    // Выходим с ошибкой, systemd или pm2 перезапустят процесс.
    console.error('Бот остановился с ошибкой:', err.description || err.message);
    process.exit(1);
  });

let stopping = false;
async function shutdown(signal) {
  if (stopping) return;
  stopping = true;
  console.log(`${signal}: останавливаемся`);
  server.close();
  try {
    await bot.stop();
  } catch (err) {
    console.warn('Telegram недоступен при остановке:', err.message);
  }
  process.exit(0);
}
process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
