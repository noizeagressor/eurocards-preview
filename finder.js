(() => {
  'use strict';

  const dialog = document.getElementById('finder-dialog');
  const products = window.EuroCardCatalog;
  const mini = Boolean(document.getElementById('mini-main'));
  let launch;
  if (!dialog || !products?.length || typeof dialog.showModal !== 'function') return;

  const funding = {
    title: 'Как удобнее пополнять карту?',
    options: [['rubTopup', 'Из банка РФ через партнёров'], ['iban', 'Переводом на свой IBAN'], ['stablecoins', 'В USDT или USDC'], ['', 'Пока не знаю']]
  };
  const goals = {
    travel: { label: 'Покупки в поездках', question: funding },
    subscriptions: { label: 'Подписки и онлайн-покупки', question: funding },
    europe: {
      label: 'Переводы в евро',
      question: { title: 'Какие переводы нужны?', options: [['sepa', 'Обычные переводы SEPA'], ['sepaInstant', 'Мгновенные SEPA Instant'], ['swift', 'Международные SWIFT'], ['', 'Пока не знаю']] }
    },
    us: {
      label: 'Выплаты из США',
      question: { title: 'Как отправитель переведёт доллары?', options: [['ach', 'По ACH'], ['wire', 'По Wire внутри США'], ['swift', 'По SWIFT в долларах'], ['', 'Ещё не согласовали']] }
    }
  };
  const extras = [['physical', 'Пластиковая карта'], ['applepay', 'Apple Pay'], ['googlepay', 'Google Pay']];
  const icon = name => `<svg class="icon" aria-hidden="true" viewBox="0 0 24 24"><path d="${name === 'close' ? 'M18 6 6 18M6 6l12 12' : 'M7 17 17 7M7 7h10v10'}"/></svg>`;
  const chevron = '<svg class="icon finder-chevron" aria-hidden="true" viewBox="0 0 24 24"><path d="m9 5 7 7-7 7"/></svg>';
  let step = 0;
  let goal = '';
  let feature = null;
  const required = new Set();

  function choices(options, selected) {
    return `<div class="finder-options">${options.map(([value, label]) =>
      `<button type="button" class="finder-option" data-finder-choice="${value}" aria-pressed="${value === selected}"><span>${label}</span>${chevron}</button>`
    ).join('')}</div>`;
  }

  function render() {
    let title;
    let content;
    if (step === 0) {
      title = 'Для чего вам карта?';
      content = choices(Object.entries(goals).map(([value, item]) => [value, item.label]), goal);
    } else if (step === 1) {
      const { question } = goals[goal];
      title = question.title;
      content = choices(question.options, feature);
    } else if (step === 2) {
      title = 'Что ещё обязательно?';
      content = `<p class="finder-hint">Можно выбрать несколько пунктов или пропустить этот шаг.</p>
        <fieldset class="finder-checks"><legend class="${mini ? 'sr-only' : 'visually-hidden'}">Обязательные возможности карты</legend>
        ${extras.map(([id, label]) => `<label><input type="checkbox" value="${id}" ${required.has(id) ? 'checked' : ''}>${id === 'physical' ? label : window.euroWalletLogos([id])}</label>`).join('')}
        </fieldset>
        <button type="button" class="finder-primary" data-finder-result>Показать результат ${chevron}</button>`;
    } else {
      const matches = window.euroCardsFor(products, goal).filter(product => !product.paused
        && (!feature || product.criteria.includes(feature))
        && Array.from(required).every(id => product.criteria.includes(id) || product.wallets.includes(id)));
      const [best, alternate] = matches;
      const reason = product => {
        if (goal === 'us' || goal === 'europe') return product.transfers;
        if (required.has('physical')) return 'К виртуальной карте можно заказать пластик.';
        if (feature === 'iban') return 'Можно пополнять переводом на личный IBAN.';
        if (feature === 'stablecoins') return 'Доступно пополнение в USDT и USDC.';
        return product.summary;
      };
      const selectedFeature = feature && goals[goal].question.options.find(([id]) => id === feature)?.[1];
      const brief = [goals[goal].label, selectedFeature, ...extras.filter(([id]) => required.has(id)).map(([, label]) => label)].filter(Boolean);
      const selected = `<p class="finder-selected"><strong>Ваш выбор</strong>${brief.join(' · ')}</p>`;
      const contact = new URL('https://t.me/vladethlemon');
      contact.searchParams.set('text', `Здравствуйте! Меня интересует ${best ? best.name : 'подбор карты'}. Мои пожелания — ${brief.join(', ')}.`);
      title = best ? 'По вашим условиям' : 'Точного совпадения нет';
      content = best
        ? `<div class="finder-product">
            <img src="${best.face || 'assets/card-' + best.id + '.webp'}" alt="" width="92" height="58">
            <div><h3>${best.name}</h3><p>${best.region}</p></div>
          </div>
          <p class="finder-reason">${reason(best)}</p>
          ${selected}
          <p class="finder-cost">Пакет Base${required.has('physical') ? ' с пластиком' : ''} <strong>${window.euroPriceTag(best, required.has('physical'))}</strong></p>
          <button type="button" class="finder-primary" data-product="${best.id}" ${mini ? '' : 'aria-haspopup="dialog" aria-controls="product-dialog"'}>Посмотреть условия ${icon('diagonal')}</button>
          ${alternate ? `<button type="button" class="finder-alternate" data-product="${alternate.id}" ${mini ? '' : 'aria-haspopup="dialog" aria-controls="product-dialog"'}>Ещё вариант · ${alternate.name} ${chevron}</button>` : ''}`
        : `<p class="finder-hint">В каталоге нет карты, которая сочетает все выбранные условия. Вернитесь к ответам или обсудите их с нами.</p>${selected}`;
      content += `<div class="finder-result-actions"><a href="${contact.href}" target="_blank" rel="noopener noreferrer">Обсудить в Telegram ${icon('diagonal')}</a>
        <button type="button" data-finder-restart>Начать заново</button></div>`;
    }
    dialog.innerHTML = `<div class="finder-toolbar">
      ${step ? '<button type="button" class="finder-back" data-finder-back aria-label="Вернуться к предыдущему вопросу">' + chevron + '</button>' : ''}
      <span>${step < 3 ? `Шаг ${step + 1} из 3` : 'Результат подбора'}</span>
      <button type="button" class="finder-close" data-finder-close aria-label="Закрыть подбор">${icon('close')}</button>
      </div>
      <h2 id="finder-title" tabindex="-1">${title}</h2>${content}`;
    if (step < 3) dialog.querySelector('.finder-toolbar').insertAdjacentHTML('afterend',
      `<div class="finder-progress" data-step="${step}" aria-hidden="true"></div>`);
    dialog.scrollTop = 0;
    if (dialog.open) dialog.querySelector('h2').focus({ preventScroll: true });
  }

  if (!mini) {
    const trigger = document.getElementById('finder-launch');
    trigger.setAttribute('aria-controls', dialog.id);
    trigger.setAttribute('aria-haspopup', 'dialog');
  }
  document.addEventListener('click', event => {
    const button = event.target.closest('#finder-launch');
    if (!button || event.defaultPrevented || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    launch = button;
    render();
    dialog.showModal();
    document.documentElement.classList.add('finder-open');
    dialog.querySelector('h2').focus({ preventScroll: true });
    document.dispatchEvent(new Event('finderstate'));
  });
  dialog.addEventListener('change', event => {
    if (!event.target.matches('input[type="checkbox"]')) return;
    if (event.target.checked) required.add(event.target.value);
    else required.delete(event.target.value);
  });
  dialog.addEventListener('click', event => {
    if (event.target === dialog) {
      const { left, right, top, bottom } = dialog.getBoundingClientRect();
      if (event.clientX < left || event.clientX > right || event.clientY < top || event.clientY > bottom) dialog.close();
      return;
    }
    const button = event.target.closest('button');
    if (!button) return;
    if (button.dataset.product) {
      if (mini) {
        const card = products.find(item => item.id === button.dataset.product);
        dialog.close();
        document.dispatchEvent(new CustomEvent('findercard', {detail: card.miniId || card.id}));
      }
      return;
    }
    if (button.hasAttribute('data-finder-close')) return dialog.close();
    if (button.hasAttribute('data-finder-back')) step--;
    else if (button.hasAttribute('data-finder-restart')) {
      step = 0;
      goal = '';
      feature = null;
      required.clear();
    } else if (button.hasAttribute('data-finder-result')) step = 3;
    else if (button.hasAttribute('data-finder-choice')) {
      const value = button.dataset.finderChoice;
      if (step === 0) {
        if (goal !== value) feature = null;
        goal = value;
      } else feature = value;
      step++;
    } else return;
    render();
  });
  dialog.addEventListener('close', () => {
    document.documentElement.classList.remove('finder-open');
    if (launch?.isConnected) launch.focus({ preventScroll: true });
    document.dispatchEvent(new Event('finderstate'));
  });
})();
