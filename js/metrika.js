/*
 * Яндекс Метрика: подключение счётчика и отправка целей.
 *
 * Цели, которые отправляет сайт (их нужно создать в интерфейсе Метрики
 * как цели типа «JavaScript-событие» с тем же идентификатором):
 *
 *   form_submit      — заявка успешно отправлена
 *   form_error       — заявка не ушла (ошибка сети или Telegram)
 *   cta_click        — клик по кнопке заявки (шапка, первый экран, нижняя панель)
 *   phone_click      — клик по номеру телефона
 *   calc_cta         — кнопка «Получить точную смету» в калькуляторе
 *   package_select   — выбор пакета ремонта в блоке цен
 *   gallery_open     — открытие работы в галерее
 *
 * Параметр place уходит в параметры визита, чтобы видеть, какая именно кнопка сработала.
 */
(function () {
  'use strict';

  var cfg = (window.SITE_CONFIG && window.SITE_CONFIG.metrika) || {};
  var id = Number(cfg.counterId) || null;

  if (id) {
    // Официальный код счётчика Метрики
    (function (m, e, t, r, i, k, a) {
      m[i] = m[i] || function () { (m[i].a = m[i].a || []).push(arguments); };
      m[i].l = 1 * new Date();
      for (var j = 0; j < document.scripts.length; j++) {
        if (document.scripts[j].src === r) return;
      }
      k = e.createElement(t); a = e.getElementsByTagName(t)[0];
      k.async = 1; k.src = r; a.parentNode.insertBefore(k, a);
    })(window, document, 'script', 'https://mc.yandex.ru/metrika/tag.js', 'ym');

    window.ym(id, 'init', {
      clickmap: true,
      trackLinks: true,
      accurateTrackBounce: true,
      webvisor: Boolean(cfg.webvisor),
    });
  }

  /**
   * Отправить цель. Без номера счётчика пишет в консоль, чтобы цели можно было проверить локально.
   * @param {string} name — идентификатор цели
   * @param {object} [params] — параметры визита, например { place: 'hero' }
   */
  function goal(name, params) {
    if (id && typeof window.ym === 'function') {
      window.ym(id, 'reachGoal', name, params || {});
    } else {
      console.info('[Метрика, демо] цель:', name, params || '');
    }
  }

  // Клики по любым элементам с data-goal="имя_цели" (и необязательным data-goal-place)
  document.addEventListener('click', function (event) {
    var el = event.target.closest('[data-goal]');
    if (!el) return;
    var place = el.getAttribute('data-goal-place');
    goal(el.getAttribute('data-goal'), place ? { place: place } : undefined);
  });

  window.Analytics = { goal: goal };
})();
