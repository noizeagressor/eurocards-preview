// Runs against a temporary copy of app.html during the headless Chrome release check.
(async () => {
  function get(selector) {
    const element = document.querySelector(selector);
    if (!element) throw new Error(`Missing checkout element: ${selector}`);
    return element;
  }
  const compact = text => text.replace(/\s/g, '').toLowerCase();
  function requireText(text, part) {
    if (!compact(text).includes(compact(part))) throw new Error(`Missing "${part}" in "${text}"`);
  }
  function checkGold(total) {
    const amount = new RegExp(`(?:^|\\D)${total}₽`);
    const shown = get('.checkout-total strong').textContent;
    if (!amount.test(compact(shown))) throw new Error(`Expected total ${total} ₽, got ${shown}`);
    const url = new URL(get('.checkout-send').href);
    if (url.origin !== 'https://t.me' || url.pathname !== '/vladethlemon') throw new Error('Wrong order recipient');
    const message = url.searchParams.get('text') || '';
    requireText(message, 'Gold Card');
    if (!amount.test(compact(message))) throw new Error(`Order is missing its ${total} ₽ total: ${message}`);
    return message;
  }

  function click(selector) { get(selector).click(); }
  function screen(expected) {
    if (get('main').dataset.screen !== expected) throw new Error('Expected screen ' + expected);
    if (document.documentElement.scrollWidth > window.innerWidth + 1) throw new Error('Horizontal overflow on ' + expected);
  }
  async function returnToSummary() {
    const changed = new Promise(resolve => window.addEventListener('popstate', resolve, {once: true}));
    click('.checkout-next');
    await changed;
    screen('order');
  }

  async function checkUnconfirmedRequest() {
    const checkout = window.EuroMiniCheckout;
    const product = window.EuroMiniProducts.find(item => item.id === 'ruby');
    const telegram = {initData: 'local-smoke', initDataUnsafe: {user: {id: 123}}};
    const container = document.createElement('div');
    document.body.append(container);
    const requests = [];
    let response;
    const open = () => checkout.open(product, container, {
      screen: 'order', telegram, sync: open, updateBack() {},
      post(path, body) {
        if (path !== 'orders/request') throw new Error('Unexpected mocked endpoint ' + path);
        requests.push(body);
        return new Promise((resolve, reject) => { response = {resolve, reject}; });
      }
    });
    const submit = () => container.querySelector('.checkout-submit').click();
    open();
    submit();
    response.reject(new Error('Lost connection'));
    await Promise.resolve();
    checkout.prefill(product, 'CHANGED', telegram);
    open();
    if (!checkout.requiresSummary(product, telegram) || !container.querySelector('#order-promo').readOnly ||
        container.querySelector('#order-promo').value || !container.querySelector('[data-edit]').hidden) {
      throw new Error('An unconfirmed order can be changed');
    }
    submit();
    if (requests.length !== 2 || !requests[0].request_key || JSON.stringify(requests[0]) !== JSON.stringify(requests[1])) {
      throw new Error('An uncertain request was retried with a different payload');
    }
    response.reject(Object.assign(new Error('New price'), {status: 409, detail: {price: 13000}}));
    await Promise.resolve();
    if (checkout.requiresSummary(product, telegram) || container.querySelector('[data-edit]').hidden) throw new Error('Cannot edit after a quote change');
    submit();
    open();
    response.resolve({id: 91, price: 13000});
    await Promise.resolve();
    if (container.querySelector('.checkout-receipt').hidden) throw new Error('Late receipt did not appear');
    requireText(container.querySelector('.checkout-receipt h2').textContent, '91');
    checkout.dispose();
    container.remove();
  }

  try {
    if (get('.offer-grid .offer:first-child').id !== 'offer-onyx' || !get('#offer-onyx').classList.contains('offer-featured')) throw new Error('Onyx is not featured');
    for (const filter of ['travel', 'transfers', 'subscriptions', 'all']) {
      click('[data-filter="' + filter + '"]');
      get('#offer-onyx');
    }
    click('#offer-onyx');
    screen('card');
    requireText(get('h1').textContent, 'Onyx Card');
    for (const fact of ['Швейцария', 'Пуэрто-Рико', 'ACH', 'Wire', 'кешбэк']) requireText(get('main').textContent, fact);
    if (document.querySelector('.checkout-form, .package-summary')) throw new Error('Checkout on card profile');
    click('.choose-package');
    screen('packages');
    requireText(get('.checkout-packages').textContent, 'eSIM');
    const onyx = window.EuroMiniProducts.find(product => product.id === 'onyx');
    const startingPrice = window.EuroMiniPricing.basePrice(onyx);
    click('input[value="Plus"]');
    click('.checkout-next');
    screen('format');
    click('input[value="Пластиковая"]');
    click('.checkout-next');
    screen('order');
    requireText(get('.checkout-total strong').textContent, (startingPrice + 18000) + ' ₽');

    click('.wordmark');
    click('#offer-gold');
    click('.choose-package');
    requireText(get('.checkout-packages').textContent, '+6 000 ₽');
    click('.checkout-next');
    requireText(get('.checkout-formats').textContent, '+12 000 ₽');
    click('.checkout-next');
    requireText(checkGold(24000), 'Base');
    click('[data-edit][href="#packages/gold"]');
    click('input[value="Plus"]');
    await returnToSummary();
    requireText(checkGold(30000), 'Plus');
    const promo = get('#order-promo');
    if (promo.disabled || promo.readOnly) throw new Error('Promo field is unavailable');
    promo.value = 'ТЕСТ & +';
    promo.dispatchEvent(new Event('input', {bubbles: true}));
    click('[data-edit][href="#format/gold"]');
    click('input[value="Пластиковая"]');
    await returnToSummary();
    const message = checkGold(42000);
    requireText(message, 'Виртуальная + пластиковая');
    requireText(message, 'ТЕСТ & +');
    click('[data-edit][href="#packages/gold"]');
    click('input[value="Base"]');
    await returnToSummary();
    checkGold(36000);

    for (const id of ['ocean', 'uk', 'ruby']) {
      click('.wordmark');
      click('#offer-' + id);
      click('.choose-package');
      click('.checkout-next');
      if (document.querySelectorAll('input[name="format"]').length !== 1) throw new Error(id + ' must only offer virtual');
      click('.checkout-next');
      requireText(get('.order-format').textContent, 'Виртуальная');
      if (id === 'ruby') requireText(get('.checkout-total strong').textContent, '12 000 ₽');
    }
    await checkUnconfirmedRequest();
    document.documentElement.dataset.checkoutCheck = 'passed';
  } catch (error) {
    document.documentElement.dataset.checkoutCheck = error.message;
  }
})();
