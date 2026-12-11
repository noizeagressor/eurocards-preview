(() => {
  'use strict';

  const manager = 'https://t.me/vladethlemon';
  const memory = new Map();
  const currency = new Intl.NumberFormat('ru-RU');
  const {plusFee, plasticFee} = window.EuroMiniPricing;
  const packages = window.EuroMiniPackages;
  const legacyFormat = 'Уточнит менеджер';
  let release;

  function draftKey(product, telegram) {
    const user = telegram?.initDataUnsafe?.user?.id;
    return 'eurocards.draft.' + (telegram?.initData && user ? user + '.' : '') + product.id;
  }

  function readDraft(product, key) {
    let value;
    if (key !== draftKey(product)) {
      try { value = JSON.parse(localStorage.getItem(key)); } catch {}
    }
    value ||= memory.get(key);
    if (!value) {
      try { value = JSON.parse(sessionStorage.getItem(key)); } catch {}
      if (!value && key !== draftKey(product)) {
        // Migrate only the pre-login form choices. A receipt belongs to one Telegram account.
        try {
          const old = JSON.parse(sessionStorage.getItem(draftKey(product)));
          if (old) value = {plan: old.plan, format: old.format, promo: old.promo};
        } catch {}
      }
    }
    const keepLegacy = product.id === 'onyx' && value?.format === legacyFormat && (value.receipt || value.requestKey);
    return {
      plan: value?.plan === 'Plus' ? 'Plus' : 'Base',
      format: keepLegacy || product.formats.includes(value?.format) ? value.format : (product.formats[0] ?? legacyFormat),
      promo: typeof value?.promo === 'string' ? value.promo.slice(0, 64) : '',
      contact: typeof value?.contact === 'string' ? value.contact : '',
      requestKey: value?.requestKey || null,
      expectedPrice: value?.expectedPrice,
      receipt: value?.receipt || null
    };
  }

  function saveDraft(product, key, draft) {
    memory.set(key, {...draft});
    try { sessionStorage.setItem(key, JSON.stringify(draft)); } catch {}
    if (key !== draftKey(product)) {
      try { localStorage.setItem(key, JSON.stringify(draft)); } catch {}
    }
  }

  function prefill(product, promo, telegram) {
    const key = draftKey(product, telegram);
    const draft = readDraft(product, key);
    if (draft.promo !== promo && !draft.requestKey && !draft.receipt) {
      saveDraft(product, key, {...draft, promo, requestKey: null});
    }
  }

  function rubles(amount) {
    return currency.format(amount) + ' ₽';
  }

  function requestId() {
    if (typeof crypto.randomUUID === 'function') return crypto.randomUUID();
    const bytes = crypto.getRandomValues(new Uint8Array(16));
    bytes[6] = (bytes[6] & 15) | 64;
    bytes[8] = (bytes[8] & 63) | 128;
    const hex = Array.from(bytes, byte => byte.toString(16).padStart(2, '0')).join('');
    return [hex.slice(0, 8), hex.slice(8, 12), hex.slice(12, 16), hex.slice(16, 20), hex.slice(20)].join('-');
  }

  function formatLabel(format) {
    return format === 'Пластиковая' ? 'Виртуальная + пластиковая' : format;
  }

  function extraFees(draft) {
    return (draft.plan === 'Plus' ? plusFee : 0) + (draft.format === 'Пластиковая' ? plasticFee : 0);
  }

  function estimate(product, draft) {
    const base = window.EuroMiniPricing.basePrice(product);
    return base == null ? null : base + extraFees(draft);
  }

  function choose(product, form, draft, options, on) {
    const plans = options.screen === 'packages';
    const field = plans ? 'plan' : 'format';
    const values = plans ? Object.keys(packages) : product.formats;
    const title = plans ? 'Пакет сопровождения' : 'Формат карты';
    form.innerHTML = `<fieldset class="checkout-options"><legend class="sr-only"></legend>
      <div class="${plans ? 'checkout-packages' : 'checkout-formats'}"></div></fieldset>
      <a class="primary-button checkout-next"></a>`;
    form.querySelector('legend').textContent = title;
    const group = form.querySelector('fieldset > div');
    for (const value of values) {
      const label = document.createElement('label');
      label.className = 'checkout-choice' + (value === 'Plus' ? ' plan-plus' : '');
      const plastic = value === 'Пластиковая';
      label.innerHTML = `<input type="radio">
        ${plans ? '' : `<span aria-hidden="true" class="format-art${plastic ? ' with-plastic' : ''}">
          <span class="format-phone"><img alt=""></span>${plastic ? '<img class="format-plastic" alt="">' : ''}</span>`}
        <span class="choice-copy"><strong class="choice-name"></strong>
          <span class="choice-price"></span>${plans ? '<span class="plan-purpose"></span><span class="plan-details"></span>' : ''}</span>`;
      const input = label.querySelector('input');
      input.name = field;
      input.value = value;
      input.checked = value === (values.includes(draft[field]) ? draft[field] : values[0]);
      label.querySelector('.choice-name').textContent = plans ? value : formatLabel(value);
      const price = label.querySelector('.choice-price');
      if (plans) {
        if (value === 'Base') {
          const base = document.createElement('mini-base-price');
          base.dataset.product = product.id;
          price.append(base);
        } else {
          price.textContent = '+ ' + rubles(plusFee) + ' к Base';
        }
        label.querySelector('.plan-purpose').textContent = packages[value].title;
        label.querySelector('.plan-details').textContent = packages[value].description;
      } else {
        label.querySelectorAll('img').forEach(image => { image.src = product.asset; });
        price.textContent = plastic ? '+ ' + rubles(plasticFee) : 'Входит в пакет';
      }
      group.append(label);
    }
    const next = form.querySelector('.checkout-next');
    const pickFormat = plans && product.formats.length > 1 && !options.editing;
    next.href = '#' + (pickFormat ? 'format' : 'order') + '/' + product.id;
    next.textContent = options.editing ? 'Вернуться к заявке' : pickFormat ? 'Выбрать формат' : 'Проверить заявку';
    const previewTotal = document.createElement('span');
    previewTotal.className = 'next-amount';
    next.append(previewTotal);
    if (plans && draft.format === 'Пластиковая') {
      const note = document.createElement('p');
      note.className = 'checkout-hint';
      note.textContent = 'В итог уже включён пластик (+' + rubles(plasticFee) + ').';
      next.before(note);
    }
    if (!plans) {
      const priceObserver = document.createElement('mini-base-price');
      priceObserver.hidden = true;
      priceObserver.dataset.product = product.id;
      form.append(priceObserver);
    }
    function preview() {
      const amount = estimate(product, draft);
      const priceText = amount == null ? 'По запросу' : rubles(amount);
      previewTotal.textContent = priceText;
      const plus = form.querySelector('.plan-plus .choice-price');
      if (plus && amount != null) {
        plus.textContent = rubles(window.EuroMiniPricing.basePrice(product) + plusFee) + ' (+' + rubles(plusFee) + ')';
      }
      options.onSummary?.({plan: draft.plan, format: formatLabel(draft.format), priceText});
    }
    function saveChoice() {
      const key = draftKey(product, options.telegram);
      const saved = readDraft(product, key);
      if (saved.requestKey || saved.receipt) {
        options.sync();
        return false;
      }
      const value = group.querySelector('input:checked')?.value;
      if (!value || draft[field] === value) return true;
      draft[field] = value;
      if (draft.format === legacyFormat) draft.format = product.formats[0];
      draft.requestKey = null;
      saveDraft(product, key, draft);
      preview();
      return true;
    }
    preview();
    form.addEventListener('basepricechange', preview, on);
    group.addEventListener('change', saveChoice, on);
    next.addEventListener('click', event => {
      if (!saveChoice()) { event.preventDefault(); return; }
      if (options.editing && !event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey) {
        event.preventDefault();
        options.back();
      }
    }, on);
  }

  function open(product, container, options = {}) {
    release?.();
    const listeners = new AbortController();
    const on = {signal: listeners.signal};
    release = () => listeners.abort();
    const key = draftKey(product, options.telegram);
    const draft = readDraft(product, key);
    let validation;
    let serverQuote;
    let quoteState = 'idle';
    let displayedAmount;
    let validationVersion = 0;
    let checkTimer;
    let busy = false;
    listeners.signal.addEventListener('abort', () => clearTimeout(checkTimer), {once:true});

    const choosing = ['packages', 'format'].includes(options.screen);
    const packageScreen = options.screen === 'packages';
    const title = options.screen === 'format' ? 'Выберите формат' : 'Проверьте заявку';
    container.innerHTML = `
      <section class="checkout" aria-labelledby="${options.website ? 'page-title' : 'checkout-title'}">
        ${options.website ? '' : `<div class="checkout-progress">Шаг ${packageScreen ? 1 : choosing ? 2 : product.formats.length + 1} из ${product.formats.length + 1}</div>
        <h1 id="checkout-title">${packageScreen ? 'Выберите пакет' : title}</h1>
        <div class="checkout-product">
          <img alt="" width="94" height="60">
          <div><strong class="checkout-name"></strong><small class="checkout-country"></small></div>
        </div>`}
        <form class="checkout-form" novalidate>${choosing ? '' : `
        <dl class="order-summary">
          <div><dt>Пакет</dt><dd class="order-plan"></dd><dd><a data-edit href="#packages/${product.id}" aria-label="Изменить пакет">Изменить</a></dd></div>
          <div><dt>Формат</dt><dd class="order-format"></dd><dd>${product.formats.length > 1 ? `<a data-edit href="#format/${product.id}" aria-label="Изменить формат">Изменить</a>` : ''}</dd></div>
        </dl>
        <mini-base-price hidden data-product="${product.id}"></mini-base-price>
        ${options.guest ? `<div class="checkout-contact">
          <label for="order-contact">Как с вами связаться?</label>
          <input id="order-contact" name="contact" type="text" maxlength="254" required autocomplete="off" autocapitalize="none" spellcheck="false" aria-describedby="contact-hint" placeholder="@username, телефон или email">
          <p id="contact-hint" class="checkout-hint" aria-live="polite"></p>
        </div>` : ''}
        <details class="checkout-promo" ${draft.promo ? 'open' : ''}>
          <summary>У меня есть промокод</summary>
          <input aria-label="Промокод" id="order-promo" name="promo" placeholder="Введите промокод" type="text" maxlength="64" autocomplete="off" autocapitalize="characters" spellcheck="false" aria-describedby="promo-response">
          <p id="promo-response" class="checkout-hint" aria-live="polite"></p>
          ${options.guest ? `<a class="promo-bot" href="https://t.me/eurocardsapp_bot?start=card_${product.id}" target="_blank" rel="noopener noreferrer" hidden>Применить персональный код в Telegram ↗</a>` : ''}
        </details>
        <div class="checkout-total" role="status" aria-atomic="true"><span>Итого</span><strong></strong></div>
        <p class="checkout-note">В Telegram откроется готовая заявка. Нажмите «Отправить» в чате. Менеджер получит выбранные условия и уточнит стоимость.</p>
        <button type="submit" class="primary-button checkout-submit" hidden>Отправить заявку</button>
        <p class="checkout-error" role="status" hidden></p>
        <a class="primary-button checkout-send" target="_blank" rel="noopener noreferrer">Открыть заявку в Telegram <span aria-hidden="true">↗</span></a>
        <button type="button" class="checkout-copy">Скопировать текст заявки</button>
        <span class="checkout-copy-status" role="status"></span>
        <textarea class="checkout-manual" rows="7" aria-label="Текст заявки для копирования" readonly hidden></textarea>`}</form>
        <div class="checkout-receipt" hidden>
          <h2 tabindex="-1"></h2><p class="receipt-summary"></p><p class="receipt-total"></p>
          <p>${options.guest ? 'Менеджер свяжется с вами по указанному контакту.' : 'Менеджер согласует с вами следующий шаг в Telegram.'} Оплата на этом этапе не требуется.</p>
          <a class="primary-button receipt-chat" target="_blank" rel="noopener noreferrer">Написать менеджеру</a>
          <button type="button" class="checkout-copy receipt-another">Оформить ещё одну заявку</button>
        </div>
        <a class="checkout-privacy" href="info.html#privacy" target="_blank" rel="noopener noreferrer">Конфиденциальность</a>
      </section>`;
    const panel = container.querySelector('.checkout');
    const get = selector => panel.querySelector(selector);
    if (!options.website) {
      get('.checkout-name').textContent = product.name;
      get('.checkout-product img').src = product.asset;
      get('.checkout-country').textContent = [product.region, product.formats.length === 1 ? 'Только виртуальная' : ''].filter(Boolean).join(' · ');
    }

    if (choosing) {
      choose(product, get('.checkout-form'), draft, options, on);
      return;
    }
    get('.order-plan').textContent = draft.plan;
    get('.order-format').textContent = formatLabel(draft.format);
    const promo = get('#order-promo');
    const send = get('.checkout-send');
    const manual = get('.checkout-manual');
    const copyStatus = get('.checkout-copy-status');
    const totalPrice = get('.checkout-total strong');
    const submit = get('.checkout-submit');
    const error = get('.checkout-error');
    const native = Boolean(options.post);
    promo.value = draft.promo;
    get('.checkout-promo').addEventListener('toggle', event => {
      if (promo.getAttribute('aria-invalid') === 'true') {
        event.currentTarget.querySelector('summary').textContent = event.currentTarget.open ? 'Проверить промокод' : 'Исправьте или удалите промокод';
      }
      if (event.currentTarget.open && !draft.promo && document.activeElement === get('.checkout-promo summary')) promo.focus();
    }, on);
    const contact = get('#order-contact');
    if (contact) {
      contact.value = draft.contact;
      contact.addEventListener('blur', () => {
        if (contact.value.trim() && !contact.readOnly) validateContact();
      }, on);
      contact.addEventListener('input', () => {
        contact.setCustomValidity('');
        contact.removeAttribute('aria-invalid');
        get('#contact-hint').textContent = '';
        draft.contact = contact.value;
        saveDraft(product, key, draft);
      }, on);
    }

    function validateContact() {
      const value = contact.value.trim();
      const username = /^@[A-Za-z][A-Za-z0-9_]{3,30}[A-Za-z0-9]$/.test(value);
      const email = /^[^@\s<>]+@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)+$/.test(value);
      const phone = /^\+?[0-9]{10,15}$/.test(value.replace(/[ ()-]/g, ''));
      const hint = username || email || phone ? '' : !value ? 'Оставьте контакт, чтобы менеджер мог вам ответить.'
        : value.startsWith('@') ? 'Укажите имя в Telegram от 5 до 32 символов после @.'
        : value.includes('@') ? 'Проверьте адрес почты, например name@example.com.'
        : 'Введите @username в Telegram, email или телефон из 10–15 цифр.';
      get('#contact-hint').textContent = hint;
      contact.setCustomValidity(hint);
      contact.setAttribute('aria-invalid', String(Boolean(hint)));
      return !hint;
    }

    function selectedFormat() {
      if (draft.format === 'Пластиковая') return 'with_plastic';
      return draft.format === 'Виртуальная' ? 'virtual' : 'ask';
    }

    function totalAmount() {
      if (draft.requestKey && draft.expectedPrice !== undefined) return draft.expectedPrice;
      if (serverQuote !== undefined && (options.guest || serverQuote != null)) return serverQuote;
      if (validation?.valid && Number.isSafeInteger(validation.final_price)) return validation.final_price;
      return estimate(product, draft);
    }

    function total() {
      if (displayedAmount != null) return rubles(displayedAmount);
      return extraFees(draft) ? 'База по запросу + ' + rubles(extraFees(draft)) : 'По запросу';
    }

    function showReceipt() {
      const {id, price} = draft.receipt;
      get('.checkout-form').hidden = true;
      get('.checkout-receipt').hidden = false;
      const heading = get('.checkout-receipt h2');
      if (!options.website) {
        get('.checkout-progress').hidden = true;
        get('#checkout-title').textContent = 'Заявка отправлена';
      }
      heading.textContent = 'Заявка №' + id + ' принята';
      get('.receipt-summary').textContent = [product.name, draft.plan, formatLabel(draft.format)].join(' · ');
      get('.receipt-total').textContent = Number.isSafeInteger(price) ? 'Сумма по заявке ' + rubles(price) : 'Стоимость согласует менеджер.';
      if (draft.promo) get('.receipt-total').textContent += draft.receipt.promoApplied
        ? ' Скидка по промокоду учтена.' : ' Промокод передан менеджеру для уточнения.';
      const url = new URL(manager);
      url.searchParams.set('text', 'Здравствуйте! Моя заявка EuroCards №' + id + ' на ' + product.name + '.');
      get('.receipt-chat').href = url.href;
      options.onSummary?.({plan: draft.plan, format: formatLabel(draft.format), receipt: true,
        priceText: Number.isSafeInteger(price) ? rubles(price) : 'По запросу'});
      options.updateBack();
    }

    function message() {
      if (draft.requestKey && !draft.receipt) {
        return 'Здравствуйте! Прошу проверить статус заявки на ' + product.name + '. Код заявки для сверки: ' + draft.requestKey;
      }
      const lines = [
        'Здравствуйте! Хочу оформить заявку EuroCards.',
        'Карта: ' + [product.name, product.region].filter(Boolean).join(' · '),
        'Формат: ' + formatLabel(draft.format) + (draft.format === 'Пластиковая' ? ' (+' + rubles(plasticFee) + ')' : ''),
        'Сопровождение: ' + draft.plan + (draft.plan === 'Plus' ? ' (+' + rubles(plusFee) + ')' : ''),
        'Итого: ' + total()
      ];
      if (draft.promo.trim()) lines.push('Промокод для проверки: ' + draft.promo.trim());
      return lines.join('\n');
    }

    function update() {
      displayedAmount = totalAmount();
      const needsQuote = options.guest && !draft.requestKey && !draft.receipt;
      const amount = needsQuote && quoteState !== 'ready'
        ? (quoteState === 'error' ? 'Расчёт недоступен' : 'Рассчитываем…')
        : needsQuote && displayedAmount != null ? rubles(displayedAmount) : total();
      if (totalPrice.textContent !== amount) totalPrice.textContent = amount;
      if (!draft.receipt) options.onSummary?.({plan: draft.plan, format: formatLabel(draft.format), priceText: amount});
      const code = draft.promo.trim();
      const promoDetails = get('.checkout-promo');
      promoDetails.querySelector('summary').textContent = code ? 'Промокод · ' + code : 'У меня есть промокод';
      const hint = get('#promo-response');
      hint.textContent = !code ? '' : !options.guest && product.id === 'uk' && code.toUpperCase() === 'EUROCARDS'
        ? 'По акции действует скидка 50% на первый год платного тарифа Green Card. Менеджер уточнит, действует ли она для вас. Сопровождение оплачивается отдельно.'
        : validation?.message || (draft.requestKey ? 'Промокод указан в заявке.' : native ? 'Проверяем промокод…' : 'Код будет в заявке. Менеджер проверит, какая скидка доступна.');
      if (!options.guest && native && !busy) {
        submit.disabled = Boolean(code && quoteState === 'loading' && !draft.requestKey);
      }
      if (options.guest) {
        const invalid = Boolean(code && validation?.valid === false && quoteState === 'ready');
        if (invalid) {
          promoDetails.open = true;
          if (!validation.message) hint.textContent = 'Промокод не подошёл. Проверьте код или удалите его.';
        }
        get('.promo-bot').hidden = !invalid;
        promo.setAttribute('aria-invalid', String(invalid));
        if (!busy) {
          submit.disabled = needsQuote && (quoteState === 'loading' || invalid);
          if (needsQuote && quoteState === 'error') {
            send.hidden = false;
            send.textContent = 'Уточнить стоимость в Telegram ↗';
          }
          submit.textContent = needsQuote && quoteState === 'error' ? 'Повторить расчёт' : 'Отправить заявку';
        }
      }
      const url = new URL(manager);
      url.searchParams.set('text', message());
      send.href = url.href;
      copyStatus.textContent = '';
      manual.hidden = true;
    }

    async function validate(version) {
      try {
        const result = options.guest ? await options.post('web/quote', {
          bank_id: product.id, tier: draft.plan.toLowerCase(), format: selectedFormat(), promo_code: draft.promo.trim() || null
        }) : await options.post('promocodes/validate', {
          code: draft.promo.trim(), product_id: product.id, tier: draft.plan.toLowerCase(), format: selectedFormat()
        });
        if (version !== validationVersion || listeners.signal.aborted) return;
        if (options.guest) {
          if (!result || !(result.price === null || Number.isSafeInteger(result.price)) || typeof result.promo_applied !== 'boolean') throw new Error('Invalid quote');
          serverQuote = result.price;
          quoteState = 'ready';
          validation = {valid: result.promo_applied, message: result.message};
        } else {
          validation = result;
          quoteState = 'ready';
        }
      } catch (failure) {
        if (version !== validationVersion || listeners.signal.aborted) return;
        if (options.guest) {
          quoteState = 'error';
          error.hidden = false;
          error.textContent = failure.status === 429 ? 'Слишком много попыток. Повторите расчёт чуть позже.' : 'Не удалось получить стоимость. Проверьте соединение и повторите расчёт.';
        }
        quoteState = 'error';
        validation = {message: 'Сейчас код проверить не удалось.'};
      }
      update();
    }

    function refresh() {
      clearTimeout(checkTimer);
      validation = null;
      const wasQuoteError = quoteState === 'error';
      quoteState = 'idle';
      serverQuote = undefined;
      const version = ++validationVersion;
      if (wasQuoteError && !draft.requestKey) send.hidden = true;
      const code = draft.promo.trim();
      if (native && !draft.receipt && !draft.requestKey &&
          (options.guest || (code && !(product.id === 'uk' && code.toUpperCase() === 'EUROCARDS')))) {
        quoteState = 'loading';
        checkTimer = setTimeout(() => validate(version), code ? 400 : 0);
      }
      update();
    }

    panel.addEventListener('basepricechange', refresh, on);
    function confirmDisplayedPrice() {
      const previous = displayedAmount;
      get('mini-base-price').updatePrice();
      if (previous === displayedAmount) return true;
      error.hidden = false;
      error.textContent = 'Стоимость изменилась. Проверьте обновлённый итог и подтвердите заявку ещё раз.';
      return false;
    }

    function changed() {
      if (draft.format === legacyFormat) {
        draft.format = product.formats[0];
        get('.order-format').textContent = formatLabel(draft.format);
      }
      draft.requestKey = null;
      delete draft.expectedPrice;
      draft.receipt = null;
      saveDraft(product, key, draft);
      error.hidden = true;
      send.hidden = native;
      refresh();
    }
    promo.addEventListener('input', () => {
      const saved = readDraft(product, key);
      if (saved.requestKey || saved.receipt) { options.sync(); return; }
      draft.promo = promo.value;
      changed();
    }, on);
    function openChat(event) {
      const telegram = options.telegram;
      if (!telegram?.openTelegramLink || !telegram.isVersionAtLeast?.('6.1')) return;
      try {
        telegram.openTelegramLink(event.currentTarget.href);
        event.preventDefault();
      } catch { /* The regular chat link also works in a browser. */ }
    }
    get('.receipt-chat').addEventListener('click', openChat, on);
    send.addEventListener('click', event => {
      if (!confirmDisplayedPrice()) { event.preventDefault(); return; }
      options.track?.();
      openChat(event);
    }, on);
    get('.checkout-form').addEventListener('submit', async event => {
      event.preventDefault();
      if (busy || draft.receipt || !confirmDisplayedPrice() || submit.disabled) return;
      if (options.guest && !draft.requestKey) {
        if (quoteState === 'error') { error.hidden = true; refresh(); return; }
        if (quoteState !== 'ready' || (draft.promo.trim() && !validation?.valid)) return;
        if (!validateContact()) { contact.focus(); return; }
        draft.contact = contact.value.trim();
      }
      const saved = readDraft(product, key);
      if ((saved.requestKey || saved.receipt) && (saved.plan !== draft.plan || saved.format !== draft.format || saved.promo !== draft.promo || saved.requestKey !== draft.requestKey)) {
        options.sync();
        return;
      }
      if (saved.plan === draft.plan && saved.format === draft.format && saved.promo === draft.promo) {
        draft.requestKey ||= saved.requestKey;
        if (saved.receipt) {
          draft.receipt = saved.receipt;
          showReceipt();
          return;
        }
      }
      busy = true;
      clearTimeout(checkTimer);
      validationVersion++;
      error.hidden = true;
      send.hidden = true;
      get('.order-summary').inert = true;
      const controls = panel.querySelectorAll('#order-promo, #order-contact, .checkout-submit');
      controls.forEach(el => { el.disabled = true; });
      submit.textContent = 'Отправляем…';
      draft.requestKey ||= requestId();
      if (draft.expectedPrice === undefined) draft.expectedPrice = displayedAmount;
      saveDraft(product, key, draft);
      const requestKey = draft.requestKey;
      options.updateBack();
      try {
        const receipt = await options.post(options.guest ? 'web/orders' : 'orders/request', {
          bank_id: product.id, tier: draft.plan.toLowerCase(), format: selectedFormat(),
          promo_code: draft.promo.trim() || null, request_key: requestKey,
          expected_price: draft.expectedPrice,
          ...(options.guest ? {contact: draft.contact} : {})
        });
        if (!receipt?.id) throw new Error('Empty receipt');
        if (readDraft(product, key).requestKey !== requestKey) return;
        draft.receipt = {id: receipt.id, price: receipt.price, promoApplied: receipt.promo_applied};
        draft.contact = '';
        if (contact) contact.value = '';
        saveDraft(product, key, draft);
        if (!listeners.signal.aborted) {
          showReceipt();
          get('.checkout-receipt h2').focus();
        } else options.sync();
      } catch (failure) {
        const latest = readDraft(product, key);
        if (latest.receipt || latest.requestKey !== requestKey) { options.sync(); return; }
        if ([400, 409, 422].includes(failure.status)) {
          draft.requestKey = null;
          delete draft.expectedPrice;
          saveDraft(product, key, draft);
        }
        if (listeners.signal.aborted) { options.sync(); return; }
        options.updateBack();
        error.hidden = false;
        if (options.guest && [400, 409, 422].includes(failure.status)) {
          refresh();
        } else if (failure.status === 409) {
          if (Number.isSafeInteger(failure.detail?.price)) {
            serverQuote = failure.detail.price;
            validation = {message: 'Условия изменились. Проверьте новую сумму.'};
          } else refresh();
        }
        let explanation = 'Подтверждение пока не получено. Повторите отправку или уточните статус у менеджера.';
        if (failure.status === 429) explanation = 'Слишком много попыток. Повторите отправку через минуту.';
        if (failure.status === 409) explanation = 'Условия изменились. Проверьте обновлённый итог и нажмите «Отправить заявку» ещё раз.';
        if (!options.guest && [401, 403].includes(failure.status)) explanation = 'Сеанс Telegram закончился. Откройте приложение заново из бота или передайте заявку менеджеру.';
        if ([400, 422].includes(failure.status)) {
          explanation = typeof failure.detail === 'string' ? failure.detail : 'Проверьте выбранные условия и промокод.';
          if (contact && Array.isArray(failure.detail) && failure.detail.some(item => item.loc?.includes('contact'))) {
            explanation = 'Укажите @имя в Telegram, телефон с кодом страны или полный email.';
            contact.setCustomValidity(explanation);
          }
        }
        error.textContent = explanation;
        send.hidden = false;
        send.textContent = 'Открыть чат с менеджером ↗';
        update();
      } finally {
        busy = false;
        submit.textContent = 'Отправить заявку';
        controls.forEach(el => { el.disabled = false; });
        lockChoices();
        update();
      }
    }, on);
    get('.receipt-another').addEventListener('click', () => {
      changed();
      options.restart();
    }, on);
    get('.checkout-copy').addEventListener('click', async () => {
      if (!confirmDisplayedPrice()) return;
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
    submit.hidden = !native;
    send.hidden = native;
    if (native) get('.checkout-note').textContent = options.guest ? 'Менеджер свяжется с вами для уточнения деталей. Сейчас платить не нужно.' :
      'Менеджер ответит в Telegram. Сейчас платить не нужно.';
    if (options.guest) get('.checkout-copy').hidden = true;
    function lockChoices() {
      get('.order-summary').querySelectorAll('[data-edit]').forEach(link => { link.hidden = Boolean(draft.requestKey); });
      get('.order-summary').inert = false;
      promo.readOnly = Boolean(draft.requestKey);
      if (contact) contact.readOnly = Boolean(draft.requestKey);
    }
    if (draft.requestKey && !draft.receipt) {
      error.hidden = false;
      error.textContent = 'Подтверждение пока не получено. Повторите отправку с теми же условиями или уточните статус у менеджера.';
      send.hidden = false;
      send.textContent = 'Открыть чат с менеджером ↗';
    }
    lockChoices();
    refresh();
    if (draft.receipt) showReceipt();
  }

  window.EuroMiniCheckout = {
    open, prefill,
    requiresSummary(product, telegram) {
      const draft = readDraft(product, draftKey(product, telegram));
      return Boolean(draft.requestKey || draft.receipt);
    },
    dispose() { release?.(); release = null; }
  };
})();
