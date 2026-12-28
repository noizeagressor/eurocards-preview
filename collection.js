(() => {
  'use strict';

  // Artwork is keyed by public catalogue ID. Telegram uses different route IDs.
  const editions = {
    onyx:   {back: 'wallet', front: 'refund', label: 'Кэшбэк'},
    orange: {back: 'luggage', front: 'jet', label: 'IBAN · SEPA'},
    gold:   {back: 'eu', front: 'euroblue', label: 'IBAN · SWIFT'},
    ocean:  {back: 'flag', front: 'dollar', label: 'ACH · Wire'},
    green:  {back: 'calendar', front: 'usdt', label: 'Кэшбэк до 3%'},
    ruby:   {back: 'bank', front: 'circle', label: 'Реквизиты США'}
  };
  const web = document.getElementById('product-grid') || document.querySelector('.checkout-page');
  const badges = {
    onyx:   ['ec-refund', 429, 461, 'Кэшбэк до 2%'],
    orange: ['scene-flight', 160, 160, 'IBAN · SEPA'],
    gold:   ['scene-euro', 160, 160, 'IBAN · SWIFT'],
    ocean:  ['scene-usd', 160, 160, 'ACH · Wire'],
    green:  ['scene-cashback', 160, 160, 'Кэшбэк до 3%'],
    ruby:   ['ec-gem', 420, 411, '0 USD в месяц']
  };

  window.euroVisaTier = label => {
    if (label === 'Basic · Visa Platinum') return '<span class="fee-tier"><img src="assets/brands/visa-platinum.svg" alt="Visa Platinum" width="128" height="80">Basic</span>';
    if (label === 'Plus · Visa Signature') return '<span class="fee-tier"><img src="assets/brands/visa-signature.svg" alt="Visa Signature" width="128" height="80">Plus</span>';
    return '';
  };

  window.euroArtwork = (product, eager = false, checkout = false) => {
    const id = product.catalogId || product.id;
    const img = (src, attrs = '') => `<img alt="" src="${src}" ${attrs} draggable="false" decoding="async" loading="${eager ? 'eager' : 'lazy'}">`;
    const plastic = `<span class="ec-plastic"><span class="ec-surface">${img(product.face, 'width="1104" height="696"' + (checkout ? ' id="card-image"' : ''))}</span></span>`;
    if (web) {
      const [asset, width, height, caption] = badges[id];
      const size = id === 'onyx' ? 1660 : 1200;
      return `<ec-art class="ec-${id} ec-edition" aria-hidden="true">
        ${checkout ? '' : img(`assets/scene-${id}.webp`, `class="ec-landscape" width="${size}" height="${size / 2}"`)}
        <span class="ec-rig">${plastic}</span>
        ${checkout ? '' : `<span class="ec-caption"><span>${img(`assets/${asset}.webp`, `width="${width}" height="${height}"`)}<b>${caption}</b></span></span>`}
      </ec-art>`;
    }

    const {back, front, label} = editions[id];
    const object = (asset, layer) => `<span class="ec-object ec-${asset} ec-${layer}">${img('assets/' + (asset === 'usdt' ? 'catalog-accent-usdt' : 'ec-' + asset) + '.webp')}</span>`;
    return `<ec-art class="ec-${id}" aria-hidden="true">
      <span class="ec-rig">
        ${object(back, 'rear')}
        ${plastic}
        ${object(front, 'near')}
        ${label && !checkout ? `<span class="ec-caption"><span>${label}</span></span>` : ''}
      </span>
    </ec-art>`;
  };

  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const visible = new Set();
  function playback() {
    const modal = document.querySelector('dialog[open]');
    for (const art of visible) {
      art.classList.toggle('is-playing', !document.hidden && !reduce.matches && (!modal || modal.contains(art)));
    }
  }
  const observer = new IntersectionObserver(entries => {
    for (const {target, isIntersecting} of entries) {
      if (isIntersecting && target.isConnected) visible.add(target);
      else {
        visible.delete(target);
        target.classList.remove('is-playing');
      }
    }
    playback();
  });
  document.querySelectorAll('dialog').forEach(dialog => {
    new MutationObserver(playback).observe(dialog, {attributes: true, attributeFilter: ['open']});
  });
  document.addEventListener('visibilitychange', playback);
  reduce.addEventListener('change', playback);

  customElements.define('ec-art', class extends HTMLElement {
    connectedCallback() {
      observer.observe(this);
      const target = this.closest('.product-tile, .offer, .detail-hero, .detail-header, .card-scene') || this;
      const listeners = new AbortController();
      this.listeners = listeners;
      const opts = {signal: listeners.signal, passive: true};
      const reset = () => {
        cancelAnimationFrame(this.frame);
        this.frame = 0;
        this.style.removeProperty('--mx');
        this.style.removeProperty('--my');
        this.classList.remove('is-hover');
      };
      const move = event => {
        if (reduce.matches || event.pointerType === 'touch' || this.frame) return;
        this.frame = requestAnimationFrame(() => {
          this.frame = 0;
          const rect = target.getBoundingClientRect();
          if (!rect.width || !rect.height) return;
          const axis = n => Math.max(-1, Math.min(1, n * 2 - 1)).toFixed(3);
          this.style.setProperty('--mx', axis((event.clientX - rect.left) / rect.width));
          this.style.setProperty('--my', axis((event.clientY - rect.top) / rect.height));
          this.classList.add('is-hover');
        });
      };
      target.addEventListener('pointerenter', move, opts);
      target.addEventListener('pointermove', move, opts);
      target.addEventListener('pointerleave', reset, opts);
      target.addEventListener('pointercancel', reset, opts);
      target.addEventListener('focusin', e => {
        if (e.target.matches(':focus-visible')) this.classList.add('is-hover');
      }, opts);
      target.addEventListener('focusout', reset, opts);
    }
    disconnectedCallback() {
      this.listeners.abort();
      cancelAnimationFrame(this.frame);
      observer.unobserve(this);
      visible.delete(this);
    }
  });
})();
