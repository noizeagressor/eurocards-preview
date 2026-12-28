(() => {
  'use strict';

  const deck = document.querySelector('.hero .deck');
  const catalog = window.EuroCardCatalog;
  if (!deck || !catalog || catalog.length < 3) return;
  const stage = deck.querySelector('.deck-stage');
  const controls = deck.querySelector('.deck-controls');
  const detail = controls.querySelector('.deck-detail');
  const picker = controls.querySelector('.deck-picker');
  if (!picker) return;
  const status = deck.querySelector('[role="status"]');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const order = ['orange', 'ocean', 'gold', 'green', 'ruby', 'onyx'];
  const rank = card => order.includes(card.id) ? order.indexOf(card.id) : order.length;
  const cards = [...catalog].sort((a, b) => rank(a) - rank(b));
  const wrap = i => (i + cards.length) % cards.length;
  let active = -1;

  const swatches = cards.map((card, i) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'deck-swatch';
    button.dataset.card = card.id;
    button.title = card.name;
    button.setAttribute('aria-label', 'Показать ' + card.name);
    button.addEventListener('click', () => select(i));
    return button;
  });
  const pieces = cards.map((card, i) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.tabIndex = -1;
    button.className = 'deck-piece';
    button.append(stage.querySelector('.deck-face').cloneNode(true));
    const image = button.querySelector('img');
    // At startup only the first card and its two neighbours are visible.
    if (i > 1 && i < cards.length - 1) image.fetchPriority = 'low';
    image.src = card.face;
    return button;
  });

  function select(index) {
    const previous = active;
    active = wrap(index);
    if (active === previous) return;
    pieces.forEach((piece, i) => {
      const place = i === active ? 'front' : i === wrap(active - 1) ? 'left' :
        i === wrap(active + 1) ? 'right' : 'away';
      piece.dataset.place = place;
      piece.disabled = place === 'away';
      piece.setAttribute('aria-hidden', String(piece.disabled));
      piece.setAttribute('aria-label', (place === 'front' ? 'Условия ' : 'Показать ') + cards[i].name);
      if (place === 'front') piece.setAttribute('aria-haspopup', 'dialog');
      else piece.removeAttribute('aria-haspopup');
      swatches[i].tabIndex = i === active ? 0 : -1;
      swatches[i].setAttribute('aria-pressed', String(i === active));
    });
    const card = cards[active];
    detail.dataset.product = card.id;
    detail.querySelector('span').textContent = card.name;
    detail.setAttribute('aria-label', 'Условия ' + card.name);
    if (previous >= 0) status.textContent = card.name + ', карта ' + (active + 1) + ' из ' + cards.length;
  }
  select(0);
  stage.replaceChildren(...pieces);
  picker.replaceChildren(...swatches);
  controls.hidden = false;

  controls.addEventListener('click', event => {
    const step = event.target.closest('[data-step]');
    if (step) select(active + Number(step.dataset.step));
  });
  deck.addEventListener('keydown', event => {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    const target = {ArrowLeft: active - 1, ArrowRight: active + 1, Home: 0, End: cards.length - 1}[event.key];
    if (target === undefined) return;
    event.preventDefault();
    select(target);
    if (picker.contains(event.target)) swatches[active].focus({preventScroll: true});
    else if (stage.contains(event.target)) detail.focus({preventScroll: true});
  });

  let start;
  let frame;
  let skipClick = false;
  function reset() {
    start = null;
    cancelAnimationFrame(frame);
    frame = 0;
    stage.classList.remove('is-dragging');
    for (const key of ['--drag-x', '--lean-x', '--lean-y', '--glint']) stage.style.removeProperty(key);
  }
  reduced.addEventListener('change', reset);
  stage.addEventListener('pointerleave', () => {
    if (!start) reset();
  });
  stage.addEventListener('pointerdown', event => {
    if (!event.isPrimary || event.button !== 0) return;
    start = {x: event.clientX, y: event.clientY, time: event.timeStamp, id: event.pointerId};
    skipClick = false;
    event.target.setPointerCapture(event.pointerId);
  });
  stage.addEventListener('lostpointercapture', event => {
    if (start?.id === event.pointerId) reset();
  });
  stage.addEventListener('pointercancel', reset);
  stage.addEventListener('pointermove', event => {
    if (!event.isPrimary || (!start && event.pointerType !== 'mouse')) return;
    const dx = start ? event.clientX - start.x : 0;
    if (start && Math.hypot(dx, event.clientY - start.y) > 10) skipClick = true;
    if (frame || reduced.matches) return;
    frame = requestAnimationFrame(() => {
      frame = 0;
      const rect = stage.getBoundingClientRect();
      const x = Math.max(0, Math.min(1, (event.clientX - rect.left) / rect.width));
      const y = Math.max(0, Math.min(1, (event.clientY - rect.top) / rect.height));
      stage.style.setProperty('--lean-x', (0.5 - y) * 7 + 'deg');
      stage.style.setProperty('--lean-y', (x - 0.5) * 11 + 'deg');
      stage.style.setProperty('--glint', (15 + x * 70) + '%');
      if (start && skipClick) {
        stage.classList.add('is-dragging');
        stage.style.setProperty('--drag-x', Math.max(-65, Math.min(65, dx * 0.45)) + 'px');
      }
    });
  });
  stage.addEventListener('pointerup', event => {
    if (start?.id !== event.pointerId) return;
    const dx = event.clientX - start.x;
    const dy = event.clientY - start.y;
    const flick = Math.abs(dx) > 18 && Math.abs(dx) > (event.timeStamp - start.time) * 0.5;
    skipClick ||= Math.hypot(dx, dy) > 10;
    reset();
    if ((Math.abs(dx) > 38 || flick) && Math.abs(dx) > 1.4 * Math.abs(dy)) {
      select(active + (dx < 0 ? 1 : -1));
    }
  });
  stage.addEventListener('click', event => {
    if (skipClick && event.detail) return;
    const index = pieces.indexOf(event.target.closest('button'));
    if (index < 0) return;
    if (index === active) detail.click();
    else select(index);
  });
})();
