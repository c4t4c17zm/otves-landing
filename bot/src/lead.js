/* Проверка заявки и текст сообщения для Telegram */

const TYPE_NAMES = {
  cosmetic: 'Косметический',
  capital: 'Капитальный',
  design: 'Дизайнерский',
  partial: 'Отдельные работы',
};

const escapeHtml = (value) =>
  String(value).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

const clip = (value, max) => String(value ?? '').trim().slice(0, max);

/**
 * Приводит сырые данные формы к безопасному виду.
 * @returns {{ ok: true, lead: object } | { ok: false, error: string, spam?: boolean }}
 */
export function parseLead(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return { ok: false, error: 'Ожидался JSON-объект' };
  }
  // Поле-ловушка: человек его не видит и не заполняет
  if (clip(raw.website, 200)) return { ok: false, error: 'spam', spam: true };

  const phone = clip(raw.phone, 32);
  if (phone.replace(/\D/g, '').length < 10) {
    return { ok: false, error: 'Укажите телефон' };
  }

  const type = clip(raw.type, 20);
  return {
    ok: true,
    lead: {
      phone,
      name: clip(raw.name, 80),
      type: TYPE_NAMES[type] ? type : '',
      area: clip(raw.area, 10).replace(/[^\d.,]/g, ''),
      comment: clip(raw.comment, 1000),
      page: clip(raw.page, 300),
      utm: clip(raw.utm, 300),
    },
  };
}

export function formatLead(lead) {
  const lines = ['<b>Новая заявка с сайта</b>', '', `<b>Телефон:</b> ${escapeHtml(lead.phone)}`];
  if (lead.name) lines.push(`<b>Имя:</b> ${escapeHtml(lead.name)}`);
  if (lead.type) lines.push(`<b>Ремонт:</b> ${TYPE_NAMES[lead.type]}`);
  if (lead.area) lines.push(`<b>Площадь:</b> ${escapeHtml(lead.area)} м²`);
  if (lead.comment) lines.push(`<b>Комментарий:</b> ${escapeHtml(lead.comment)}`);
  if (lead.utm || lead.page) lines.push('');
  if (lead.utm) lines.push(`<i>Метки:</i> ${escapeHtml(lead.utm)}`);
  if (lead.page) lines.push(`<i>Страница:</i> ${escapeHtml(lead.page)}`);
  return lines.join('\n');
}
