/* Telegram-бот на grammY: команды и отправка заявок администратору */
import { Bot, GrammyError, HttpError } from 'grammy';
import { config } from './config.js';
import { formatLead } from './lead.js';

export const bot = new Bot(config.botToken, {
  client: config.apiRoot ? { apiRoot: config.apiRoot } : undefined,
});

const isAdminChat = (ctx) => String(ctx.chat?.id) === String(config.adminChatId);

bot.command('start', async (ctx) => {
  if (isAdminChat(ctx)) {
    await ctx.reply(
      'Бот работает. Заявки с сайта «Отвес» будут приходить в этот чат.\n\n' +
        '/id — показать chat_id\n/ping — проверить, что бот на связи'
    );
    return;
  }
  await ctx.reply(
    'Здравствуйте! Это бот ремонтной мастерской «Отвес».\n\n' +
      'Чтобы рассчитать смету, оставьте заявку на сайте или позвоните: +7 900 000-00-00. ' +
      'Перезваниваем в течение 15 минут в рабочее время, пн–сб с 9:00 до 20:00.'
  );
});

// Помогает узнать chat_id при настройке: напишите /id боту или в группе с ботом
bot.command('id', (ctx) => ctx.reply(`chat_id этого чата: ${ctx.chat.id}`));

bot.command('ping', (ctx) => ctx.reply('На связи'));

bot.catch((err) => {
  const e = err.error;
  if (e instanceof GrammyError) console.error('Ошибка Telegram API:', e.description);
  else if (e instanceof HttpError) console.error('Нет связи с Telegram:', e);
  else console.error('Ошибка в обработчике:', e);
});

/** Отправить заявку администратору. Бросает ошибку, если Telegram её не принял. */
export async function sendLeadToAdmin(lead) {
  await bot.api.sendMessage(config.adminChatId, formatLead(lead), {
    parse_mode: 'HTML',
    link_preview_options: { is_disabled: true },
  });
}
