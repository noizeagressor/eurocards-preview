(() => {
  'use strict';

  const main = document.querySelector('#mini-main');
  const products = window.EuroMiniProducts || [];
  const packages = window.EuroMiniPackages;
  const filters = [['all', 'Все'], ['travel', 'Поездки'], ['transfers', 'Переводы'], ['subscriptions', 'Подписки']];
  const accents = {
    onyx: 'onyx-stone.webp',
    travel: 'benefit-suitcase-cutout.webp',
    gold: 'catalog-accent-iban-swift.webp',
    ocean: 'catalog-accent-ach.webp',
    uk: 'catalog-accent-usdt.webp'
  };
  let filter = 'all';
  let active;
  let telegram;
  let catalogScroll = 0;
  const apiOrigin = document.querySelector('meta[name="eurocards-api"]')?.content;
  let checkoutAvailable = false;
  let onyxFormatSelection = false;
  let pendingReminderChange = Promise.resolve();
  let writeAccessGranted = false;

  function canSend() {
    return Boolean(checkoutAvailable && telegram?.initData && telegram?.initDataUnsafe?.user?.id);
  }

  async function checkCheckout() {
    if (!telegram?.initData || !telegram.initDataUnsafe?.user?.id || !apiOrigin?.startsWith('https://')) return;
    const timer = new AbortController();
    const timeout = setTimeout(() => timer.abort(), 1500);
    const started = performance.now();
    try {
      const response = await fetch(apiOrigin + '/api/v1/health', {
        signal: timer.signal, redirect: 'error', credentials: 'omit', cache: 'no-store', referrerPolicy: 'no-referrer'
      });
      if (response.ok && response.headers.get('content-type')?.includes('application/json')) {
        const info = await response.json();
        checkoutAvailable = info.checkout_version === 1 && info.pricing_version === 2 && info.bot_id === '8408096186';
        onyxFormatSelection = info.onyx_formats?.includes('with_plastic') === true;
        if (checkoutAvailable) window.EuroMiniPricing?.setServerTime(info.server_time, (started + performance.now()) / 2);
      }
    } catch { /* The manager chat is available while the order service is offline. */ }
    finally { clearTimeout(timeout); }
  }

  async function post(path, body, keepalive = false) {
    if (!canSend()) throw new Error('Telegram login required');
    const timer = new AbortController();
    const timeout = setTimeout(() => timer.abort(), 9000);
    try {
      const response = await fetch(apiOrigin + '/api/v1/' + path, {
        method: 'POST', credentials: 'omit', redirect: 'error', referrerPolicy: 'no-referrer',
        headers: {'Content-Type': 'application/json', 'X-Telegram-Init-Data': telegram.initData},
        body: JSON.stringify(body), signal: timer.signal, keepalive
      });
      if (!response.ok) {
        const error = new Error('Request failed');
        error.status = response.status;
        if (response.status === 409) {
          try { error.detail = (await response.json()).detail; } catch {}
        }
        throw error;
      }
      return await response.json();
    } finally { clearTimeout(timeout); }
  }

  function track(product, event) {
    if (canSend() && product) post('products/track-view', {product_id: product.id, event}, true).catch(() => {});
  }

  function html(value) {
    return String(value).replace(/[&<>"']/g, ch => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[ch]));
  }

  function arrow(back = false) {
    return `<svg class="arrow${back ? ' arrow-back' : ''}" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4.5 12h14M13 5.5l6.5 6.5-6.5 6.5"/></svg>`;
  }

  function art(product, eager = false) {
    const loading = eager ? 'eager' : 'lazy';
    const accent = accents[product.id];
    return `<div class="art art-${html(product.id)}" aria-hidden="true">
      <div class="art-object">
        <img class="card-face" src="${html(product.asset)}" alt="" width="1104" height="696" loading="${loading}" decoding="async">
        ${accent ? `<img class="art-accent" src="assets/${accent}" alt="" loading="${loading}" decoding="async">` : ''}
      </div>
    </div>`;
  }

  function tile(product) {
    const featured = product.id === 'onyx' && filter === 'all';
    return `<a class="offer tone-${product.id}${featured ? ' offer-featured' : ''}" id="offer-${product.id}" href="#card/${product.id}" aria-labelledby="name-${product.id} price-${product.id}">
      ${art(product, featured)}
      <div class="offer-copy">
        ${product.country ? `<p class="country">${html(product.country)}</p>` : ''}
        <h2 id="name-${product.id}">${html(product.name)}</h2>
        <p class="summary">${html(product.summary)}</p>
        <div class="offer-bottom"><mini-base-price data-product="${product.id}" id="price-${product.id}" class="offer-price"></mini-base-price>
          <span class="offer-forward" aria-hidden="true">${featured ? '<span>Условия карты</span>' : ''}${arrow()}</span></div>
      </div>
    </a>`;
  }

  function updateList() {
    const visible = products.filter(product => filter === 'all' || product.filters.includes(filter));
    const grid = main.querySelector('.offer-grid');
    grid.dataset.count = visible.length;
    grid.innerHTML = visible.map(tile).join('');
    main.querySelectorAll('[data-filter]').forEach(button => button.setAttribute('aria-pressed', String(button.dataset.filter === filter)));
    main.querySelector('#filter-status').textContent = 'Показано карт: ' + visible.length;
  }

  function catalog() {
    main.innerHTML = `<div class="catalog-head">
      <h1 tabindex="-1">Зарубежные карты</h1>
      <p>Подберите карту для поездок, подписок и&nbsp;переводов.</p>
    </div>
    <div class="filters" role="group" aria-label="Для чего нужна карта">
      ${filters.map(([id, label]) => `<button type="button" data-filter="${id}" aria-pressed="${id === filter}">${label}</button>`).join('')}
    </div>
    <p class="sr-only" id="filter-status" role="status"></p><div class="offer-grid"></div>`;
    updateList();
  }

  function backLink(product) {
    return `<a class="back-link" href="${product ? '#card/' + product.id : '#catalog'}" data-back>${arrow(true)}${product ? 'К условиям карты' : 'Все карты'}</a>`;
  }

  function attachReminder(product) {
    if (!canSend() || !['gold', 'ocean', 'uk'].includes(product.id)) return;
    const box = document.createElement('div');
    box.className = 'card-reminder';
    box.hidden = true;
    box.innerHTML = `<button type="button" class="reminder-button" aria-describedby="reminder-note">
      <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9"/><path d="M10 20a2 2 0 0 0 4 0"/></svg>
      <span></span></button><p id="reminder-note" role="status"></p>
      <div class="reminder-terms" id="reminder-terms" hidden>
        <p><strong>Скидка 10% на сопровождение Base или Plus.</strong> Код действует 30 минут с момента выдачи.</p>
        <p class="reminder-format"></p>
        <div class="reminder-actions">
          <button type="button" class="secondary-button reminder-confirm">Получить напоминание</button>
          <button type="button" class="reminder-dismiss">Закрыть</button>
        </div>
      </div>`;
    main.querySelector('.purchase').append(box);
    const button = box.querySelector('button');
    const label = button.querySelector('span');
    const note = box.querySelector('p');
    const terms = box.querySelector('.reminder-terms');
    const confirm = box.querySelector('.reminder-confirm');
    const dismiss = box.querySelector('.reminder-dismiss');
    box.querySelector('.reminder-format').textContent = product.formats.includes('Пластиковая')
      ? 'Доплата за пластик — 12 000 ₽ по обычной цене.' : 'У этой карты только виртуальный формат.';
    let state;

    function disclosure(open) {
      terms.hidden = !open;
      if (state === 'available') {
        button.setAttribute('aria-controls', terms.id);
        button.setAttribute('aria-expanded', String(open));
      } else {
        button.removeAttribute('aria-controls');
        button.removeAttribute('aria-expanded');
      }
    }

    function closeTerms() {
      disclosure(false);
      note.textContent = 'Одно сообщение в Telegram с предложением по этой карте.';
      button.focus();
    }

    function show(result, canceled = false) {
      if (!box.isConnected) return;
      if (result?.product_id !== product.id || !['available', 'scheduled', 'unavailable'].includes(result.state)) {
        throw new Error('Invalid reminder status');
      }
      state = result.state;
      const restoreFocus = terms.contains(document.activeElement);
      disclosure(false);
      box.hidden = false;
      button.hidden = state === 'unavailable';
      button.disabled = false;
      if (state === 'available') {
        label.textContent = 'Напомнить завтра';
        note.textContent = canceled ? 'Напоминание отменено.' : 'Одно сообщение в Telegram с предложением по этой карте.';
      } else if (state === 'scheduled') {
        label.textContent = 'Отменить напоминание';
        note.textContent = 'Напоминание запланировано. Вы получите одно сообщение в Telegram.';
      } else {
        const reasons = {
          sent: 'Бот уже отправил вам напоминание в Telegram.',
          another_scheduled: 'У вас уже запланировано напоминание по другой карте.'
        };
        note.textContent = reasons[result.reason] || 'Сейчас напоминание по этой карте недоступно.';
      }
      if (restoreFocus && !button.hidden) button.focus();
    }

    function retry() {
      if (!box.isConnected) return;
      state = 'unknown';
      disclosure(false);
      box.hidden = false;
      button.hidden = false;
      button.disabled = false;
      label.textContent = 'Проверить напоминание';
      note.textContent = 'Не удалось узнать, запланировано ли сообщение.';
    }

    async function read() {
      button.disabled = true;
      await pendingReminderChange;
      if (!box.isConnected) return;
      try {
        show(await post('products/reminder-status', {product_id: product.id}));
      } catch (error) {
        if (error.status === 401 || error.status === 403 || error.status === 404) box.hidden = true;
        else retry();
      }
    }

    async function setReminder(enabled) {
      try {
        if (enabled && !writeAccessGranted && !telegram.initDataUnsafe.user.allows_write_to_pm &&
            telegram.isVersionAtLeast?.('6.9') && telegram.requestWriteAccess) {
          writeAccessGranted = await new Promise(resolve => telegram.requestWriteAccess(resolve));
          if (!box.isConnected) return;
          if (!writeAccessGranted) {
            button.disabled = false;
            note.textContent = 'Чтобы получить напоминание, разрешите боту отправить вам сообщение в Telegram.';
            return;
          }
        }
        const result = await post('products/reminder', {product_id: product.id, enabled});
        show(result, !enabled);
      } catch { retry(); }
      finally {
        confirm.disabled = false;
        dismiss.disabled = false;
      }
    }

    button.addEventListener('click', () => {
      if (button.disabled) return;
      if (state === 'unknown') { read(); return; }
      if (state === 'available') {
        if (!terms.hidden) { closeTerms(); return; }
        disclosure(true);
        note.textContent = 'Примерно через сутки бот пришлёт одно сообщение с кодом для ' + product.name + '.';
        confirm.focus();
        return;
      }
      button.disabled = true;
      pendingReminderChange = setReminder(false);
    });
    confirm.addEventListener('click', () => {
      if (state !== 'available' || terms.hidden || confirm.disabled) return;
      button.disabled = confirm.disabled = dismiss.disabled = true;
      pendingReminderChange = setReminder(true);
    });
    dismiss.addEventListener('click', closeTerms);
    terms.addEventListener('keydown', event => {
      if (event.key === 'Escape' && !dismiss.disabled) closeTerms();
    });
    read();
  }

  function detail(product) {
    main.innerHTML = `${backLink()}<article class="detail tone-${product.id}">
      <div class="detail-hero tone-${product.id}">${art(product, true)}
        <div class="detail-title">${product.country ? `<p class="country">${html(product.country)}</p>` : ''}
          <h1 tabindex="-1">${html(product.name)}</h1><p class="summary">${html(product.summary)}</p>
          <button type="button" class="package-jump">Сравнить Base и Plus ${arrow()}</button></div>
      </div>
      <div class="detail-body">
        ${product.facts.length || product.highlights.length ? `<section class="conditions"><h2>Возможности карты</h2>
          <ul class="highlights">${product.highlights.map(text => `<li>${html(text)}</li>`).join('')}</ul>
          <dl class="facts">${product.facts.map(([label, value]) => `<div><dt>${html(label)}</dt><dd>${html(value)}</dd></div>`).join('')}</dl>
        </section>` : ''}
        <section class="purchase" aria-labelledby="packages-heading">
          <div class="package-cover"><img src="assets/telegram-packages.jpg" width="1200" height="600" loading="lazy" decoding="async" alt="">
            <h2 id="packages-heading" tabindex="-1">Пакеты<br>EuroCards</h2></div>
          ${Object.entries(packages).map(([name, plan]) => `<div class="package-summary">
            <div class="purchase-line"><h3>${name}</h3>${name === 'Base' ? `<strong><mini-base-price data-product="${product.id}"></mini-base-price></strong>` : `<strong>+${window.EuroMiniPricing.plusFee.toLocaleString('ru-RU')} ₽</strong>`}</div>
            <p class="package-title">${html(plan.title)}</p><p>${html(plan.description)}</p>
          </div>`).join('')}
          <a class="primary-button" href="#order/${product.id}">Оформить заявку ${arrow()}</a>
        </section>
      </div>
    </article>`;
    main.querySelector('.package-jump').addEventListener('click', () => {
      const heading = document.getElementById('packages-heading');
      heading.scrollIntoView({block: 'start'});
      heading.focus({preventScroll: true});
    });
    attachReminder(product);
  }

  function route() {
    const match = /^#(card|order)\/([a-z]+)$/.exec(location.hash);
    const product = match && products.find(item => item.id === match[2]);
    return product ? { screen: match[1], product } : { screen: 'catalog' };
  }

  function parentHash() {
    return active?.screen === 'order' ? '#card/' + active.product.id : '#catalog';
  }

  function go(hash, replace = false) {
    if (hash === location.hash) return;
    const parent = active?.screen === 'card' ? '#card/' + active.product.id : '#catalog';
    const state = { euroParent: replace ? null : parent };
    const method = replace ? 'replaceState' : 'pushState';
    history[method](state, '', hash);
    render();
  }

  function back() {
    const target = parentHash();
    if (history.state?.euroParent === target) history.back();
    else go(target, true);
  }

  function paintTelegramBack() {
    if (!telegram?.isVersionAtLeast?.('6.1') || !telegram.BackButton) return;
    if (active?.screen === 'catalog') telegram.BackButton.hide();
    else telegram.BackButton.show();
  }

  function render() {
    const last = active;
    active = route();
    const { screen, product } = active;
    if (last?.screen === screen && last?.product === product) return;
    if (last?.screen === 'catalog' && screen !== 'catalog') catalogScroll = window.scrollY;
    if (last?.screen === 'order') window.EuroMiniCheckout?.dispose?.();
    document.title = (screen === 'order' ? 'Заявка на ' + product.name : product?.name || 'Зарубежные карты') + ' · EuroCards';
    main.dataset.screen = screen;
    if (!products.length) {
      main.innerHTML = '<h1>Не удалось открыть каталог</h1><p>Обновите страницу или <a href="https://t.me/vladethlemon">напишите в поддержку</a>.</p>';
      return;
    }
    if (screen === 'catalog') catalog();
    else if (screen === 'card') { detail(product); track(product, 'view'); }
    else {
      track(product, 'checkout');
      main.innerHTML = `${backLink(product)}<div id="order-content"></div>`;
      const box = document.querySelector('#order-content');
      if (window.EuroMiniCheckout) window.EuroMiniCheckout.open(product, box, {
        telegram, post: canSend() && (product.id !== 'onyx' || onyxFormatSelection) ? post : null, track: () => track(product, 'handoff')
      });
      else box.innerHTML = '<h1>Заявка временно недоступна</h1><p><a href="https://t.me/vladethlemon">Написать консультанту</a></p>';
    }
    paintTelegramBack();
    if (!last) return;
    if (screen === 'catalog' && last.product) {
      window.scrollTo(0, catalogScroll);
      (document.getElementById('offer-' + last.product.id) || main).focus({ preventScroll: true });
    } else {
      window.scrollTo(0, 0);
      const heading = main.querySelector('h1') || main;
      heading.tabIndex = -1;
      heading.focus({ preventScroll: true });
    }
  }

  function attachTelegram() {
    const app = window.Telegram?.WebApp;
    if (!app || telegram || (!app.initData && (!app.platform || app.platform === 'unknown'))) return;
    telegram = app;
    if (app.isVersionAtLeast?.('6.1')) app.BackButton?.onClick(back);
    app.ready();
    app.expand();
  }

  function readLaunchLink() {
    const url = new URL(location.href);
    if (!url.searchParams.has('open') && !url.searchParams.has('promo')) return;
    const match = /^(card|order)\/([a-z]+)$/.exec(url.searchParams.get('open') || '');
    const product = match && products.find(item => item.id === match[2]);
    if (product) {
      const promo = (url.searchParams.get('promo') || '').trim().slice(0, 64);
      if (promo) window.EuroMiniCheckout.prefill(product, promo, telegram);
      url.hash = match[0];
    }
    url.searchParams.delete('open');
    url.searchParams.delete('promo');
    history.replaceState(history.state, '', url.pathname + url.search + url.hash);
  }

  main.addEventListener('basepricechange', event => {
    const featured = event.target.closest('.offer-featured');
    if (!featured) return;
    const {product, amount} = event.detail;
    const saving = product.price - amount;
    featured.querySelector('.summary').textContent = product.summary + (saving > 0
      ? ' Скидка ' + saving.toLocaleString('ru-RU') + ' ₽ на Base и Plus.' : '');
  });

  document.addEventListener('click', event => {
    const button = event.target.closest('[data-filter]');
    if (button) {
      filter = button.dataset.filter;
      updateList();
      return;
    }
    const link = event.target.closest('a');
    if (!link || event.defaultPrevented || event.ctrlKey || event.shiftKey || event.altKey || event.metaKey || event.button !== 0) return;
    if (link.classList.contains('skip')) {
      event.preventDefault();
      main.focus();
    } else if (link.hasAttribute('data-support') && telegram?.isVersionAtLeast?.('6.1')) {
      event.preventDefault();
      track(active?.product, 'handoff');
      telegram.openTelegramLink(link.href);
    } else if (link.hasAttribute('data-back')) {
      event.preventDefault();
      back();
    } else if (/^#(catalog$|card\/|order\/)/.test(link.getAttribute('href') || '')) {
      event.preventDefault();
      go(link.hash);
    }
  });
  window.addEventListener('popstate', render);
  window.addEventListener('hashchange', render);
  window.addEventListener('pageshow', event => { if (event.persisted && checkoutAvailable) checkCheckout(); });
  document.addEventListener('visibilitychange', () => { if (!document.hidden && checkoutAvailable) checkCheckout(); });
  attachTelegram();
  readLaunchLink();
  checkCheckout().then(render);
})();
