(() => {
  'use strict';
  const promo = new URLSearchParams(location.search).get('promo')?.trim().slice(0, 64);
  if (!promo) return;

  // Carry only the discount code between the catalog, card details and checkout.
  for (const link of document.querySelectorAll('a[href^="/cards/"], a[href^="/checkout.html?"], a[href="/#cards"]')) {
    const url = new URL(link.href);
    if (url.origin !== location.origin) continue;
    url.searchParams.set('promo', promo);
    link.href = url.pathname + url.search + url.hash;
  }
})();
