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
      requestKey: value?.requestKey || null,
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
    if (draft.promo !== promo && !draft.receipt) {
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

  function open(product, container, options = {}) {
    release?.();
    const listeners = new AbortController();
    const on = {signal: listeners.signal};
    release = () => listeners.abort();
    const key = draftKey(product, options.telegram);
    const draft = readDraft(product, key);
    let validation;
    let serverQuote;
    let displayedAmount;
    let validationVersion = 0;
    let checkTimer;
    let busy = false;
    listeners.signal.addEventListener('abort', () => clearTimeout(checkTimer), {once:true});

    container.innerHTML = `
      <section class="checkout" aria-labelledby="checkout-title">
        <h1 id="checkout-title">Оформление заявки</h1>
        <div class="checkout-product">
          <img alt="" width="94" height="60">
          <div><strong class="checkout-name"></strong><small class="checkout-country"></small></div>
        </div>
        <div class="checkout-form">
        <fieldset class="checkout-options">
          <legend>Пакет сопровождения</legend>
          <div class="checkout-packages"></div>
          <p class="checkout-hint" id="plan-info" aria-live="polite"></p>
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
        <button type="button" class="primary-button checkout-submit" hidden>Отправить заявку</button>
        <p class="checkout-error" role="status" hidden></p>
        <a class="primary-button checkout-send" target="_blank" rel="noopener noreferrer">Открыть заявку в Telegram <span aria-hidden="true">↗</span></a>
        <button type="button" class="checkout-copy">Скопировать текст заявки</button>
        <span class="checkout-copy-status" role="status"></span>
        <textarea class="checkout-manual" rows="7" aria-label="Текст заявки для копирования" readonly hidden></textarea>
        </div>
        <div class="checkout-receipt" hidden>
          <h2 tabindex="-1"></h2><p class="receipt-summary"></p><p class="receipt-total"></p>
          <p>Менеджер проверит условия и согласует с вами следующий шаг в Telegram. Оплата на этом этапе не требуется.</p>
          <a class="primary-button receipt-chat" target="_blank" rel="noopener noreferrer">Написать менеджеру</a>
          <button type="button" class="checkout-copy receipt-another">Оформить ещё одну заявку</button>
        </div>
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
      const choice = radio('plan', plan, draft.plan, plan, plan === 'Plus' ? '+ ' + rubles(plusFee) : '');
      if (plan === 'Base') {
        const price = document.createElement('mini-base-price');
        price.dataset.product = product.id;
        const caption = document.createElement('small');
        caption.append(price);
        choice.append(caption);
      }
      const purpose = document.createElement('small');
      purpose.className = 'plan-purpose';
      purpose.textContent = packages[plan].title;
      choice.append(purpose);
      get('.checkout-packages').append(choice);
    }
    const formatGroup = get('.checkout-formats div');
    if (product.formats.length > 1) {
      for (const format of product.formats) {
        const caption = format === 'Пластиковая' ? '+ ' + rubles(plasticFee) : 'Включена';
        formatGroup.append(radio('format', format, draft.format, formatLabel(format), caption));
      }
      if (draft.format === legacyFormat) {
        formatGroup.append(radio('format', legacyFormat, draft.format, legacyFormat, 'В ранее отправленной заявке'));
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
    const submit = get('.checkout-submit');
    const error = get('.checkout-error');
    const native = Boolean(options.post);
    promo.value = draft.promo;

    function selectedFormat() {
      if (draft.format === 'Пластиковая') return 'with_plastic';
      return draft.format === 'Виртуальная' ? 'virtual' : 'ask';
    }

    function extraFees() {
      return (draft.plan === 'Plus' ? plusFee : 0) + (draft.format === 'Пластиковая' ? plasticFee : 0);
    }

    function totalAmount() {
      if (serverQuote != null) return serverQuote;
      if (validation?.valid && Number.isSafeInteger(validation.final_price)) return validation.final_price;
      const base = window.EuroMiniPricing.basePrice(product);
      return base == null ? null : base + extraFees();
    }

    function total() {
      if (displayedAmount != null) return 'от ' + rubles(displayedAmount);
      return extraFees() ? 'База по запросу + ' + rubles(extraFees()) : 'По запросу';
    }

    function showReceipt() {
      const {id, price} = draft.receipt;
      get('.checkout-form').hidden = true;
      get('.checkout-receipt').hidden = false;
      const heading = get('.checkout-receipt h2');
      heading.textContent = 'Заявка №' + id + ' принята';
      get('.receipt-summary').textContent = [product.name, draft.plan, formatLabel(draft.format)].join(' · ');
      get('.receipt-total').textContent = Number.isSafeInteger(price) ? 'Сумма по заявке — ' + rubles(price) : 'Стоимость согласует менеджер.';
      if (draft.promo) get('.receipt-total').textContent += draft.receipt.promoApplied
        ? ' Скидка по промокоду учтена.' : ' Промокод передан менеджеру для уточнения.';
      const url = new URL(manager);
      url.searchParams.set('text', 'Здравствуйте! Моя заявка EuroCards №' + id + ' на ' + product.name + '.');
      get('.receipt-chat').href = url.href;
    }

    function message() {
      const lines = [
        'Здравствуйте! Хочу оформить заявку EuroCards.',
        'Карта: ' + [product.name, product.country].filter(Boolean).join(' · '),
        'Формат: ' + formatLabel(draft.format) + (draft.format === 'Пластиковая' ? ' (+' + rubles(plasticFee) + ')' : ''),
        'Сопровождение: ' + draft.plan + (draft.plan === 'Plus' ? ' (+' + rubles(plusFee) + ')' : ''),
        'Итого: ' + total()
      ];
      if (draft.promo.trim()) lines.push('Промокод для проверки: ' + draft.promo.trim());
      return lines.join('\n');
    }

    function update() {
      const planInfo = get('#plan-info');
      if (planInfo.textContent !== packages[draft.plan].description) planInfo.textContent = packages[draft.plan].description;
      displayedAmount = totalAmount();
      const amount = total();
      if (totalPrice.textContent !== amount) totalPrice.textContent = amount;
      const code = draft.promo.trim();
      const hint = get('#promo-response');
      hint.textContent = !code ? '' : product.id === 'uk' && code.toUpperCase() === 'EUROCARDS'
        ? 'Условия акции — скидка 50% на первый год платного тарифа Green Card. Менеджер уточнит, действует ли она для вас. Сопровождение оплачивается отдельно.'
        : validation?.message || (native ? 'Проверяем промокод…' : 'Код будет в заявке. Менеджер проверит, какая скидка доступна.');
      const url = new URL(manager);
      const reconciliation = draft.requestKey && !error.hidden ? '\nКод заявки для сверки: ' + draft.requestKey : '';
      url.searchParams.set('text', message() + reconciliation);
      send.href = url.href;
      copyStatus.textContent = '';
      manual.hidden = true;
    }

    async function validate(version) {
      try {
        const result = await options.post('promocodes/validate', {
          code: draft.promo.trim(), product_id: product.id, tier: draft.plan.toLowerCase(), format: selectedFormat()
        });
        if (version !== validationVersion || listeners.signal.aborted) return;
        validation = result;
      } catch {
        if (version !== validationVersion || listeners.signal.aborted) return;
        validation = {message: 'Сейчас код проверить не удалось. Менеджер уточнит условия.'};
      }
      update();
    }

    function refresh() {
      clearTimeout(checkTimer);
      validation = null;
      serverQuote = null;
      const version = ++validationVersion;
      const code = draft.promo.trim();
      if (native && code && !(product.id === 'uk' && code.toUpperCase() === 'EUROCARDS') && !draft.receipt) {
        checkTimer = setTimeout(() => validate(version), 400);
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
      const oldChoice = formatGroup.querySelector('input[value="' + legacyFormat + '"]');
      if (oldChoice) {
        oldChoice.closest('label').remove();
        if (draft.format === legacyFormat) draft.format = product.formats[0];
        formatGroup.querySelector('input[value="' + draft.format + '"]').checked = true;
      }
      draft.requestKey = null;
      draft.receipt = null;
      saveDraft(product, key, draft);
      error.hidden = true;
      send.hidden = native;
      refresh();
    }
    panel.addEventListener('change', event => {
      if (event.target.name === 'plan') draft.plan = event.target.value;
      else if (event.target.name === 'format') draft.format = event.target.value;
      else return;
      changed();
    }, on);
    promo.addEventListener('input', () => {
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
    submit.addEventListener('click', async () => {
      if (busy || draft.receipt || !confirmDisplayedPrice()) return;
      const saved = readDraft(product, key);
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
      const controls = panel.querySelectorAll('fieldset, #order-promo, .checkout-submit');
      controls.forEach(el => { el.disabled = true; });
      submit.textContent = 'Отправляем…';
      draft.requestKey ||= requestId();
      saveDraft(product, key, draft);
      const requestKey = draft.requestKey;
      try {
        const receipt = await options.post('orders/request', {
          bank_id: product.id, tier: draft.plan.toLowerCase(), format: selectedFormat(),
          promo_code: draft.promo.trim() || null, request_key: requestKey,
          expected_price: displayedAmount
        });
        if (!receipt?.id) throw new Error('Empty receipt');
        if (readDraft(product, key).requestKey !== requestKey) return;
        draft.receipt = {id: receipt.id, price: receipt.price, promoApplied: receipt.promo_applied};
        saveDraft(product, key, draft);
        if (!listeners.signal.aborted) {
          showReceipt();
          get('.checkout-receipt h2').focus();
        }
      } catch (failure) {
        if (listeners.signal.aborted) return;
        error.hidden = false;
        if (failure.status === 409) {
          if (Number.isSafeInteger(failure.detail?.price)) {
            serverQuote = failure.detail.price;
            validation = {message: 'Условия изменились. Проверьте новую сумму.'};
          } else refresh();
        }
        error.textContent = failure.status === 409
          ? 'Условия изменились. Проверьте обновлённый итог и нажмите «Отправить заявку» ещё раз.'
          : failure.status === 401 || failure.status === 403
          ? 'Сеанс Telegram закончился. Откройте приложение заново из бота или передайте заявку менеджеру.'
          : failure.status === 422 || failure.status === 400
          ? 'Проверьте выбранные условия и промокод. Можно сразу обсудить их с менеджером.'
          : 'Подтверждение пока не получено. Повторите отправку или уточните статус у менеджера.';
        send.hidden = false;
        send.textContent = 'Открыть чат с менеджером ↗';
        update();
      } finally {
        busy = false;
        submit.textContent = 'Отправить заявку';
        controls.forEach(el => { el.disabled = false; });
      }
    }, on);
    get('.receipt-another').addEventListener('click', () => {
      changed();
      get('.checkout-receipt').hidden = true;
      get('.checkout-form').hidden = false;
      submit.focus();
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
    if (native) get('.checkout-note').textContent = 'Бот зарегистрирует заявку с выбранными условиями. Менеджер свяжется с вами в Telegram. Оплата пока не требуется.';
    refresh();
    if (draft.receipt) showReceipt();
  }

  window.EuroMiniCheckout = {open, prefill, dispose() { release?.(); release = null; }};
})();
