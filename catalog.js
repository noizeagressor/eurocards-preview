(() => {
  'use strict';

  const products = window.EuroCardCatalog;

  window.euroCardsProducts = products;
  const grid = document.getElementById('product-grid');
  const filters = document.getElementById('filters');
  const dialog = document.getElementById('product-dialog');
  if (!grid || !filters || !dialog) return;

  const arrow = '<svg class="icon" aria-hidden="true"><use href="#i-diagonal"/></svg>';
  const closeButton = '<button type="button" class="dialog-close" data-dismiss aria-label="Закрыть окно"><svg class="icon" aria-hidden="true"><use href="#i-close"/></svg></button>';
  let opener;
  let comparisonScroll = 0;
  let issueFormat = '';
  const required = new Set();
  const formats = [
    ['', 'Любой формат'], ['physical', 'С пластиком'], ['virtualOnly', 'Только виртуальный выпуск']
  ];
  const capabilities = [
    ['sepa', 'SEPA в евро'], ['iban', 'Европейский IBAN'], ['swift', 'Переводы SWIFT'],
    ['ach', 'Получать USD по ACH'], ['wire', 'Wire внутри США'], ['rubTopup', 'Пополнение из банков РФ']
  ];
  const comparisonRows = [
    ['Для чего', 'task'], ['Формат выпуска', 'format'], ['Реквизиты и переводы', 'transfers'],
    ['Пополнение', 'fundingShort'], ['Оплата телефоном', 'wallets'],
    ['Страна выпуска (BIN)', 'bin'], ['Комиссии', 'feeShort']
  ];

  const sceneAccents = {
    orange: ['mailer', 'cashback', 'ach'],
    gold: ['mailer', 'iban-swift'],
    ocean: ['us', 'ach'],
    ruby: ['usdc', 'usdt'], green: ['usdt'], onyx: ['stone', 'cashback', 'ach']
  };

  function artwork(product) {
    const [back, ...front] = sceneAccents[product.id];
    const accent = (asset, layer) => `<img class="product-accent accent-${layer} accent-${asset}" src="assets/${asset === 'stone' ? 'onyx-stone' : 'catalog-accent-' + asset}.webp" alt="" loading="lazy" decoding="async" draggable="false">`;
    return `<span class="product-stage" aria-hidden="true"><span class="product-model">
      ${accent(back, 'back')}
      <img class="product-face" src="${product.face || 'assets/catalog-' + product.id + '-face.webp'}" alt="" width="1104" height="696" loading="lazy" decoding="async" draggable="false">
      ${front.map(asset => accent(asset, 'front')).join('')}
    </span></span>`;
  }

  function countryLabel(product) {
    return `<span class="product-country"><span aria-hidden="true" class="flag flag-${product.flag}"></span>${product.country}</span>`;
  }

  function wallets(product) {
    return `<span class="catalog-wallets">${window.euroWalletLogos(product.wallets)}</span>`;
  }

  function benefits(facts) {
    return `<ul class="catalog-highlights">${facts.map(fact => `<li>${fact}</li>`).join('')}</ul>`;
  }

  function checkoutUrl(product) {
    const id = {orange: 'travel', green: 'uk'}[product.id] || product.id;
    const promo = new URLSearchParams(location.search).get('promo')?.trim().slice(0, 64);
    const query = new URLSearchParams({card: id});
    if (promo) query.set('promo', promo);
    return 'checkout.html?' + query;
  }

  function showProducts(filter) {
    const overview = filter === 'all';
    const visible = overview ? products : products
      .filter(product => product.filters.includes(filter))
      .sort((a, b) => Number(b.primaryFilter === filter) - Number(a.primaryFilter === filter));
    grid.classList.toggle('catalog-filtered', !overview);
    grid.innerHTML = visible.map(product => {
      const featured = overview && product.id === 'onyx';
      const facts = product.highlights.slice(0, overview ? 3 : 2);
      if (product.criteria.includes('rubTopup') && !facts.some(fact => /банков РФ|банка РФ/i.test(fact))) {
        facts.push('Пополнение из банков РФ через партнёров');
      }
      return `
      <article class="product-tile catalog-${product.id}${featured ? ' catalog-featured' : ''}" aria-labelledby="tile-${product.id}">
        <div class="catalog-scene">
          ${artwork(product)}
          ${featured ? `<a class="catalog-service-link" href="#services">
            <span class="catalog-service-marks" aria-hidden="true"><img src="assets/services/chatgpt.webp" alt=""><img src="assets/services/booking.webp" alt=""><img src="assets/services/uber.webp" alt=""></span>
            <span>Подобрать по сервису</span>${arrow}
          </a>` : ''}
        </div>
        <div class="product-body">
          <div class="catalog-meta">${countryLabel(product)}
            ${wallets(product)}
          </div>
          <h3 class="product-title" id="tile-${product.id}">${product.name}</h3>
          <p class="product-copy">${product.summary}</p>
          ${benefits(facts)}
          <div class="catalog-order">
            <div class="product-price"><strong>${product.price}</strong>${product.paused ? '' : '<small>Сопровождение Base</small>'}</div>
            <div class="catalog-actions">
              ${product.paused ? '' : `<a class="catalog-apply" href="${checkoutUrl(product)}" aria-label="Оформить ${product.name} на сайте">Оформить карту</a>`}
              <button class="catalog-conditions" type="button" data-product="${product.id}" aria-haspopup="dialog" aria-controls="product-dialog" aria-label="Условия ${product.name}">Условия ${arrow}</button>
            </div>
          </div>
        </div>
      </article>`;
    }).join('');
    const count = document.getElementById('catalog-count');
    if (count) count.textContent = `Показано карт: ${visible.length} из ${products.length}.`;
    filters.querySelectorAll('[data-filter]').forEach(button => {
      button.setAttribute('aria-pressed', String(button.dataset.filter === filter));
    });
  }

  function openDialog(title, markup, variant, trigger, returnToProduct = '') {
    if (!dialog.open) opener = trigger;
    dialog.dataset.variant = variant;
    dialog.setAttribute('aria-labelledby', 'dialog-title');
    dialog.innerHTML = `
      <header class="dialog-bar"><div>
        ${returnToProduct ? `<button type="button" class="dialog-back" data-compare data-return-to="${returnToProduct}">← К сравнению</button>` : ''}
        <h2 id="dialog-title" tabindex="-1">${title}</h2>
      </div>${closeButton}</header>${markup}`;
    if (!dialog.open) dialog.showModal();
    document.documentElement.classList.add('catalog-dialog-open');
    dialog.scrollTop = 0;
    dialog.querySelector('#dialog-title').focus({ preventScroll: true });
  }

  function showDetail(product, trigger, fromComparison = false) {
    if (fromComparison) comparisonScroll = dialog.scrollTop;
    openDialog(product.name, `
      <div class="detail-content">
        <div class="detail-header">
          <div class="catalog-scene product-art catalog-${product.id}">${artwork(product)}</div>
          <div class="detail-overview">
            <p class="dialog-intro">${product.description}</p>
            ${benefits(product.highlights)}
          </div>
        </div>
        <dl class="detail-specs">
          <div><dt>Страна выпуска (BIN)</dt><dd>${product.bin}</dd></div>
          ${product.jurisdiction ? `<div><dt>Юрисдикция сервиса</dt><dd>${product.jurisdiction === product.country ? countryLabel(product) : product.jurisdiction}</dd></div>` : ''}
          <div><dt>Формат карты</dt><dd>${product.format}</dd></div>
          <div><dt>Оплата телефоном</dt><dd>${wallets(product)}</dd></div>
          <div class="detail-transfers"><dt>Реквизиты и переводы</dt><dd>${product.transfers}</dd></div>
        </dl>
        <div class="detail-facts">
          <div class="detail-use">
            <section><h3>Как пополнять</h3><p>${product.funding}</p></section>
            ${(product.extra || []).map(([title, text]) => `<section><h3>${title}</h3><p>${text}</p></section>`).join('')}
            <section><h3>Перед оформлением</h3><p>${product.check}</p></section>
          </div>
          ${product.fees.length ? `<section class="detail-fees">
            <h3>${product.feeTitle || 'Комиссии сервиса'}</h3>
            ${product.feeScope ? `<p class="fee-scope">${product.feeScope}</p>` : ''}
            <dl>${product.fees.map(([operation, cost]) => `<div><dt>${operation}</dt><dd>${cost}</dd></div>`).join('')}</dl>
            ${product.feeNote ? `<p class="fee-footnote">${product.feeNote}</p>` : ''}
          </section>` : ''}
        </div>
        <div class="dialog-purchase">
          <div>${product.paused ? '' : '<small>Сопровождение Base</small>'}<strong>${product.price}</strong></div>
          ${product.paused ? '<button class="catalog-conditions" type="button" data-compare>Сравнить доступные карты</button>' : `<a class="dialog-contact" href="${checkoutUrl(product)}">Выбрать пакет ${arrow}</a>`}
        </div>
        <p class="dialog-note">В стоимость входят подбор сервиса и инструкция по самостоятельной регистрации. Решение о выпуске принимает финансовая организация.</p>
      </div>`, 'detail', trigger, fromComparison ? product.id : '');
  }

  function matchingProducts(conditions) {
    return products.filter(product => !product.paused && conditions.every(id => product.criteria.includes(id)));
  }

  function comparisonLink(product, label) {
    return `<button type="button" class="comparison-link" data-product="${product.id}" aria-label="Открыть условия ${product.name}">${label} ${arrow}</button>`;
  }

  function comparisonValue(product, field) {
    if (field === 'wallets') return wallets(product);
    const value = product[field];
    const highlight = text => `<mark>${text}</mark>`;
    if (field === 'transfers') {
      return value.replace(/\b(SEPA(?: Instant)?|SWIFT|IBAN|ACH|(?:Fed)?Wire)\b/gi, term =>
        required.has(term.split(' ')[0].toLowerCase().replace(/^fedwire$/, 'wire')) ? highlight(term) : term
      );
    }
    if (field === 'format' && issueFormat) {
      return value.replace(issueFormat === 'physical' ? /физическая|пластик(?:овая)?/gi : /виртуальная/gi, highlight);
    }
    if (field === 'fundingShort' && required.has('rubTopup')) return value.replace(/(?:из )?банк(?:ов|а|и) РФ/gi, highlight);
    return value;
  }

  function resultCard(product, single) {
    const fact = ([label, key]) => `<div><dt>${label}</dt><dd>${comparisonValue(product, key)}</dd></div>`;
    return `<article class="match-card">
      <div class="match-header">
        <img class="match-art" alt="" src="${product.face || 'assets/card-' + product.id + '.webp'}" width="112" height="70">
        <div><h4>${product.name}</h4>${countryLabel(product)}</div>
        <div class="match-price"><span>Пакет Base</span><strong>${product.price}</strong></div>
      </div>
      <p class="match-task">${product.task}</p>
      <dl class="match-facts">${comparisonRows.slice(1, 5).map(fact).join('')}</dl>
      <details class="match-more" ${single ? 'open' : ''}><summary>Страна выпуска и комиссии</summary>
        <dl class="match-facts">${comparisonRows.slice(5).map(fact).join('')}</dl>
      </details>
      ${comparisonLink(product, single ? `Открыть условия ${product.name}` : 'Открыть условия')}
    </article>`;
  }

  function comparisonTable(matches) {
    return `<table class="comparison-table">
      <caption class="visually-hidden">Условия выбранных карт</caption>
      <thead><tr><td></td>${matches.map(product => `<th scope="col">
        <img class="match-art" alt="" src="${product.face || 'assets/card-' + product.id + '.webp'}" width="84" height="52">
        ${comparisonLink(product, product.name)}${countryLabel(product)}
      </th>`).join('')}</tr></thead>
      <tbody><tr class="price-row"><th scope="row">Сопровождение Base</th>${matches.map(product => `<td>${product.price}</td>`).join('')}</tr>
      ${comparisonRows.map(([label, key]) => `<tr><th scope="row">${label}</th>${matches.map(product => `<td>${comparisonValue(product, key)}</td>`).join('')}</tr>`).join('')}</tbody>
    </table>`;
  }

  function updateComparison() {
    const conditions = issueFormat ? [issueFormat, ...required] : [...required];
    const matches = matchingProducts(conditions);
    const count = matches.length;
    const resultHeading = `Подходящих карт: ${count}`;
    dialog.querySelector('#format-help').textContent = issueFormat === 'virtualOnly'
      ? 'В подборке останутся только направления без выпуска пластика.'
      : 'Для каждой доступной карты можно выбрать виртуальный выпуск.';
    dialog.querySelector('#match-count').textContent = conditions.length ? (count ? resultHeading : 'Совпадений нет') : `Доступно карт: ${count}`;
    dialog.querySelector('[data-reset-requirements]').disabled = !conditions.length;
    const results = dialog.querySelector('#match-results');
    if (count) {
      results.innerHTML = `${count > 1 ? comparisonTable(matches) : ''}
        <div class="match-cards ${count === 1 ? 'single-match' : ''}">${matches.map(product => resultCard(product, count === 1)).join('')}</div>`;
      return;
    }
    const alternatives = [...formats, ...capabilities].filter(([id]) =>
      conditions.includes(id) && matchingProducts(conditions.filter(condition => condition !== id)).length
    );
    results.innerHTML = `<div class="no-matches">
      <p>${alternatives.length ? 'Если снять одно из этих требований, появятся подходящие карты.' : 'Ни одна карта не сочетает все выбранные возможности. Снимите несколько требований или сбросьте выбор.'}</p>
      ${alternatives.map(([id, label]) => `<button type="button" data-relax="${id}">Снять «${label}»</button>`).join('')}
    </div>`;
  }

  function showComparison(trigger) {
    openDialog('Сравнение карт', `
      <div class="comparison-content">
        <p class="comparison-intro">Отметьте обязательные условия. В подборке останутся карты, которые отвечают каждому из них.</p>
        <div class="comparison-controls">
          <fieldset class="format-filter" aria-describedby="format-help"><legend>Формат выпуска</legend>
            <div class="format-options">${formats.map(([id, label]) => `<label><input type="radio" name="issue-format" value="${id}" ${issueFormat === id ? 'checked' : ''}><span>${label}</span></label>`).join('')}</div>
            <p id="format-help"></p>
          </fieldset>
          <fieldset class="capability-filter"><legend>Переводы и пополнение</legend>
            <div>${capabilities.map(([id, label]) => `<label><input type="checkbox" name="required-capability" value="${id}" ${required.has(id) ? 'checked' : ''}><span>${label}</span></label>`).join('')}</div>
            <details class="transfer-guide"><summary>Как выбрать способ перевода</summary>
              <dl>
                <div><dt>SEPA</dt><dd>Для переводов в евро между банками и сервисами, которые участвуют в SEPA.</dd></div>
                <div><dt>IBAN</dt><dd>Международный формат номера счёта. Отметьте, если отправитель просит IBAN получателя.</dd></div>
                <div><dt>SWIFT</dt><dd>Для международного перевода, когда отправитель указывает SWIFT и просит код банка BIC.</dd></div>
                <div><dt>ACH и Wire</dt><dd>Два способа перевода долларов в США. Спросите у отправителя, какой из них он использует.</dd></div>
                <div><dt>Пополнение из банков РФ</dt><dd>Для пополнения в рублях может понадобиться отдельный сервис обмена. В пакете Plus поможем выбрать способ для вашего банка и проверить курс и комиссии до перевода.</dd></div>
              </dl>
            </details>
          </fieldset>
        </div>
        <div class="comparison-status"><h3 id="match-count" role="status" aria-live="polite" aria-atomic="true"></h3>
          <button type="button" data-reset-requirements>Сбросить выбор</button>
        </div>
        <div id="match-results"></div>
      </div>`, 'compare', trigger);
    updateComparison();
    if (trigger.dataset.returnTo) {
      const links = dialog.querySelectorAll(`.comparison-link[data-product="${trigger.dataset.returnTo}"]`);
      const previous = Array.from(links).find(link => link.getClientRects().length);
      dialog.scrollTop = comparisonScroll;
      if (previous) {
        previous.focus({ preventScroll: true });
        previous.scrollIntoView({ block: 'nearest', behavior: 'instant' });
      }
    }
  }

  dialog.addEventListener('change', event => {
    const input = event.target;
    if (input.name === 'issue-format') issueFormat = input.value;
    else if (input.name === 'required-capability') {
      if (input.checked) required.add(input.value);
      else required.delete(input.value);
    } else return;
    updateComparison();
  });

  dialog.addEventListener('click', event => {
    const action = event.target.closest('[data-relax], [data-reset-requirements]');
    if (!action) return;
    const relaxed = action.dataset.relax;
    if (!relaxed) {
      required.clear();
      issueFormat = '';
    } else if (relaxed === issueFormat) issueFormat = '';
    else required.delete(relaxed);
    let focusTarget;
    for (const input of dialog.querySelectorAll('.comparison-controls input')) {
      input.checked = input.type === 'radio' ? input.value === issueFormat : required.has(input.value);
      if ((input.type === 'checkbox' && input.value === relaxed) || (input.type === 'radio' && !input.value && !focusTarget)) {
        focusTarget = input;
      }
    }
    focusTarget.focus({ preventScroll: true });
    updateComparison();
  });

  filters.addEventListener('click', event => {
    const button = event.target.closest('[data-filter]');
    if (!button || button.getAttribute('aria-pressed') === 'true') return;
    showProducts(button.dataset.filter);
    if (event.isTrusted && grid.firstElementChild?.getBoundingClientRect().bottom > innerHeight &&
        filters.getBoundingClientRect().top > innerHeight / 3) {
      filters.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
    }
  });

  document.addEventListener('click', event => {
    const button = event.target.closest('button[data-product], [data-compare], [data-dismiss]');
    if (!button) return;
    if (button.hasAttribute('data-dismiss')) dialog.close();
    else if (button.hasAttribute('data-compare')) showComparison(button);
    else {
      const product = products.find(item => item.id === button.dataset.product);
      if (product) showDetail(product, button, dialog.open && dialog.dataset.variant === 'compare');
    }
  });
  dialog.addEventListener('click', event => {
    if (event.target !== dialog) return;
    const rect = dialog.getBoundingClientRect();
    if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) dialog.close();
  });
  dialog.addEventListener('close', () => {
    document.documentElement.classList.remove('catalog-dialog-open');
    if (opener?.isConnected) opener.focus({ preventScroll: true });
  });
  showProducts('all');
})();
