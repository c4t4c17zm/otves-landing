/*
 * Отправка заявки с сайта.
 * Форма шлёт JSON на эндпоинт из js/config.js → leads.endpoint:
 * бот из папки bot/ или Cloudflare Worker из worker/. Токен Telegram в браузере не нужен.
 * Если адрес пустой, работает демо-режим: заявка выводится в консоль.
 */
(function () {
  'use strict';

  var cfg = (window.SITE_CONFIG && window.SITE_CONFIG.leads) || {};

  var TYPE_NAMES = {
    cosmetic: 'Косметический',
    capital: 'Капитальный',
    design: 'Дизайнерский',
    partial: 'Отдельные работы',
  };

  /** Текст заявки для демо-режима (на сервере сообщение собирается так же) */
  function describe(lead) {
    var lines = ['Новая заявка с сайта', '', 'Телефон: ' + lead.phone];
    if (lead.name) lines.push('Имя: ' + lead.name);
    if (lead.type) lines.push('Ремонт: ' + (TYPE_NAMES[lead.type] || lead.type));
    if (lead.area) lines.push('Площадь: ' + lead.area + ' м²');
    if (lead.comment) lines.push('Комментарий: ' + lead.comment);
    lines.push('');
    if (lead.utm) lines.push('Метки: ' + lead.utm);
    lines.push('Страница: ' + lead.page);
    return lines.join('\n');
  }

  function mode() {
    return cfg.endpoint ? 'endpoint' : 'demo';
  }

  function sendToEndpoint(lead) {
    var controller = typeof AbortController === 'function' ? new AbortController() : null;
    var timer = setTimeout(function () { if (controller) controller.abort(); }, 15000);

    return fetch(cfg.endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(lead),
      signal: controller ? controller.signal : undefined,
    })
      .then(function (res) {
        return res.json().catch(function () { return {}; }).then(function (data) {
          if (!res.ok || data.ok === false) {
            var err = new Error(data.error || 'HTTP ' + res.status);
            err.status = res.status;
            throw err;
          }
          return data;
        });
      })
      .finally(function () { clearTimeout(timer); });
  }

  function sendDemo(lead) {
    console.info('[Заявка, демо] не отправлена: укажите leads.endpoint в js/config.js\n\n' + describe(lead));
    return new Promise(function (resolve) { setTimeout(resolve, 700); });
  }

  /**
   * @param {{name?:string, phone:string, type?:string, area?:string, comment?:string, page:string, utm?:string}} lead
   * @returns {Promise}
   */
  function sendLead(lead) {
    return mode() === 'endpoint' ? sendToEndpoint(lead) : sendDemo(lead);
  }

  window.LeadSender = { send: sendLead, mode: mode };
})();
