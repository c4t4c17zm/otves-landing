/*
 * Прокси для формы заявки: Cloudflare Worker.
 * Токен бота хранится в секретах воркера и не попадает в браузер.
 *
 * Как развернуть (подробно в README, раздел «Безопасный вариант через прокси»):
 *   1. dash.cloudflare.com → Workers & Pages → Create → Worker, вставить этот код
 *   2. Settings → Variables and Secrets:
 *        BOT_TOKEN       (Secret) — токен от @BotFather
 *        CHAT_ID         (Secret) — id чата для заявок
 *        ALLOWED_ORIGIN  (Text)   — адрес сайта, например https://username.github.io
 *   3. Адрес воркера вписать в js/config.js → leads.endpoint
 *
 * Это запасной вариант для тех, у кого нет VPS. Основной — бот из папки bot/.
 */

const TYPE_NAMES = {
  cosmetic: 'Косметический',
  capital: 'Капитальный',
  design: 'Дизайнерский',
  partial: 'Отдельные работы',
};

const escapeHtml = (value) =>
  String(value).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

const clip = (value, max) => String(value || '').trim().slice(0, max);

export default {
  async fetch(request, env) {
    const origin = request.headers.get('Origin') || '';
    const allowed = env.ALLOWED_ORIGIN || '';
    const cors = {
      'Access-Control-Allow-Origin': allowed,
      'Access-Control-Allow-Methods': 'POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
      'Vary': 'Origin',
    };

    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
    if (request.method !== 'POST') return new Response('Method not allowed', { status: 405, headers: cors });
    if (allowed && origin !== allowed) return new Response('Forbidden', { status: 403, headers: cors });

    let lead;
    try {
      lead = await request.json();
    } catch {
      return new Response('Bad JSON', { status: 400, headers: cors });
    }

    const phone = clip(lead.phone, 32);
    if (phone.replace(/\D/g, '').length < 10) {
      return new Response('Phone required', { status: 422, headers: cors });
    }

    const lines = ['<b>Новая заявка с сайта</b>', '', `<b>Телефон:</b> ${escapeHtml(phone)}`];
    const name = clip(lead.name, 80);
    const type = clip(lead.type, 20);
    const area = clip(lead.area, 10);
    const comment = clip(lead.comment, 1000);
    if (name) lines.push(`<b>Имя:</b> ${escapeHtml(name)}`);
    if (type) lines.push(`<b>Ремонт:</b> ${escapeHtml(TYPE_NAMES[type] || type)}`);
    if (area) lines.push(`<b>Площадь:</b> ${escapeHtml(area)} м²`);
    if (comment) lines.push(`<b>Комментарий:</b> ${escapeHtml(comment)}`);
    lines.push('');
    if (lead.utm) lines.push(`<i>Метки:</i> ${escapeHtml(clip(lead.utm, 300))}`);
    if (lead.page) lines.push(`<i>Страница:</i> ${escapeHtml(clip(lead.page, 300))}`);

    const tg = await fetch(`https://api.telegram.org/bot${env.BOT_TOKEN}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chat_id: env.CHAT_ID,
        text: lines.join('\n'),
        parse_mode: 'HTML',
        disable_web_page_preview: true,
      }),
    });

    const data = await tg.json().catch(() => ({}));
    if (!data.ok) return new Response('Telegram error', { status: 502, headers: cors });
    return new Response(JSON.stringify({ ok: true }), {
      status: 200,
      headers: { ...cors, 'Content-Type': 'application/json' },
    });
  },
};
