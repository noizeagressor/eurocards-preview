// Runs against a temporary copy of app.html during the headless Chrome release check.
(async () => {
  function get(selector) {
    const element = document.querySelector(selector);
    if (!element) throw new Error(`Missing checkout element: ${selector}`);
    return element;
  }
  const compact = text => text.replace(/\s/g, '').toLowerCase();
  const guestOrders = [];
  window.fetch = async (url, options) => {
    const body = JSON.parse(options.body);
    if (options.headers['X-Telegram-Init-Data']) throw new Error('Guest sent Telegram credentials');
    let data;
    if (url.endsWith('/web/quote')) {
      const card = window.EuroMiniProducts.find(item => item.id === body.bank_id);
      const amount = window.EuroMiniPricing.basePrice(card) + (body.tier === 'plus' ? 6000 : 0) +
        (body.format === 'with_plastic' ? 12000 : 0);
      const valid = body.promo_code === 'CLIENT10';
      data = {price: valid ? amount * .9 : amount, promo_applied: valid,
        message: valid ? 'Скидка 10%' : 'Код не подходит к этой заявке.'};
    } else if (url.endsWith('/web/orders')) {
      guestOrders.push(body);
      if (guestOrders.length === 1) throw new Error('Lost response');
      data = {id: 230, price: body.expected_price, promo_applied: true};
    } else throw new Error('Unexpected public endpoint ' + url);
    return new Response(JSON.stringify(data), {status: 200});
  };
  async function until(predicate) {
    for (let i = 0; i < 80; i++) {
      if (predicate()) return;
      await new Promise(resolve => setTimeout(resolve, 12));
    }
    throw new Error('Timed out waiting for checkout');
  }
  const quoted = () => until(() => /₽/.test(get('.checkout-total strong').textContent));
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
    for (const filter of ['travel', 'us', 'physical', 'subscriptions', 'all']) {
      click('[data-filter="' + filter + '"]');
      get('#offer-onyx');
    }
    click('[data-filter="europe"]');
    get('#offer-gold');
    if (document.querySelector('#offer-onyx')) throw new Error('Euro transfer filter includes Onyx');
    click('[data-filter="all"]');
    for (const id of ['onyx', 'travel', 'gold']) {
      const copy = get('#offer-' + id + ' .offer-info').textContent;
      requireText(copy, 'Можно выпустить пластик');
      if (compact(copy).includes('12000')) throw new Error('Unexpected plastic fee in catalogue: ' + id);
    }
    requireText(get('#offer-uk .ec-caption').textContent, 'Кэшбэк до 3%');
    requireText(get('#offer-travel .summary').textContent, 'IBAN');
    requireText(get('#offer-ruby .summary').textContent, 'Для покупок через Google Pay и переводов в долларах.');
    click('#offer-onyx');
    screen('card');
    requireText(get('h1').textContent, 'Onyx Card');
    for (const fact of ['Швейцария', 'Пуэрто-Рико', 'ACH', 'Wire', 'Кэшбэк']) requireText(get('main').textContent, fact);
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
    await quoted();
    requireText(get('.checkout-total strong').textContent, (startingPrice + 18000) + ' ₽');

    click('.wordmark');
    click('#offer-gold');
    click('.choose-package');
    requireText(get('.checkout-packages').textContent, '+6 000 ₽');
    click('.checkout-next');
    requireText(get('.checkout-formats').textContent, '+12 000 ₽');
    click('.checkout-next');
    await quoted();
    requireText(checkGold(24000), 'Base');
    click('[data-edit][href="#packages/gold"]');
    click('input[value="Plus"]');
    await returnToSummary();
    await quoted();
    requireText(checkGold(30000), 'Plus');
    const promo = get('#order-promo');
    if (promo.disabled || promo.readOnly) throw new Error('Promo field is unavailable');
    promo.value = 'ТЕСТ & +';
    promo.dispatchEvent(new Event('input', {bubbles: true}));
    click('[data-edit][href="#format/gold"]');
    click('input[value="Пластиковая"]');
    await returnToSummary();
    await quoted();
    const message = checkGold(42000);
    requireText(message, 'Виртуальная + пластиковая');
    requireText(message, 'ТЕСТ & +');
    click('[data-edit][href="#packages/gold"]');
    click('input[value="Base"]');
    await returnToSummary();
    await quoted();
    checkGold(36000);
    if (!get('.checkout-submit').disabled || get('.promo-bot').hidden) throw new Error('Invalid code allowed');
    const code = get('#order-promo');
    code.value = 'CLIENT10';
    code.dispatchEvent(new Event('input'));
    await quoted();
    requireText(get('.checkout-total strong').textContent, '32 400 ₽');
    click('.checkout-submit');
    if (guestOrders.length || document.activeElement !== get('#order-contact')) throw new Error('Missing contact accepted');
    get('#order-contact').value = 'buyer@';
    get('#order-contact').dispatchEvent(new Event('input'));
    click('.checkout-submit');
    if (guestOrders.length || !get('#contact-hint').textContent) throw new Error('Malformed contact accepted');
    get('#order-contact').value = 'buyer@example.test';
    get('#order-contact').dispatchEvent(new Event('input'));
    click('.checkout-submit');
    await until(() => !get('.checkout-submit').disabled);
    click('.checkout-submit');
    await until(() => !get('.checkout-receipt').hidden);
    if (guestOrders.length !== 2 || JSON.stringify(guestOrders[0]) !== JSON.stringify(guestOrders[1]) ||
        !guestOrders[0].request_key || guestOrders[0].expected_price !== 32400 || guestOrders[0].promo_code !== 'CLIENT10' ||
        guestOrders[0].contact !== 'buyer@example.test') throw new Error('Guest retry or payload incorrect');
    requireText(get('.checkout-receipt h2').textContent, '230');

    for (const id of ['ocean', 'uk', 'ruby']) {
      click('.wordmark');
      click('#offer-' + id);
      click('.choose-package');
      click('.checkout-next');
      screen('order');
      if (document.querySelector('input[name="format"], [data-edit][href^="#format/"]')) {
        throw new Error(id + ' must skip format selection and disallow plastic');
      }
      requireText(get('.order-format').textContent, 'Виртуальная');
      if (id === 'ruby') { await quoted(); requireText(get('.checkout-total strong').textContent, '12 000 ₽'); }
    }
    await checkUnconfirmedRequest();
    document.documentElement.dataset.checkoutCheck = 'passed';
  } catch (error) {
    document.documentElement.dataset.checkoutCheck = error.message;
  }
})();
