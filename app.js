(() => {
  'use strict';

  const main = document.querySelector('#mini-main');
  const products = window.EuroMiniProducts || [];
  const filters = [['all', 'Все'], ['travel', 'Поездки'], ['transfers', 'Переводы'], ['subscriptions', 'Подписки']];
  const accents = {
    travel: 'benefit-suitcase-cutout.webp',
    gold: 'catalog-accent-iban-swift.webp',
    ocean: 'catalog-accent-ach.webp',
    uk: 'catalog-accent-usdt.webp'
  };
  const currency = new Intl.NumberFormat('ru-RU', { style: 'currency', currency: 'RUB', maximumFractionDigits: 0 });
  const darkPreference = matchMedia('(prefers-color-scheme: dark)');
  let filter = 'all';
  let active;
  let telegram;
  let catalogScroll = 0;

  function html(value) {
    return String(value).replace(/[&<>"']/g, ch => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[ch]));
  }

  function price(product) {
    return product.price == null ? 'По запросу' : 'от ' + currency.format(product.price);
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
    const featured = product.id === 'travel' && filter === 'all';
    return `<a class="offer tone-${product.id}${featured ? ' offer-featured' : ''}" id="offer-${product.id}" href="#card/${product.id}" aria-labelledby="name-${product.id} price-${product.id}">
      ${art(product, featured)}
      <div class="offer-copy">
        ${product.country ? `<p class="country">${html(product.country)}</p>` : ''}
        <h2 id="name-${product.id}">${html(product.name)}</h2>
        <p class="summary">${html(product.summary)}</p>
        <div class="offer-bottom"><span id="price-${product.id}" class="offer-price">${price(product)}</span>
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

  function detail(product) {
    main.innerHTML = `${backLink()}<article class="detail tone-${product.id}">
      <div class="detail-hero">${art(product, true)}
        <div class="detail-title">${product.country ? `<p class="country">${html(product.country)}</p>` : ''}
          <h1 tabindex="-1">${html(product.name)}</h1><p class="summary">${html(product.summary)}</p></div>
      </div>
      <div class="detail-body">
        ${product.facts.length || product.highlights.length ? `<section class="conditions"><h2>Возможности карты</h2>
          <ul class="highlights">${product.highlights.map(text => `<li>${html(text)}</li>`).join('')}</ul>
          <dl class="facts">${product.facts.map(([label, value]) => `<div><dt>${html(label)}</dt><dd>${html(value)}</dd></div>`).join('')}</dl>
        </section>` : ''}
        <div class="purchase"><div class="purchase-line"><span>Сопровождение Base</span><strong>${price(product)}</strong></div>
          <a class="primary-button" href="#order/${product.id}">Оформить заявку ${arrow()}</a>
        </div>
      </div>
    </article>`;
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
    else if (screen === 'card') detail(product);
    else {
      main.innerHTML = `${backLink(product)}<div id="order-content"></div>`;
      const box = document.querySelector('#order-content');
      if (window.EuroMiniCheckout) window.EuroMiniCheckout.open(product, box, {
        back, home: () => go('#catalog', true), get telegram() { return telegram; }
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

  function theme() {
    const dark = telegram ? telegram.colorScheme === 'dark' : darkPreference.matches;
    document.documentElement.dataset.theme = dark ? 'dark' : 'light';
    const color = dark ? '#151922' : '#f6f7fa';
    document.querySelector('meta[name="theme-color"]').content = color;
    if (telegram?.isVersionAtLeast?.('6.9')) telegram.setHeaderColor(color);
    if (telegram?.isVersionAtLeast?.('6.1')) telegram.setBackgroundColor(color);
  }

  function attachTelegram() {
    const app = window.Telegram?.WebApp;
    if (!app || telegram || (!app.initData && (!app.platform || app.platform === 'unknown'))) return;
    telegram = app;
    telegram.onEvent?.('themeChanged', theme);
    if (app.isVersionAtLeast?.('6.1')) app.BackButton?.onClick(back);
    theme();
    paintTelegramBack();
    app.ready();
    app.expand();
  }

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
  darkPreference.addEventListener('change', theme);
  theme();
  render();
  attachTelegram();
})();
