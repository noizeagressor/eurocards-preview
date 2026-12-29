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
    ['', 'Любой формат'], ['physical', 'С пластиком'], ['virtualOnly', 'Только виртуальная']
  ];
  const capabilities = [
    ['applepay', 'Apple Pay'], ['googlepay', 'Google Pay'],
    ['sepa', 'SEPA в евро'], ['iban', 'Европейский IBAN'], ['swift', 'Переводы SWIFT'],
    ['ach', 'Получать USD по ACH'], ['wire', 'Wire внутри США'], ['rubTopup', 'Пополнение из банков РФ']
  ];
  const comparisonRows = [
    ['Для чего', 'task'], ['Формат выпуска', 'format'], ['Реквизиты и переводы', 'transfers'],
    ['Пополнение', 'fundingShort'], ['Оплата телефоном', 'wallets'],
    ['Страна выпуска', 'bin'], ['Комиссии', 'feeShort']
  ];

  const artwork = window.euroArtwork;

  function countryLabel(product, label = window.euroRegionLabel(product), flag = product.flag) {
    return `<span class="product-country"><span aria-hidden="true" class="flag flag-${flag}"></span><span class="country-label">${label}</span></span>`;
  }

  function binLabel(product) {
    return product.binFlag ? countryLabel(product, product.bin, product.binFlag) : product.bin;
  }

  function wallets(product) {
    return `<span class="catalog-wallets">${window.euroWalletLogos(product.wallets)}</span>`;
  }

  // A transfer, fee and eligibility restriction should not all have the same checkmark.
  const symbols = {
    plastic: 'M4 5h16q2 0 2 2v10q0 2-2 2H4q-2 0-2-2V7q0-2 2-2ZM2 10h20M6 15h3',
    phone: 'M7 2h10q2 0 2 2v16q0 2-2 2H7q-2 0-2-2V4q0-2 2-2Zm4 16h2',
    stack: 'M3 9h15v11H3zM6 5h15v11M3 13h15',
    percent: 'M5 19 19 5M10 7a3 3 0 1 1-6 0 3 3 0 1 1 6 0Zm10 10a3 3 0 1 1-6 0 3 3 0 1 1 6 0Z',
    bank: 'M2 9h20L12 3 2 9ZM5 12v5m7-5v5m7-5v5M2 21h20',
    cash: 'M2 5h20v14H2zM15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0ZM5 12h.2M19 12h-.2',
    transfer: 'M3 8h17l-4-4M21 16H4l4 4',
    calendar: 'M5 5h14q2 0 2 2v12q0 2-2 2H5q-2 0-2-2V7q0-2 2-2ZM3 10h18M8 3v4m8-4v4M9 15h6',
    usd: 'M12 2v20M17 7c-1-3-10-3-10 1.5S17 11 17 15.5 8 20 7 17',
    info: 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0ZM12 11v5m0-9v.1'
  };
  const factIcons = {
    onyx: ['stack', 'percent', 'bank'], orange: ['bank', 'percent', 'cash'],
    gold: ['bank', 'transfer', 'cash'], ocean: ['bank', 'calendar', 'usd'],
    green: ['cash', 'calendar', 'usd'], ruby: ['bank', 'transfer', 'usd']
  };

  function benefits(product, showFormat = false) {
    const row = (icon, text) => `<li><svg class="icon" aria-hidden="true" viewBox="0 0 24 24"><path d="${symbols[icon]}"/></svg><span>${text}</span></li>`;
    const format = product.criteria.includes('physical') ? 'plastic' : 'phone';
    const facts = product.highlights.map((fact, i) => row(factIcons[product.id]?.[i] || 'info', fact));
    if (showFormat && product.creditBin) {
      facts.unshift(`<li class="credit-bin"><strong>Кредитный BIN</strong>${binLabel(product)}</li>`);
    } else if (showFormat) {
      facts.unshift(row(format, product.formatShort));
    }
    return `<ul class="catalog-highlights">${facts.join('')}</ul>`;
  }

  function withPromo(path, params = {}) {
    const promo = new URLSearchParams(location.search).get('promo')?.trim().slice(0, 64);
    const query = new URLSearchParams(params);
    if (promo) query.set('promo', promo);
    return query.toString() ? path + '?' + query : path;
  }

  function checkoutUrl(product) {
    return withPromo('checkout.html', {card: product.miniId || product.id});
  }

  function showProducts(filter) {
    const visible = window.euroCardsFor(products, filter);
    grid.dataset.count = visible.length;
    grid.innerHTML = visible.map(product => {
      const onyx = product.id === 'onyx';
      const featured = filter === 'all' && onyx;
      const scene = `<div class="catalog-scene">${artwork(product)}</div>`;
      const region = `<div class="catalog-meta">${countryLabel(product)}${wallets(product)}</div>`;
      return `<article class="product-tile catalog-${product.id}${featured ? ' catalog-featured' : ''}" aria-labelledby="tile-${product.id}">
        ${onyx ? scene : `<div class="catalog-cover">${scene}${region}</div>`}
        <div class="product-body">
          ${onyx ? region : ''}
          <h3 class="product-title" id="tile-${product.id}">${product.name}</h3>
          <p class="product-copy">${product.purpose?.[filter] || product.summary}</p>
          ${benefits(product, true)}
          <div class="catalog-order">
            <div class="product-price"><strong>${product.price}</strong></div>
            <div class="catalog-actions">
              ${product.paused ? '' : `<a class="catalog-apply" href="${checkoutUrl(product)}" aria-label="Оставить заявку на ${product.name}">Оставить заявку</a>`}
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
          <div class="catalog-scene product-art catalog-${product.id}">${artwork(product, true)}</div>
          <div class="detail-overview catalog-${product.id}">
            <p class="dialog-intro">${product.description}</p>
            ${benefits(product)}
            <a class="section-link" href="${withPromo('/cards/' + product.id)}">Полные условия ${product.name} ${arrow}</a>
          </div>
        </div>
        <dl class="detail-specs">
          <div><dt>${product.creditBin ? 'Кредитный BIN' : 'Страна выпуска'}</dt><dd>${binLabel(product)}</dd></div>
          ${product.jurisdiction ? `<div><dt>Юрисдикция сервиса</dt><dd>${product.jurisdiction === product.country ? countryLabel(product, product.country) : product.jurisdiction}</dd></div>` : ''}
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
            <dl>${product.fees.map(([operation, cost]) => `<div><dt>${(product.id === 'onyx' && window.euroVisaTier(operation)) || operation}</dt><dd>${cost}</dd></div>`).join('')}</dl>
            ${product.feeNote ? `<p class="fee-footnote">${product.feeNote}</p>` : ''}
          </section>` : ''}
        </div>
        <p class="dialog-note">Решение о выпуске принимает финансовая организация. Дизайн карты показан для примера.</p>
        <div class="dialog-purchase">
          <div><strong>${product.price}</strong></div>
          ${product.paused ? '<button class="catalog-conditions" type="button" data-compare>Сравнить доступные карты</button>' : `<a class="dialog-contact" href="${checkoutUrl(product)}">Выбрать пакет ${arrow}</a>`}
        </div>
      </div>`, 'detail', trigger, fromComparison ? product.id : '');
  }

  function matchingProducts(conditions) {
    return products.filter(product => !product.paused && conditions.every(id => product.criteria.includes(id) || product.wallets.includes(id)));
  }

  function comparisonLink(product, label) {
    return `<button type="button" class="comparison-link" data-product="${product.id}" aria-label="Открыть условия ${product.name}">${label} ${arrow}</button>`;
  }

  function comparisonValue(product, field) {
    if (field === 'wallets') return wallets(product);
    if (field === 'bin') return binLabel(product) + (product.creditBin ? '<br>Кредитный BIN' : '');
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
        <div class="match-price">${issueFormat === 'physical' ? '<span>С пластиком</span>' : ''}<strong>${window.euroPriceTag(product, issueFormat === 'physical')}</strong></div>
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
      <tbody><tr class="price-row"><th scope="row">${issueFormat === 'physical' ? 'Открытие с пластиком' : 'Открытие'}</th>${matches.map(product => `<td>${window.euroPriceTag(product, issueFormat === 'physical')}</td>`).join('')}</tr>
      ${comparisonRows.map(([label, key]) => `<tr><th scope="row">${label}</th>${matches.map(product => `<td>${comparisonValue(product, key)}</td>`).join('')}</tr>`).join('')}</tbody>
    </table>`;
  }

  function updateComparison() {
    const conditions = issueFormat ? [issueFormat, ...required] : [...required];
    const matches = matchingProducts(conditions);
    const count = matches.length;
    const resultHeading = `Подходящих карт: ${count}`;
    dialog.querySelector('#format-help').textContent = issueFormat === 'virtualOnly'
      ? 'Только карты, для которых нельзя заказать пластик.'
      : issueFormat === 'physical' ? 'В цену уже включены 12 000 ₽ за пластик. Доставку согласуем отдельно.' : 'У всех карт есть виртуальная версия.';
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
          <fieldset class="capability-filter"><legend>Оплата и переводы</legend>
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
