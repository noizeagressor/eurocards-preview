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

  function calculator(selector, fields, message, calculate) {
    const form = document.querySelector(selector);
    if (!form) return;
    const inputs = fields.map(id => form.querySelector('#' + id));
    const output = form.querySelector('output');
    const update = () => {
      if (!inputs.every(field => field.validity.valid && field.value !== '')) {
        output.textContent = message;
        return;
      }
      // Calculate in integer cents or kopecks, including the comparison of displayed rates.
      const amounts = inputs.map(field => Math.round(field.valueAsNumber * 100));
      const [description, result] = calculate(amounts, form);
      const total = document.createElement('span');
      total.className = 'math';
      total.textContent = result;
      output.replaceChildren(description, total);
    };
    form.addEventListener('input', update);
    update();
    form.hidden = false;
  }

  calculator('[data-topup]', ['rub-a', 'eur-a', 'rub-b', 'eur-b'],
    'Проверьте суммы. Укажите числа от 0,01 до 100 000 000 с точностью до сотых.',
    ([rubA, eurA, rubB, eurB]) => {
      const first = Math.round(rubA * 100 / eurA);
      const second = Math.round(rubB * 100 / eurB);
      const price = rate => (rate ? RUB(rate / 100) : 'меньше 0,01 ₽') + ' за евро';
      const rates = 'Первый вариант — ' + price(first) + '. Второй — ' + price(second) + '.';
      const cheaper = first < second ? 'Первый' : 'Второй';
      const result = first === second
        ? 'С точностью до копейки цены одинаковы'
        : cheaper + ' дешевле на ' + price(Math.abs(first - second));
      return [rates, result];
    });

  calculator('[data-stay]', ['hold-one', 'hold-two', 'unpaid', 'spending'],
    'Проверьте суммы. Укажите числа от 0 до 100 000 000 с точностью до сотых.',
    ([first, second, unpaid, spending], form) => {
      const overlap = form.querySelector('#overlap').checked;
      const reserve = overlap ? first + second : Math.max(first, second);
      const usd = cents => format.format(cents / 100) + ' USD';
      const deposits = overlap
        ? 'На оба депозита одновременно нужно ' + usd(reserve) + '.'
        : 'Достаточно суммы большего депозита — ' + usd(reserve) + '.';
      return [deposits + ' Всего с учётом доплаты за проживание и расходов в поездке',
        usd(reserve + unpaid + spending)];
    });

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
