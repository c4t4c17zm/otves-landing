/*
 * Интерактив страницы: меню, калькулятор, галерея, нижняя панель, форма заявки.
 * Зависит от js/metrika.js (window.Analytics) и js/telegram.js (window.LeadSender).
 */
(function () {
  'use strict';

  var goal = function (name, params) {
    if (window.Analytics) window.Analytics.goal(name, params);
  };

  var $ = function (sel, root) { return (root || document).querySelector(sel); };
  var $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };

  var formatNumber = function (n) {
    // Узкий неразрывный пробел между разрядами: 529 200
    return Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '\u202F');
  };

  var plural = function (n, one, few, many) {
    var mod10 = n % 10, mod100 = n % 100;
    if (mod10 === 1 && mod100 !== 11) return one;
    if (mod10 >= 2 && mod10 <= 4 && (mod100 < 10 || mod100 >= 20)) return few;
    return many;
  };

  /* ---------- Шапка и меню ---------- */
  var header = $('[data-header]');
  var nav = $('#nav');
  var menuBtn = $('[data-menu-btn]');

  var onScroll = function () {
    header.classList.toggle('is-scrolled', window.scrollY > 8);
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  var setMenu = function (open) {
    nav.classList.toggle('is-open', open);
    menuBtn.setAttribute('aria-expanded', String(open));
    $('use', menuBtn).setAttribute('href', open ? '#i-x' : '#i-menu');
  };

  menuBtn.addEventListener('click', function () {
    setMenu(menuBtn.getAttribute('aria-expanded') !== 'true');
  });
  nav.addEventListener('click', function (e) {
    if (e.target.closest('a')) setMenu(false);
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && nav.classList.contains('is-open')) {
      setMenu(false);
      menuBtn.focus();
    }
  });
  window.matchMedia('(min-width: 1024px)').addEventListener('change', function () { setMenu(false); });

  /* ---------- Калькулятор ---------- */
  var calc = $('#calc');
  var range = $('#calc-area');
  var areaNum = $('#calc-area-num');
  var sumEl = $('[data-calc-sum]');
  var timeEl = $('[data-calc-time]');
  var MIN = Number(range.min), MAX = Number(range.max);

  var clampArea = function (v) {
    v = Math.round(Number(v));
    if (!isFinite(v)) return MIN;
    return Math.min(MAX, Math.max(MIN, v));
  };

  var updateCalc = function () {
    var type = $('input[name="type"]:checked', calc);
    var area = clampArea(range.value);
    var rate = Number(type.dataset.rate);
    var speed = Number(type.dataset.speed); // м² в неделю для одной бригады
    var weeks = Math.max(2, Math.ceil(area / speed));

    sumEl.textContent = formatNumber(area * rate) + '\u00A0₽';
    timeEl.textContent = weeks + '\u00A0' + plural(weeks, 'неделя', 'недели', 'недель');
    range.style.setProperty('--p', ((area - MIN) / (MAX - MIN) * 100) + '%');
  };

  range.addEventListener('input', function () {
    areaNum.value = range.value;
    updateCalc();
  });
  areaNum.addEventListener('input', function () {
    if (areaNum.value === '') return;
    range.value = clampArea(areaNum.value);
    updateCalc();
  });
  areaNum.addEventListener('change', function () {
    areaNum.value = clampArea(areaNum.value);
    range.value = areaNum.value;
    updateCalc();
  });
  $$('input[name="type"]', calc).forEach(function (r) { r.addEventListener('change', updateCalc); });
  updateCalc();

  /* ---------- Переход к форме с подставленными данными ---------- */
  var form = $('[data-request-form]');
  var requestSection = $('#request');

  var goToForm = function (data) {
    if (data.type) form.elements.type.value = data.type;
    if (data.area) form.elements.area.value = data.area;
    requestSection.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    setTimeout(function () { form.elements.phone.focus({ preventScroll: true }); }, 500);
  };

  calc.addEventListener('submit', function (e) {
    e.preventDefault();
    goToForm({
      type: $('input[name="type"]:checked', calc).value,
      area: clampArea(range.value),
    });
  });

  $$('[data-package]').forEach(function (link) {
    link.addEventListener('click', function (e) {
      e.preventDefault();
      goToForm({ type: link.dataset.package });
    });
  });

  /* ---------- Галерея: фильтр ---------- */
  var gallery = $('[data-gallery]');
  var items = $$('.work', gallery);
  var chips = $$('[data-filter]');

  chips.forEach(function (chip) {
    chip.addEventListener('click', function () {
      var f = chip.dataset.filter;
      chips.forEach(function (c) { c.setAttribute('aria-pressed', String(c === chip)); });
      items.forEach(function (item) { item.hidden = f !== 'all' && item.dataset.cat !== f; });
      gallery.classList.toggle('is-filtered', f !== 'all');
    });
  });

  /* ---------- Галерея: просмотр ---------- */
  var lightbox = $('[data-lightbox]');
  var lbImg = document.createElement('img');
  lbImg.decoding = 'async';
  $('.lightbox__fig', lightbox).prepend(lbImg);
  var lbCap = $('[data-lightbox-cap]');
  var current = 0;

  var visibleItems = function () { return items.filter(function (i) { return !i.hidden; }); };

  var show = function (index) {
    var list = visibleItems();
    if (!list.length) return;
    current = (index + list.length) % list.length;
    var item = list[current];
    var img = $('img', item);
    lbImg.src = img.currentSrc || img.src;
    lbImg.alt = img.alt;
    lbCap.innerHTML = $('.work__cap', item).innerHTML;
  };

  var lastTrigger = null;
  items.forEach(function (item) {
    $('.work__btn', item).addEventListener('click', function (e) {
      lastTrigger = e.currentTarget;
      show(visibleItems().indexOf(item));
      if (typeof lightbox.showModal === 'function') {
        lightbox.showModal();
      } else {
        window.open(lbImg.src, '_blank', 'noopener');
      }
    });
  });

  $('[data-lightbox-close]').addEventListener('click', function () { lightbox.close(); });
  $('[data-lightbox-prev]').addEventListener('click', function () { show(current - 1); });
  $('[data-lightbox-next]').addEventListener('click', function () { show(current + 1); });
  lightbox.addEventListener('click', function (e) {
    if (e.target === lightbox) lightbox.close(); // клик по фону
  });
  lightbox.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowLeft') show(current - 1);
    if (e.key === 'ArrowRight') show(current + 1);
  });
  lightbox.addEventListener('close', function () {
    if (lastTrigger) lastTrigger.focus();
  });

  // Свайп на телефоне
  var touchX = null;
  lightbox.addEventListener('touchstart', function (e) { touchX = e.touches[0].clientX; }, { passive: true });
  lightbox.addEventListener('touchend', function (e) {
    if (touchX === null) return;
    var dx = e.changedTouches[0].clientX - touchX;
    if (Math.abs(dx) > 48) show(current + (dx < 0 ? 1 : -1));
    touchX = null;
  });

  /* ---------- Нижняя панель на телефоне ---------- */
  var bar = $('[data-mobile-bar]');
  if ('IntersectionObserver' in window) {
    var heroVisible = true, requestVisible = false;
    var updateBar = function () {
      bar.classList.toggle('is-visible', !heroVisible && !requestVisible);
    };
    new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.target.id === 'top') heroVisible = en.isIntersecting;
        if (en.target.id === 'request') requestVisible = en.isIntersecting;
      });
      updateBar();
    }, { threshold: 0 }).observe($('#top'));
    new IntersectionObserver(function (entries) {
      requestVisible = entries[0].isIntersecting;
      updateBar();
    }, { threshold: 0 }).observe(requestSection);
  }

  /* ---------- Маска телефона ---------- */
  var phone = form.elements.phone;

  // 10 цифр номера без кода страны. Понимает «+7 900…», «8 900…», «900…»
  // и набор «8» сразу после подставленного «+7 (»: лишняя восьмёрка отбрасывается на 11-й цифре
  var phoneDigits = function (value) {
    var s = String(value).trim();
    var d = s.replace(/\D/g, '');
    if (s.indexOf('+7') === 0) d = d.slice(1);
    else if (d.length === 11 && /^[78]/.test(d)) d = d.slice(1);
    if (d.length > 10 && /^[78]/.test(d)) d = d.slice(1);
    return d.slice(0, 10);
  };

  var formatPhone = function (d) {
    if (!d) return '';
    var out = '+7 (' + d.slice(0, 3);
    if (d.length >= 3) out += ') ' + d.slice(3, 6);
    if (d.length >= 6) out += '-' + d.slice(6, 8);
    if (d.length >= 8) out += '-' + d.slice(8, 10);
    return out;
  };

  phone.addEventListener('input', function (e) {
    // При удалении не мешаем стирать скобки и дефисы
    if (e.inputType && e.inputType.indexOf('delete') === 0) return;
    phone.value = formatPhone(phoneDigits(phone.value));
  });
  phone.addEventListener('focus', function () {
    if (!phone.value) phone.value = '+7 (';
  });
  phone.addEventListener('blur', function () {
    var d = phoneDigits(phone.value);
    phone.value = formatPhone(d);
    if (phone.getAttribute('aria-invalid') === 'true') validatePhone();
  });

  /* ---------- Проверка и отправка формы ---------- */
  var phoneErr = $('#f-phone-err');
  var consent = form.elements.consent;
  var consentErr = $('#f-consent-err');
  var statusEl = $('[data-form-status]');
  var submitBtn = $('[data-submit]', form);
  var submitLabel = $('[data-submit-label]', form);
  var sending = false;
  var cooldownUntil = 0;

  var validatePhone = function () {
    var ok = phoneDigits(phone.value).length === 10;
    phone.setAttribute('aria-invalid', String(!ok));
    phoneErr.hidden = ok;
    return ok;
  };
  var validateConsent = function () {
    consentErr.hidden = consent.checked;
    return consent.checked;
  };
  consent.addEventListener('change', validateConsent);

  var setStatus = function (kind, text) {
    statusEl.hidden = false;
    statusEl.className = 'form__status is-' + kind;
    statusEl.textContent = text;
  };

  // UTM-метки запоминаем при входе, чтобы не потерять их при переходах по якорям
  var utm = (function () {
    var params = new URLSearchParams(location.search);
    var parts = [];
    params.forEach(function (v, k) { if (k.indexOf('utm_') === 0) parts.push(k + '=' + v); });
    try {
      if (parts.length) sessionStorage.setItem('utm', parts.join('&'));
      return sessionStorage.getItem('utm') || '';
    } catch (err) {
      return parts.join('&');
    }
  })();

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    if (sending) return;

    var phoneOk = validatePhone();
    var consentOk = validateConsent();
    if (!phoneOk) { phone.focus(); return; }
    if (!consentOk) { consent.focus(); return; }

    if (Date.now() < cooldownUntil) {
      setStatus('success', 'Заявка уже у нас. Если нужно что-то добавить, позвоните: +7 900 000-00-00');
      return;
    }

    // Бот заполнил скрытое поле: делаем вид, что всё хорошо, и ничего не отправляем
    if (form.elements.website.value) {
      setStatus('success', 'Спасибо, заявка отправлена');
      form.reset();
      return;
    }

    var lead = {
      name: form.elements.name.value.trim(),
      phone: formatPhone(phoneDigits(phone.value)),
      type: form.elements.type.value,
      area: form.elements.area.value.trim(),
      comment: form.elements.comment.value.trim(),
      page: location.href.split('#')[0],
      utm: utm,
    };

    sending = true;
    submitBtn.disabled = true;
    submitLabel.textContent = 'Отправляем…';
    statusEl.hidden = true;

    var demo = window.LeadSender.mode() === 'demo';

    window.LeadSender.send(lead)
      .then(function () {
        goal('form_submit', { type: lead.type || 'unknown' });
        setStatus('success', demo
          ? 'Демо-режим: заявка выведена в консоль браузера. Чтобы она приходила в Telegram, укажите адрес бота в js/config.js'
          : 'Заявка отправлена. Перезвоним в течение 15 минут в рабочее время');
        form.reset();
        phoneErr.hidden = true;
        phone.removeAttribute('aria-invalid');
        cooldownUntil = Date.now() + 30000;
      })
      .catch(function (err) {
        console.error('Ошибка отправки заявки:', err);
        goal('form_error');
        setStatus('error', err && err.status === 429
          ? 'Слишком много заявок подряд. Подождите несколько минут или позвоните: +7 900 000-00-00'
          : 'Не получилось отправить заявку. Попробуйте ещё раз или позвоните: +7 900 000-00-00');
      })
      .then(function () {
        sending = false;
        submitBtn.disabled = false;
        submitLabel.textContent = 'Отправить заявку';
      });
  });
})();
