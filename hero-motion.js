(() => {
  'use strict';

  const deck = document.querySelector('.hero .deck');
  const catalog = window.EuroCardCatalog;
  if (!deck || !catalog || catalog.length < 3) return;
  const stage = deck.querySelector('.deck-stage');
  const controls = deck.querySelector('.deck-controls');
  const detail = controls.querySelector('.deck-detail');
  const status = deck.querySelector('[role="status"]');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const order = ['onyx', 'orange', 'ocean'];
  const rank = card => order.includes(card.id) ? order.indexOf(card.id) : order.length;
  const cards = [...catalog].sort((a, b) => rank(a) - rank(b));
  const wrap = i => (i + cards.length) % cards.length;
  let active = Math.max(0, cards.findIndex(c => c.id === 'orange'));
  let inView = false;

  // Keep the focusable controls fixed while the same faces move between slots.
  const pieces = cards.map(() => {
    const button = document.createElement('button');
    button.type = 'button';
    button.tabIndex = -1;
    button.className = 'deck-piece';
    button.append(stage.querySelector('.deck-face').cloneNode(true));
    button.querySelector('img').removeAttribute('src');
    return button;
  });

  function select(index, announce = true) {
    active = wrap(index);
    pieces.forEach((piece, i) => {
      const card = cards[i];
      const place = i === active ? 'front' : i === wrap(active - 1) ? 'left' :
        i === wrap(active + 1) ? 'right' : 'away';
      const img = piece.querySelector('img');
      if (place !== 'away' && !img.hasAttribute('src')) img.src = card.face;
      piece.dataset.place = place;
      piece.disabled = place === 'away';
      piece.setAttribute('aria-hidden', String(piece.disabled));
      piece.setAttribute('aria-label', (place === 'front' ? 'Условия ' : 'Показать ') + card.name);
      if (place === 'front') piece.setAttribute('aria-haspopup', 'dialog');
      else piece.removeAttribute('aria-haspopup');
    });
    const card = cards[active];
    detail.dataset.product = card.id;
    detail.querySelector('span').textContent = card.name;
    detail.setAttribute('aria-label', 'Условия ' + card.name);
    if (announce) status.textContent = card.name + ', карта ' + (active + 1) + ' из ' + cards.length;
  }
  select(active, false);
  stage.replaceChildren(...pieces);
  controls.hidden = false;

  controls.addEventListener('click', event => {
    const step = event.target.closest('[data-step]');
    if (step) select(active + Number(step.dataset.step));
  });
  deck.addEventListener('keydown', event => {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    if (stage.contains(event.target)) detail.focus({preventScroll: true});
    select(active + (event.key === 'ArrowLeft' ? -1 : 1));
  });

  let start;
  let skipClick = false;
  stage.addEventListener('pointerdown', event => {
    if (!event.isPrimary || event.button !== 0) {
      start = null;
      return;
    }
    start = {x: event.clientX, y: event.clientY, id: event.pointerId};
    skipClick = false;
    event.target.setPointerCapture(event.pointerId);
  });
  stage.addEventListener('pointercancel', () => { start = null; });
  stage.addEventListener('pointerup', event => {
    if (start?.id !== event.pointerId) return;
    const dx = event.clientX - start.x;
    const dy = event.clientY - start.y;
    start = null;
    skipClick = Math.hypot(dx, dy) > 12;
    if (Math.abs(dx) > 38 && Math.abs(dx) > 1.4 * Math.abs(dy)) {
      select(active + (dx < 0 ? 1 : -1));
    }
  });
  stage.addEventListener('click', event => {
    if (skipClick && event.detail) return;
    const index = pieces.indexOf(event.target.closest('button'));
    if (index < 0) return;
    if (index !== active) select(index);
    else detail.click();
  });

  // Give motion only to the cards, keep the landscape and the text still.
  let frame;
  function reset() {
    cancelAnimationFrame(frame);
    frame = 0;
    stage.style.removeProperty('--lean-x');
    stage.style.removeProperty('--lean-y');
  }
  function playback() {
    const running = inView && !document.hidden && !reduced.matches && !document.querySelector('dialog[open]');
    deck.classList.toggle('is-live', running);
    if (!running) reset();
  }
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
      playback();
    }).observe(deck);
  }
  const dialogs = new MutationObserver(playback);
  document.querySelectorAll('dialog').forEach(d => dialogs.observe(d, {attributes:true, attributeFilter:['open']}));
  document.addEventListener('visibilitychange', playback);
  reduced.addEventListener('change', playback);
  stage.addEventListener('pointerleave', reset);
  stage.addEventListener('pointermove', event => {
    if (frame || event.pointerType !== 'mouse' || !deck.classList.contains('is-live')) return;
    frame = requestAnimationFrame(() => {
      frame = 0;
      const rect = stage.getBoundingClientRect();
      stage.style.setProperty('--lean-x', (0.5 - (event.clientY - rect.top) / rect.height) * 13 + 'deg');
      stage.style.setProperty('--lean-y', ((event.clientX - rect.left) / rect.width - 0.5) * 20 + 'deg');
    });
  });
})();
