(() => {
  'use strict';

  const main = document.querySelector('#mini-main');
  const products = window.EuroMiniProducts || [];
  const filters = [['all', 'Все'], ['travel', 'Поездки'], ['subscriptions', 'Подписки'],
    ['europe', 'Переводы в €'], ['us', 'Выплаты из США'], ['physical', 'С пластиком']];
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
    const guest = path.startsWith('web/');
    if (!guest && !canSend()) throw new Error('Telegram login required');
    const timer = new AbortController();
    const timeout = setTimeout(() => timer.abort(), 9000);
    try {
      const response = await fetch(apiOrigin + '/api/v1/' + path, {
        method: 'POST', credentials: 'omit', redirect: 'error', referrerPolicy: 'no-referrer',
        headers: guest ? {'Content-Type': 'application/json'} :
          {'Content-Type': 'application/json', 'X-Telegram-Init-Data': telegram.initData},
        body: JSON.stringify(body), signal: timer.signal, keepalive
      });
      if (!response.ok) {
        const error = new Error('Request failed');
        error.status = response.status;
        if ([409, 422, 429].includes(response.status)) {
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
    return `<div class="art art-${html(product.id)}">${window.euroArtwork(product, eager)}</div>`;
  }

  function tile(product) {
    const featured = product.id === 'onyx' && filter === 'all';
    return `<a class="offer tone-${product.id}${featured ? ' offer-featured' : ''}" id="offer-${product.id}" href="#card/${product.id}" aria-labelledby="name-${product.id} price-${product.id}" aria-describedby="offer-info-${product.id}">
      ${art(product, featured)}
      <div class="offer-copy">
        <div class="offer-meta">
          <p class="country"><span aria-hidden="true" class="flag flag-${html(product.flag)}"></span><span class="country-label">${window.euroRegionLabel(product)}</span></p>
          <div class="offer-wallets">${window.euroWalletLogos(product.wallets)}</div>
        </div>
        <h2 id="name-${product.id}">${html(product.name)}</h2>
        <p class="summary">${html(product.purpose?.[filter] || product.miniSummary || product.summary)}</p>
        <div class="offer-info" id="offer-info-${product.id}">
          ${product.creditBin ? `<span class="country"><span aria-hidden="true" class="flag flag-${html(product.binFlag)}"></span><strong>Кредитный BIN</strong> ${html(product.bin)}</span>` : ''}
          <span>${html(product.formatShort)}</span>
        </div>
        <div class="offer-bottom"><mini-base-price data-product="${product.id}" id="price-${product.id}" class="offer-price"></mini-base-price>
          <span class="offer-forward" aria-hidden="true">${featured ? '<span>Условия карты</span>' : ''}${arrow()}</span></div>
      </div>
    </a>`;
  }

  function updateList() {
    const visible = window.euroCardsFor(products, filter);
    const grid = main.querySelector('.offer-grid');
    grid.dataset.count = visible.length;
    grid.innerHTML = visible.map(tile).join('');
    main.querySelectorAll('[data-filter]').forEach(button => button.setAttribute('aria-pressed', String(button.dataset.filter === filter)));
    main.querySelector('#filter-status').textContent = 'Показано карт: ' + visible.length;
  }

  function catalog() {
    main.innerHTML = `<div class="catalog-head">
      <h1 tabindex="-1">Зарубежные карты</h1>
      <p>Пополнение из банков РФ через партнёров. Цены указаны за сопровождение.</p>
      <button type="button" id="finder-launch" aria-haspopup="dialog" aria-controls="finder-dialog">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M3 7h9m5 0h4M3 17h4m5 0h9"/><circle cx="14.5" cy="7" r="2.5"/><circle cx="9.5" cy="17" r="2.5"/></svg>
        Подобрать карту ${arrow()}
      </button>
    </div>
    <div class="filters" role="group" aria-label="Для чего нужна карта">
      ${filters.map(([id, label]) => `<button type="button" data-filter="${id}" aria-pressed="${id === filter}">${label}</button>`).join('')}
    </div>
    <p class="sr-only" id="filter-status" role="status"></p><div class="offer-grid"></div>`;
    updateList();
  }

  function backLink() {
    const target = parentHash();
    const label = {catalog: 'Все карты', card: 'К условиям карты', packages: 'К выбору пакета', format: 'К формату карты', order: 'К итогу заявки'}[target.slice(1).split('/')[0]];
    return `<a class="back-link" href="${target}" data-back>${arrow(true)}${label}</a>`;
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
    main.querySelector('.checkout-form').append(box);
    const button = box.querySelector('button');
    const label = button.querySelector('span');
    const note = box.querySelector('p');
    const terms = box.querySelector('.reminder-terms');
    const confirm = box.querySelector('.reminder-confirm');
    const dismiss = box.querySelector('.reminder-dismiss');
    box.querySelector('.reminder-format').textContent = product.formats.includes('Пластиковая')
      ? 'Пластик стоит дополнительно 12 000 ₽ по обычной цене.' : 'У этой карты только виртуальный формат.';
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
    const specs = [
      [product.creditBin ? 'Кредитный BIN' : 'Страна выпуска (BIN)', product.bin, product.binFlag],
      ['Формат карты', product.format],
      ['Юрисдикция сервиса', product.jurisdiction, product.flag]
    ];
    const row = ([label, value, flag]) => {
      const title = product.id === 'onyx' && window.euroVisaTier(label);
      const content = flag ? `<span class="country"><span aria-hidden="true" class="flag flag-${html(flag)}"></span>${html(value)}</span>` : html(value);
      return `<div><dt>${title || html(label)}</dt><dd>${content}</dd></div>`;
    };
    main.innerHTML = `${backLink()}<article class="detail tone-${product.id}">
      <header class="detail-hero">${art(product, true)}
        <div class="detail-title">
          <h1 tabindex="-1">${html(product.name)}</h1>
          <p class="summary">${html(product.description)}</p>
          <ul class="highlights">${product.highlights.map(text => `<li>${html(text)}</li>`).join('')}</ul>
        </div>
      </header>
      <dl class="detail-specs">
        ${specs.filter(([, value]) => value).map(row).join('')}
        ${product.wallets.length ? `<div><dt>Оплата телефоном</dt><dd class="detail-wallets">${window.euroWalletLogos(product.wallets)}</dd></div>` : ''}
        ${row(['Реквизиты и переводы', product.transfers])}
      </dl>
      <div class="detail-body">
        <dl class="facts">${product.facts.map(row).join('')}</dl>
        ${product.fees.length ? `<section class="detail-fees">
          <h2>${html(product.feeTitle || 'Тарифы и комиссии')}</h2>
          ${product.feeScope ? `<p>${html(product.feeScope)}</p>` : ''}
          <dl>${product.fees.map(row).join('')}</dl>
          ${product.feeNote ? `<p>${html(product.feeNote)}</p>` : ''}
        </section>` : ''}
      </div>
      <p class="detail-notice">Выпуск карты зависит от решения финансовой организации. Дизайн карты показан для примера.</p>
      <footer class="detail-purchase">
        <div><mini-base-price class="offer-price" data-product="${product.id}"></mini-base-price></div>
        <a class="primary-button choose-package" href="#packages/${product.id}">Выбрать пакет ${arrow()}</a>
      </footer>
    </article>`;
  }

  function route() {
    const match = /^#(card|packages|format|order)\/([a-z]+)$/.exec(location.hash);
    const product = match && products.find(item => item.id === match[2] || item.catalogId === match[2]);
    return product ? { screen: match[1], product } : { screen: 'catalog' };
  }

  function parentHash() {
    const {screen, product} = active || {};
    if (!product || screen === 'card') return '#catalog';
    if (history.state?.euroEdit) return '#order/' + product.id;
    if (screen === 'order' && window.EuroMiniCheckout?.requiresSummary(product, telegram)) return '#card/' + product.id;
    const parent = {packages: 'card', format: 'packages', order: product.formats.length > 1 ? 'format' : 'packages'}[screen];
    return '#' + parent + '/' + product.id;
  }

  function go(hash, replace = false, edit = false) {
    if (hash === location.hash) return;
    const parent = active?.product ? '#' + active.screen + '/' + active.product.id : '#catalog';
    const state = {euroParent: replace ? null : parent, euroEdit: edit};
    const method = replace ? 'replaceState' : 'pushState';
    history[method](state, '', hash);
    render();
  }

  function back() {
    const finder = document.getElementById('finder-dialog');
    if (finder?.open) { finder.close(); return; }
    const target = parentHash();
    if (history.state?.euroParent === target) history.back();
    else go(target, true);
  }

  function paintTelegramBack() {
    if (!telegram?.isVersionAtLeast?.('6.1') || !telegram.BackButton) return;
    if (active?.screen === 'catalog' && !document.getElementById('finder-dialog')?.open) telegram.BackButton.hide();
    else telegram.BackButton.show();
  }

  function render() {
    const last = active;
    active = route();
    const { screen, product } = active;
    if (screen !== 'catalog') document.getElementById('finder-dialog')?.close();
    if (screen === 'format' && product.formats.length === 1) {
      go('#order/' + product.id, true);
      return;
    }
    if (last?.screen === screen && last?.product === product) return;
    if (last?.screen === 'catalog' && screen !== 'catalog') catalogScroll = window.scrollY;
    window.EuroMiniCheckout?.dispose?.();
    if (['packages', 'format'].includes(screen) && window.EuroMiniCheckout?.requiresSummary(product, telegram)) {
      go('#order/' + product.id, true);
      return;
    }
    document.title = (screen === 'order' ? 'Заявка на ' + product.name : product?.name || 'Зарубежные карты') + ' · EuroCards';
    main.dataset.screen = screen;
    if (!products.length) {
      main.innerHTML = '<h1>Не удалось открыть каталог</h1><p>Обновите страницу или <a href="https://t.me/vladethlemon">напишите в поддержку</a>.</p>';
      return;
    }
    if (screen === 'catalog') catalog();
    else if (screen === 'card') { detail(product); track(product, 'view'); }
    else {
      if (!last || !['packages', 'format', 'order'].includes(last.screen) || last.product !== product) track(product, 'checkout');
      main.innerHTML = `${backLink()}<div id="order-content"></div>`;
      const box = document.querySelector('#order-content');
      if (window.EuroMiniCheckout) window.EuroMiniCheckout.open(product, box, {
        screen, editing: Boolean(history.state?.euroEdit), telegram,
        guest: !telegram?.initData,
        post: !telegram?.initData || (canSend() && (product.id !== 'onyx' || onyxFormatSelection)) ? post : null,
        track: () => track(product, 'handoff'), back,
        restart: () => go('#packages/' + product.id, true),
        updateBack: () => { main.querySelector('.back-link').outerHTML = backLink(); },
        sync: () => {
          if (active?.product !== product || active.screen === 'card') return;
          active = undefined;
          render();
        }
      });
      else box.innerHTML = '<h1>Заявка временно недоступна</h1><p><a href="https://t.me/vladethlemon">Написать консультанту</a></p>';
      if (screen === 'packages' && box.querySelector('.checkout-form')) attachReminder(product);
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

  document.addEventListener('finderstate', paintTelegramBack);
  document.addEventListener('findercard', event => {
    filter = 'all';
    go('#card/' + event.detail);
  });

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
    const match = /^(card|packages|format|order)\/([a-z]+)$/.exec(url.searchParams.get('open') || url.hash.slice(1));
    const product = match && products.find(item => item.id === match[2] || item.catalogId === match[2]);
    if (product) {
      const promo = (url.searchParams.get('promo') || '').trim().slice(0, 64);
      if (promo) window.EuroMiniCheckout.prefill(product, promo, telegram);
      url.hash = match[1] + '/' + product.id;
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
    featured.querySelector('.summary').textContent = (product.miniSummary || product.summary) + (saving > 0
      ? ' Скидка ' + saving.toLocaleString('ru-RU') + ' ₽.' : '');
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
    } else if (/^#(catalog$|card\/|packages\/|format\/|order\/)/.test(link.getAttribute('href') || '')) {
      event.preventDefault();
      go(link.hash, false, link.hasAttribute('data-edit'));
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
