(() => {
  'use strict';

  // Artwork is keyed by public catalogue ID. Telegram uses different route IDs.
  const editions = {
    onyx:   {back: 'mineral', front: 'return', label: 'Кешбэк'},
    orange: {back: 'luggage', front: 'jet'},
    gold:   {back: 'parcel', front: 'euro', label: 'IBAN · SWIFT'},
    ocean:  {back: 'flag', front: 'dollar', label: 'ACH · Wire'},
    green:  {back: 'calendar', front: 'usdt', label: 'Кешбэк до 3%'},
    ruby:   {back: 'gem', front: 'tether', extra: 'circle'}
  };

  window.euroArtwork = (product, eager = false, checkout = false) => {
    const id = product.catalogId || product.id;
    const {back, front, extra, label} = editions[id];
    const img = (src, attrs = '') => `<img alt="" src="${src}" ${attrs} draggable="false" decoding="async" loading="${eager ? 'eager' : 'lazy'}">`;
    const object = (asset, layer) => `<span class="ec-object ec-${asset} ec-${layer}">${img('assets/' + (asset === 'usdt' ? 'catalog-accent-usdt' : 'ec-' + asset) + '.webp')}</span>`;
    return `<ec-art class="ec-${id}" aria-hidden="true">
      <span class="ec-rig">
        ${object(back, 'rear')}
        <span class="ec-plastic"><span class="ec-surface">${img(product.face, 'width="1104" height="696"' + (checkout ? ' id="card-image"' : ''))}</span></span>
        ${object(front, 'near')}
        ${extra ? object(extra, 'extra') : ''}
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
