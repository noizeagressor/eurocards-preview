(() => {
  'use strict';

  const manager = 'https://t.me/vladethlemon';
  const memory = new Map();
  const currency = new Intl.NumberFormat('ru-RU');
  const plusFee = 6000;
  const plasticFee = 12000;
  const packages = {
    Base: 'Инструкция по регистрации, проверке личности и первому пополнению.',
    Plus: 'Личное сопровождение, помощь с пополнением и европейская eSIM. Состав уточним для вашей карты.'
  };
  let release;

  function readDraft(product) {
    let value = memory.get(product.id);
    if (!value) {
      try { value = JSON.parse(sessionStorage.getItem('eurocards.draft.' + product.id)); } catch {}
    }
    return {
      plan: value?.plan === 'Plus' ? 'Plus' : 'Base',
      format: product.formats.includes(value?.format) ? value.format : (product.formats[0] ?? 'Уточнит менеджер'),
      promo: typeof value?.promo === 'string' ? value.promo.slice(0, 64) : ''
    };
  }

  function saveDraft(id, draft) {
    memory.set(id, draft);
    try { sessionStorage.setItem('eurocards.draft.' + id, JSON.stringify(draft)); } catch {}
  }

  function rubles(amount) {
    return currency.format(amount) + ' ₽';
  }

  function estimate(product, plan, format) {
    const extra = (plan === 'Plus' ? plusFee : 0) + (format === 'Пластиковая' ? plasticFee : 0);
    if (product.price != null) return 'от ' + rubles(product.price + extra);
    return extra ? 'База по запросу + ' + rubles(extra) : 'По запросу';
  }

  function formatLabel(format) {
    return format === 'Пластиковая' ? 'Виртуальная + пластиковая' : format;
  }

  function open(product, container, options = {}) {
    release?.();
    const listeners = new AbortController();
    const on = {signal: listeners.signal};
    release = () => listeners.abort();
    const draft = readDraft(product);

    container.innerHTML = `
      <section class="checkout" aria-labelledby="checkout-title">
        <h1 id="checkout-title">Оформление заявки</h1>
        <div class="checkout-product">
          <img alt="" width="94" height="60">
          <div><strong class="checkout-name"></strong><small class="checkout-country"></small></div>
        </div>
        <fieldset class="checkout-options">
          <legend>Пакет сопровождения</legend>
          <div class="checkout-packages"></div>
          <p class="checkout-hint" id="plan-info"></p>
        </fieldset>
        <fieldset class="checkout-options checkout-formats">
          <legend>Формат карты</legend>
          <div></div>
        </fieldset>
        <div class="checkout-promo">
          <label for="order-promo">Промокод <small>если есть</small></label>
          <input id="order-promo" name="promo" type="text" maxlength="64" autocomplete="off" autocapitalize="characters" spellcheck="false" aria-describedby="promo-response">
          <p id="promo-response" class="checkout-hint" aria-live="polite"></p>
        </div>
        <div class="checkout-total" role="status" aria-atomic="true"><span>Итого</span><strong></strong></div>
        <p class="checkout-note">В Telegram откроется готовая заявка. Нажмите «Отправить» в чате — менеджер получит выбранные условия и уточнит стоимость.</p>
        <a class="primary-button checkout-send" target="_blank" rel="noopener noreferrer">Открыть заявку в Telegram <span aria-hidden="true">↗</span></a>
        <button type="button" class="checkout-copy">Скопировать текст заявки</button>
        <span class="checkout-copy-status" role="status"></span>
        <textarea class="checkout-manual" rows="7" aria-label="Текст заявки для копирования" readonly hidden></textarea>
        <a class="checkout-privacy" href="info.html#privacy" target="_blank" rel="noopener noreferrer">Конфиденциальность</a>
      </section>`;
    const panel = container.querySelector('.checkout');
    const get = selector => panel.querySelector(selector);
    get('.checkout-product img').src = product.asset;
    get('.checkout-name').textContent = product.name;
    get('.checkout-country').textContent = product.country || '';
    get('.checkout-country').hidden = !product.country;

    function radio(group, value, selected, title, caption) {
      const label = document.createElement('label');
      label.className = 'checkout-choice';
      const input = document.createElement('input');
      input.type = 'radio';
      input.name = group;
      input.value = value;
      input.checked = value === selected;
      const main = document.createElement('span');
      main.textContent = title;
      label.append(input, main);
      if (caption) {
        const small = document.createElement('small');
        small.textContent = caption;
        label.append(small);
      }
      return label;
    }
    for (const plan of Object.keys(packages)) {
      const caption = plan === 'Plus' ? '+ ' + rubles(plusFee) : estimate(product, 'Base', 'Виртуальная');
      get('.checkout-packages').append(radio('plan', plan, draft.plan, plan, caption));
    }
    const formatGroup = get('.checkout-formats div');
    if (product.formats.length > 1) {
      for (const format of product.formats) {
        const caption = format === 'Пластиковая' ? '+ ' + rubles(plasticFee) : 'Включена';
        formatGroup.append(radio('format', format, draft.format, formatLabel(format), caption));
      }
    } else {
      formatGroup.textContent = formatLabel(draft.format);
      formatGroup.className = 'checkout-only-format';
    }
    const promo = get('#order-promo');
    const send = get('.checkout-send');
    const manual = get('.checkout-manual');
    const copyStatus = get('.checkout-copy-status');
    const totalPrice = get('.checkout-total strong');
    promo.value = draft.promo;

    function message() {
      const lines = [
        'Здравствуйте! Хочу оформить заявку EuroCards.',
        'Карта: ' + [product.name, product.country].filter(Boolean).join(' · '),
        'Формат: ' + formatLabel(draft.format) + (draft.format === 'Пластиковая' ? ' (+' + rubles(plasticFee) + ')' : ''),
        'Сопровождение: ' + draft.plan + (draft.plan === 'Plus' ? ' (+' + rubles(plusFee) + ')' : ''),
        'Итого: ' + estimate(product, draft.plan, draft.format)
      ];
      if (draft.promo.trim()) lines.push('Промокод для проверки: ' + draft.promo.trim());
      return lines.join('\n');
    }

    function update() {
      get('#plan-info').textContent = packages[draft.plan];
      const total = estimate(product, draft.plan, draft.format);
      if (totalPrice.textContent !== total) totalPrice.textContent = total;
      const code = draft.promo.trim();
      const hint = get('#promo-response');
      hint.textContent = !code ? '' : product.id === 'uk' && code.toUpperCase() === 'EUROCARDS'
        ? 'Условия акции — скидка 50% на первый год платного тарифа Green Card. Менеджер уточнит, действует ли она для вас. Сопровождение оплачивается отдельно.'
        : 'Код будет в заявке. Менеджер проверит, какая скидка доступна.';
      const url = new URL(manager);
      url.searchParams.set('text', message());
      send.href = url.href;
      copyStatus.textContent = '';
      manual.hidden = true;
    }
    panel.addEventListener('change', event => {
      if (event.target.name === 'plan') draft.plan = event.target.value;
      else if (event.target.name === 'format') draft.format = event.target.value;
      else return;
      saveDraft(product.id, draft);
      update();
    }, on);
    promo.addEventListener('input', () => {
      draft.promo = promo.value;
      saveDraft(product.id, draft);
      update();
    }, on);
    send.addEventListener('click', event => {
      const telegram = options.telegram;
      if (!telegram?.openTelegramLink || !telegram.isVersionAtLeast?.('6.1')) return;
      try {
        telegram.openTelegramLink(send.href);
        event.preventDefault();
      } catch { /* The regular chat link also works in a browser. */ }
    }, on);
    get('.checkout-copy').addEventListener('click', async () => {
      const text = message();
      try {
        await navigator.clipboard.writeText(text);
        if (!listeners.signal.aborted) copyStatus.textContent = 'Текст заявки скопирован.';
      } catch {
        if (listeners.signal.aborted) return;
        manual.hidden = false;
        manual.value = text;
        manual.focus();
        manual.select();
        copyStatus.textContent = 'Скопируйте выделенный текст.';
      }
    }, on);
    update();
  }

  window.EuroMiniCheckout = {open, dispose() { release?.(); release = null; }};
})();
