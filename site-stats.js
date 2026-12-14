(() => {
  'use strict';
  // No form data, full URLs, referrer strings or Telegram identifiers leave the page.
  const key = 'ec:site:v1';
  const skip = 'ec:site:off';
  const pages = {'/': 'home', '/index.html': 'home', '/info.html': 'info', '/checkout.html': 'checkout',
    '/journal/subscriptions.html': 'subscriptions', '/journal/topup.html': 'topup', '/journal/transfers.html': 'transfers'};
  const page = pages[location.pathname];
  if (!page || location.origin !== 'https://evrocards.ru') return;

  const toggle = document.querySelector('#site-stats-toggle');
  const disabled = navigator.doNotTrack === '1' || navigator.globalPrivacyControl === true;
  try {
    if (toggle) {
      toggle.hidden = false;
      const render = () => {
        toggle.disabled = disabled;
        toggle.textContent = disabled ? 'Статистика отключена в браузере' :
          localStorage.getItem(skip) ? 'Разрешить статистику' : 'Отключить статистику';
      };
      render();
      toggle.addEventListener('click', () => {
        if (localStorage.getItem(skip)) localStorage.removeItem(skip);
        else {
          localStorage.setItem(skip, '1');
          localStorage.removeItem(key);
        }
        render();
      });
    }
    if (disabled || localStorage.getItem(skip)) return;
  } catch {
    if (toggle) toggle.hidden = true;
    return;
  }
  if (navigator.webdriver || !window.crypto?.getRandomValues) return;

  const channels = {
    telegram: ['t.me', 'telegram.org', 'telegram.me'], instagram: ['instagram.com'],
    threads: ['threads.net', 'threads.com'], vk: ['vk.com', 'vk.ru'], avito: ['avito.ru'],
    premsales: ['premsales.ru'], tiktok: ['tiktok.com'], youtube: ['youtube.com', 'youtu.be'],
    google: ['google.com', 'google.ru'], yandex: ['ya.ru', 'yandex.ru', 'yandex.com', 'dzen.ru'],
    ai: ['chatgpt.com', 'claude.ai', 'perplexity.ai'], qr: [], partner: []
  };
  function source() {
    const tag = new URLSearchParams(location.search).get('utm_source')?.trim().toLowerCase();
    const aliases = {ig: 'instagram', tg: 'telegram', yt: 'youtube', tt: 'tiktok', insta: 'instagram'};
    if (Object.hasOwn(channels, tag)) return tag;
    if (Object.hasOwn(aliases, tag)) return aliases[tag];
    if (tag) return 'other';
    if (!document.referrer) return 'direct';
    const host = new URL(document.referrer).hostname;
    if (host === location.hostname) return 'direct';
    return Object.entries(channels).find(([, domains]) =>
      domains.some(d => host === d || host.endsWith('.' + d)))?.[0] || 'other';
  }

  function uuid() {
    if (crypto.randomUUID) return crypto.randomUUID();
    const bytes = crypto.getRandomValues(new Uint8Array(16));
    bytes[6] = 64 | (bytes[6] & 15);
    bytes[8] = 128 | (bytes[8] & 63);
    return Array.from(bytes, (b, i) => ([4, 6, 8, 10].includes(i) ? '-' : '') +
      b.toString(16).padStart(2, '0')).join('');
  }

  function identity() {
    let saved;
    try { saved = JSON.parse(localStorage.getItem(key)); } catch {}
    const now = Date.now();
    const age = now - saved?.created;
    if (!saved?.browser || !(age >= 0 && age < 30 * 86400000)) saved = {browser: uuid(), created: now};
    const idle = now - saved.last;
    if (!saved.visit || !(idle >= 0 && idle < 1800000)) {
      saved.visit = uuid();
      saved.source = source();
      saved.device = /iPad|Tablet|Android(?!.*Mobile)/i.test(navigator.userAgent) ||
        (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1) ? 'tablet' :
        /Mobi|iPhone|iPod/i.test(navigator.userAgent) ? 'mobile' : 'desktop';
    }
    saved.last = now;
    localStorage.setItem(key, JSON.stringify(saved));
    const {browser, visit, source: channel, device} = saved;
    return {browser, visit, source: channel, device};
  }

  const opts = {credentials: 'omit', referrerPolicy: 'no-referrer', redirect: 'error', cache: 'no-store'};
  let enabled = false;
  function track(kind, card = '') {
    try {
      if (!enabled || localStorage.getItem(skip)) return;
      const event = {...identity(), event_id: uuid(), page, kind, card};
      fetch('/api/v1/web/events', {...opts, method: 'POST', keepalive: true,
        headers: {'Content-Type': 'application/json'}, body: JSON.stringify(event)}).catch(() => {});
    } catch { /* Storage and network restrictions must never block checkout. */ }
  }

  function pageView() {
    const main = document.querySelector('#main');
    const card = page === 'checkout' && main?.dataset.step !== 'receipt' ? main?.dataset.product : '';
    track('page', card);
  }

  async function start() {
    if (document.visibilityState !== 'visible') return;
    document.removeEventListener('visibilitychange', start);
    try {
      // The website and API can be deployed or rolled back independently.
      const res = await fetch('/api/v1/health', opts);
      if (!res.ok || res.headers.get('X-Eurocards-Stats') !== '1') return;
      enabled = true;
      pageView();
      window.addEventListener('pageshow', event => { if (event.persisted) pageView(); });
      document.addEventListener('click', event => {
        const target = event.target;
        const link = target.closest('a[href]');
        if (link?.hostname === 't.me' && link.pathname === '/vladethlemon') track('contact');
        const id = target.closest('button[data-product]')?.dataset.product;
        if (page === 'home' && id) {
          const item = window.EuroCardCatalog?.find(product => product.id === id);
          if (item && document.querySelector('#product-dialog')?.open) track('detail', item.miniId || id);
        }
      });
    } catch {}
  }
  document.addEventListener('visibilitychange', start);
  if (document.readyState === 'loading' || document.readyState === 'interactive') {
    document.addEventListener('DOMContentLoaded', start, {once: true});
  } else start();
})();
