// Only injected into a temporary copy of the website checkout by browser.py.
(() => {
  const requests = [];
  window.fetch = async (input, options) => {
    const url = new URL(input, location.href);
    if (url.pathname === '/api/v1/health') {
      return Response.json({status: 'ok', pricing_version: 2, server_time: new Date().toISOString()});
    }
    if (options?.method !== 'POST') throw new Error('Unexpected request: ' + url.pathname);
    const body = JSON.parse(options.body);
    if (url.pathname === '/api/v1/web/quote') {
      const base = 24000 + (body.tier === 'plus' ? 6000 : 0) + (body.format === 'with_plastic' ? 12000 : 0);
      const valid = body.promo_code === 'CLIENT10';
      return Response.json({price: valid ? base * .9 : base, promo_applied: valid, message: valid ? 'Скидка 10%' : ''});
    }
    if (url.pathname !== '/api/v1/web/orders') throw new Error('Unexpected request: ' + url.pathname);
    requests.push(body);
    if (requests.length === 1) throw new Error('Response lost after submission');
    return Response.json({id: 407, price: body.expected_price, promo_applied: true});
  };

  function get(selector) {
    const node = document.querySelector(selector);
    if (!node) throw new Error('Missing ' + selector);
    return node;
  }
  function expect(condition, message) {
    if (!condition) throw new Error(message);
  }
  async function until(predicate, message) {
    for (let i = 0; i < 100; i++) {
      if (predicate()) return;
      await new Promise(resolve => setTimeout(resolve, 12));
    }
    throw new Error(message);
  }
  const amount = node => Number(node.textContent.replace(/\D/g, ''));

  function layout(step) {
    const form = get('#checkout-content').getBoundingClientRect();
    const preview = get('.card-scene').getBoundingClientRect();
    expect(document.documentElement.scrollWidth <= innerWidth + 1, 'Horizontal overflow on ' + step);
    expect(form.width > 0 && preview.width > 0, 'Missing form or card preview on ' + step);
    if (innerWidth >= 1200) {
      expect(form.right <= preview.left + 1 && form.bottom > preview.top, 'Checkout columns did not share a row on ' + step);
      expect(preview.right - form.left >= 1050 && form.width >= 520, 'Checkout narrowed to mobile width on ' + step);
    } else {
      expect(preview.bottom <= form.top + 1 || form.bottom <= preview.top + 1, 'Mobile preview covers the form on ' + step);
    }
  }

  async function selectAndContinue(value, nextSelector) {
    get('input[value="' + value + '"]').click();
    get('.checkout-next').click();
    await until(() => document.querySelector(nextSelector), 'Did not reach ' + nextSelector);
  }
  const totalIs = value => amount(get('.checkout-total strong')) === value;

  async function run() {
    await until(() => document.querySelector('.checkout-packages'), 'Packages did not open');
    expect(get('#card-name').textContent.includes('Gold'), 'Card preview does not match URL');
    expect(!document.querySelector('script[src*="telegram-web-app"], link[href^="app.css"]'), 'Website loaded the Mini App shell');
    layout('packages');
    await selectAndContinue('Plus', '.checkout-formats');
    layout('format');
    await selectAndContinue('Пластиковая', '#order-contact');
    await until(() => totalIs(37800), 'Promo in catalog link did not discount 42,000 to 37,800');
    expect(amount(get('#preview-total')) === 37800 && get('#preview-plan').textContent === 'Plus',
           'Sidebar and form show different conditions');
    expect(get('#order-promo').value === 'CLIENT10', 'Promo not prefilled');
    layout('summary');
    get('[data-edit][href^="#packages"]').click();
    await until(() => document.querySelector('.checkout-packages'), 'Package editor did not open');
    await selectAndContinue('Base', '#order-contact');
    await until(() => totalIs(32400), 'Editing package did not update discounted total');
    expect(amount(get('#preview-total')) === 32400 && get('#preview-plan').textContent === 'Base',
           'Sidebar did not update after changing the package');
    get('#order-contact').value = 'buyer@example.test';
    get('#order-contact').dispatchEvent(new Event('input', {bubbles: true}));
    get('.checkout-submit').click();
    await until(() => requests.length === 1 && !get('.checkout-submit').disabled, 'Cannot retry an unconfirmed request');
    get('.checkout-submit').click();
    await until(() => !get('.checkout-receipt').hidden, 'Receipt did not appear');
    expect(requests.length === 2 && requests[0].request_key && JSON.stringify(requests[0]) === JSON.stringify(requests[1]),
           'Retry changed the submitted order');
    const order = requests[0];
    expect(order.bank_id === 'gold' && order.tier === 'base' && order.format === 'with_plastic' &&
           order.expected_price === 32400 && order.promo_code === 'CLIENT10' && order.contact === 'buyer@example.test',
           'Order differs from the selected options');
    expect(get('.checkout-receipt h2').textContent.includes('407'), 'Missing confirmed order number');
  }
  document.addEventListener('DOMContentLoaded', () => {
    run().then(() => { document.documentElement.dataset.checkoutCheck = 'passed'; })
      .catch(error => { document.documentElement.dataset.checkoutCheck = error.message; });
  }, {once: true});
})();
