(() => {
  'use strict';
  const format = new Intl.NumberFormat('ru-RU', {maximumFractionDigits: 2});
  const RUB = value => format.format(value) + ' ₽';

  // These examples are a snapshot of the dated tariffs printed in the article.
  // All calculations stay in the browser, including the reader's exchange rate.
  const costs = document.querySelector('[data-subscription-cost]');
  if (costs) {
    const price = costs.querySelector('#amount');
    const rate = costs.querySelector('#rate');
    const count = costs.querySelector('#repeats');
    const fee = costs.querySelector('#support');
    const output = costs.querySelector('output');
    const update = () => {
      if (![price, rate].every(field => field.validity.valid && field.value !== '')) {
        output.textContent = 'Проверьте цену и курс. Укажите положительные числа с точностью до сотых.';
        return;
      }
      const subtotal = Math.round(price.valueAsNumber * 100) * Number(count.value) / 100;
      const rubles = subtotal * rate.valueAsNumber;
      const total = document.createElement('span');
      total.className = 'math';
      total.textContent = RUB(rubles + Number(fee.value));
      const description = Number(fee.value)
        ? ' USD за сервис, или ' + RUB(rubles) + '. С учётом разовой услуги EuroCards'
        : ' USD за сервис. Итого по вашему курсу';
      output.replaceChildren(format.format(subtotal) + description, total);
    };
    costs.addEventListener('input', update);
    update();
    costs.hidden = false;
  }

  const quote = document.querySelector('[data-package-cost]');
  if (quote) {
    const choice = quote.querySelector('select');
    const plus = quote.querySelector('#plus');
    const physical = quote.querySelector('#plastic');
    const output = quote.querySelector('output');
    const update = () => {
      const current = choice.selectedOptions[0];
      physical.disabled = !current.hasAttribute('data-physical');
      if (physical.disabled) physical.checked = false;
      quote.querySelector('[data-format-note]').hidden = !physical.disabled;
      const base = Number(current.dataset.base);
      const extras = [plus, physical].reduce((sum, option) =>
        sum + (option.checked ? Number(option.value) : 0), 0);
      output.textContent = RUB(base + extras);
    };
    quote.addEventListener('input', update);
    update();
    quote.hidden = false;
  }

  const copy = document.querySelector('[data-copy-letter]');
  if (copy && navigator.clipboard?.writeText) {
    copy.hidden = false;
    copy.addEventListener('click', async () => {
      const sample = document.getElementById('letter');
      try {
        await navigator.clipboard.writeText(sample.innerText.trim());
        copy.textContent = 'Письмо скопировано';
      } catch {
        const range = document.createRange();
        range.selectNodeContents(sample);
        const selection = window.getSelection();
        selection.removeAllRanges();
        selection.addRange(range);
        copy.textContent = 'Скопируйте выделенный текст';
      }
    });
  }
})();
