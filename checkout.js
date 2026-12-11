(() => {
  'use strict';

  const form = window.EuroMiniCheckout;
  const main = document.querySelector('#main');
  const host = document.querySelector('#checkout-content');
  const layout = document.querySelector('#checkout-layout');
  const title = document.querySelector('#page-title');
  const backLink = document.querySelector('#checkout-back');
  let steps;
  const titles = {packages: 'Выберите пакет', format: 'Выберите формат', order: 'Проверьте заявку', receipt: 'Заявка принята'};
  const catalog = 'index.html#cards';
  const products = window.EuroMiniProducts || [];
  const api = document.querySelector('meta[name="eurocards-api"]')?.content || location.origin;
  const url = new URL(location.href);
  const aliases = {orange: 'travel', green: 'uk'};
  const initialCard = url.searchParams.get('card') || url.hash.split('/')[1];
  const product = products.find(item => item.id === (aliases[initialCard] || initialCard));
  let step;

  function unavailable() {
    layout.hidden = true;
    document.querySelector('.checkout-steps').hidden = true;
    document.querySelector('#checkout-unavailable').hidden = false;
    title.textContent = 'Выберите карту в каталоге';
    backLink.href = catalog;
    backLink.querySelector('[data-back-label]').textContent = 'К каталогу';
  }

  if (!product || !form) {
    unavailable();
    return;
  }

  steps = product.formats.length > 1 ? ['packages', 'format', 'order'] : ['packages', 'order'];
  if (steps.length === 2) {
    main.querySelector('[data-step-link="format"]').hidden = true;
    main.querySelector('[data-step-link="order"] .step-index').textContent = '2';
  }

  function hashFor(value) {
    return '#' + value + '/' + product.id;
  }

  function readStep() {
    if (!location.hash) return 'packages';
    const match = /^#(packages|format|order)(?:\/([a-z]+))?$/.exec(location.hash);
    if (!match || (match[2] && (aliases[match[2]] || match[2]) !== product.id)) return null;
    return steps.includes(match[1]) ? match[1] : 'order';
  }

  async function post(path, body) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 9000);
    try {
      const response = await fetch(api + '/api/v1/' + path, {
        method: 'POST', credentials: 'omit', redirect: 'error', referrerPolicy: 'no-referrer',
        headers: {'Content-Type': 'application/json'}, body: JSON.stringify(body), signal: controller.signal
      });
      if (!response.ok) {
        const error = new Error('Checkout request failed');
        error.status = response.status;
        if ([400, 409, 422, 429].includes(response.status)) {
          try { error.detail = (await response.json()).detail; } catch {}
        }
        throw error;
      }
      return await response.json();
    } finally { clearTimeout(timeout); }
  }

  function updateNavigation() {
    const locked = form.requiresSummary(product);
    const currentIndex = steps.indexOf(step);
    for (const link of main.querySelectorAll('[data-step-link]')) {
      const target = link.dataset.stepLink;
      if (!steps.includes(target)) continue;
      if (target === step) link.setAttribute('aria-current', 'step');
      else link.removeAttribute('aria-current');
      if (!locked && steps.indexOf(target) < currentIndex) {
        link.href = hashFor(target);
        link.removeAttribute('aria-disabled');
      } else {
        link.removeAttribute('href');
        if (target !== step) link.setAttribute('aria-disabled', 'true');
        else link.removeAttribute('aria-disabled');
      }
    }
    const editing = history.state?.checkoutEdit;
    const previous = editing ? 'order' : steps[currentIndex - 1];
    backLink.href = locked || !previous ? catalog : hashFor(previous);
    backLink.querySelector('[data-back-label]').textContent = locked || !previous ? 'К каталогу'
      : editing ? 'К итогу заявки' : previous === 'packages' ? 'К выбору пакета' : 'К выбору формата';
  }

  function showSummary({plan, format, priceText, receipt}) {
    document.querySelector('#preview-plan').textContent = plan;
    document.querySelector('#preview-format').textContent = format;
    document.querySelector('#preview-total').textContent = priceText;
    document.querySelector('#preview-total-label').textContent = step === 'order' ? 'Итого' : 'Предварительно';
    if (receipt) {
      main.dataset.step = 'receipt';
      title.textContent = titles.receipt;
      document.title = titles.receipt + ' · EuroCards';
    }
  }

  function go(target, {replace = false, edit = false} = {}) {
    history[replace ? 'replaceState' : 'pushState'](
      {checkoutFrom: replace ? null : step, checkoutEdit: edit}, '', hashFor(target));
    render();
  }

  function backTo(target) {
    if (history.state?.checkoutFrom === target) history.back();
    else go(target, {replace: true});
  }

  function render(force = false) {
    const next = readStep();
    if (next && location.hash !== hashFor(next)) history.replaceState(history.state, '', hashFor(next));
    if (!next) {
      form.dispose();
      step = null;
      unavailable();
      return;
    }
    if (next !== 'order' && form.requiresSummary(product)) {
      go('order', {replace: true});
      return;
    }
    if (step === next && !force) return;
    const moving = Boolean(step);
    step = next;
    main.dataset.step = step;
    layout.hidden = false;
    document.querySelector('.checkout-steps').hidden = false;
    document.querySelector('#checkout-unavailable').hidden = true;
    title.textContent = titles[step];
    document.title = titles[step] + ' · ' + product.name + ' · EuroCards';
    updateNavigation();
    form.open(product, host, {
      screen: step, website: true, guest: true, post, editing: Boolean(history.state?.checkoutEdit),
      onSummary: showSummary, updateBack: updateNavigation, back: () => backTo('order'),
      sync: () => render(true), restart: () => go('packages', {replace: true})
    });
    if (moving) {
      window.scrollTo(0, 0);
      title.focus({preventScroll: true});
    }
  }

  const promo = (url.searchParams.get('promo') || '').trim().slice(0, 64);
  if (promo) form.prefill(product, promo);
  url.searchParams.delete('promo');
  url.searchParams.set('card', product.id);
  const firstStep = readStep();
  if (firstStep) url.hash = hashFor(firstStep);
  history.replaceState(history.state, '', url.pathname + url.search + url.hash);
  main.dataset.product = product.id;
  document.querySelector('#card-name').textContent = product.name;
  document.querySelector('#card-country').textContent = [product.region, steps.length === 2 ? 'Только виртуальная' : ''].filter(Boolean).join(' · ');
  document.querySelector('.card-display').innerHTML = window.euroArtwork(product, true, true);
  document.addEventListener('click', event => {
    if (event.defaultPrevented || event.button !== 0 || event.ctrlKey || event.shiftKey || event.metaKey || event.altKey) return;
    const link = event.target.closest('a[href^="#"]');
    if (link?.hash === '#main' || link?.hash === '#top') {
      event.preventDefault();
      if (link.hash === '#main') main.focus();
      else { document.querySelector('.site-header .wordmark').focus({preventScroll: true}); window.scrollTo(0, 0); }
      return;
    }
    const target = link && steps.find(value => link.hash === hashFor(value));
    if (!target) return;
    event.preventDefault();
    if (link === backLink) backTo(target);
    else if (target !== step) go(target, {edit: step === 'order'});
  });
  window.addEventListener('hashchange', () => render());
  window.addEventListener('popstate', () => render());
  render();
})();
