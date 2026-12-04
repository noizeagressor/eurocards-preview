// Runs against a temporary copy of app.html during the headless Chrome release check.
(() => {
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

  try {
    if (get('.offer-grid .offer:first-child').id !== 'offer-onyx' || !get('#offer-onyx').classList.contains('offer-featured')) throw new Error('Onyx is not featured');
    for (const filter of ['travel', 'transfers', 'subscriptions', 'all']) {
      get('[data-filter="' + filter + '"]').click();
      get('#offer-onyx');
    }
    get('#offer-onyx').click();
    requireText(get('h1').textContent, 'Onyx Card');
    for (const fact of ['Швейцария', 'Пуэрто-Рико', 'ACH', 'Wire', 'кешбэк', 'eSIM']) requireText(get('main').textContent, fact);
    get('a[href="#order/onyx"]').click();
    const onyx = window.EuroMiniProducts.find(product => product.id === 'onyx');
    const startingPrice = window.EuroMiniPricing.basePrice(onyx);
    get('.checkout-packages label:nth-of-type(2)').click();
    get('.checkout-formats label:nth-of-type(2)').click();
    requireText(get('.checkout-total strong').textContent, (startingPrice + 18000) + ' ₽');
    get('.wordmark').click();
    get('#offer-gold').click();
    get('a[href="#order/gold"]').click();
    const plans = document.querySelectorAll('.checkout-packages label');
    const formats = document.querySelectorAll('.checkout-formats label');
    requireText(plans[1].textContent, '+6 000 ₽');
    requireText(formats[1].textContent, '+12 000 ₽');
    requireText(checkGold(24000), 'Base');
    plans[1].click();
    requireText(checkGold(30000), 'Plus');
    const promo = get('#order-promo');
    if (promo.disabled || promo.readOnly) throw new Error('Promo field is unavailable');
    promo.value = 'ТЕСТ & +';
    promo.dispatchEvent(new Event('input', {bubbles: true}));
    formats[1].click();
    const message = checkGold(42000);
    requireText(message, 'Виртуальная + пластиковая');
    requireText(message, 'ТЕСТ & +');
    plans[0].click();
    checkGold(36000);
    document.documentElement.dataset.checkoutCheck = 'passed';
  } catch (error) {
    document.documentElement.dataset.checkoutCheck = error.message;
  }
})();
