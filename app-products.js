(() => {
  'use strict';

  // Public product names only. Website and Telegram use different IDs for two cards.
  const cards = [
    {
      id: 'onyx', name: 'Onyx Card', country: 'Швейцария', region: 'Сервис в Швейцарии', flag: 'ch',
      face: 'assets/ec-satin-onyx.webp',
      price: 30000,
      sale: {price: 24000, start: Date.parse('2026-12-04T10:05:00Z'), end: Date.parse('2026-12-14T10:05:00Z')},
      primaryFilter: 'travel', filters: ['travel', 'subscriptions', 'us'],
      criteria: ['physical', 'ach', 'wire', 'stablecoins'],
      purpose: {us: 'Доллары по ACH и Fedwire зачисляются в USDC.'},
      summary: 'Для поездок, подписок и выплат из США.', miniSummary: 'До 5 карт на Plus для поездок, подписок и выплат из США.',
      description: 'У Onyx кредитный BIN Пуэрто-Рико. Вы тратите только свои деньги, кредитной линии нет. Для оформления нужен адрес в поддерживаемой стране.',
      highlights: ['До 5 карт на Plus, включая пластик', 'Кэшбэк до 2% за покупки', 'Личные реквизиты в США для ACH и Fedwire'],
      task: 'Поездки, подписки и выплаты в долларах',
      jurisdiction: 'Швейцария', bin: 'Пуэрто-Рико', binFlag: 'pr', creditBin: true, format: 'Visa, виртуальная и пластиковая',
      transfers: 'Реквизиты США на ваше имя для ACH и Fedwire. Доллары поступают на баланс в USDC.',
      alternatives: 'ACH, Fedwire, USDT или USDC',
      funding: 'Также доступны ACH, Fedwire, USDT и USDC. Реквизиты США не принимают SWIFT.',
      feeTitle: 'Тарифы карты', feeShort: 'Basic бесплатно, Plus 29,99 USD в месяц',
      feeScope: 'Тариф карты оплачивается отдельно от услуг EuroCards.',
      fees: [['Basic · Visa Platinum', '0 USD в месяц'], ['Plus · Visa Signature', '29,99 USD в месяц'], ['Пополнение по ACH', 'Basic 1 USD · Plus 0 USD']],
      feeNote: 'До 5 карт на Plus и до 3 на Basic. Виртуальные карты и пластик считаются вместе.',
      extra: [['Как работает кэшбэк', 'За покупки от 30 USD на Basic возвращается 1% (до 100 USD в месяц), на Plus — 2% (до 300 USD в месяц). В торговых точках ЕС кэшбэка нет.']],
      check: 'Нужны документ и адрес проживания в поддерживаемой стране. Срок и стоимость доставки зависят от адреса.'
    },
    {
      id: 'orange', name: 'Orange Card', country: 'Великобритания', flag: 'gb', miniId: 'travel', price: 24000,
      face: 'assets/ec-satin-orange.webp',
      primaryFilter: 'travel', filters: ['travel', 'us', 'europe', 'subscriptions'],
      criteria: ['physical', 'ach', 'wire', 'iban', 'sepa', 'stablecoins'],
      purpose: {us: 'Для ACH и Fedwire нужна версия с реквизитами США.', europe: 'Личный IBAN для переводов в евро по SEPA.'},
      summary: 'Для поездок и переводов в евро.', miniSummary: 'Личный IBAN, переводы по SEPA и кэшбэк за покупки в поездках.',
      description: 'Получайте евро на личный IBAN и переводите деньги по SEPA. В поездках можно платить телефоном или пластиком. Для выплат в долларах есть отдельная версия с реквизитами США.',
      highlights: ['Личный IBAN и переводы по SEPA', 'Кэшбэк за покупки', 'Снятие наличных с пластиковой карты'],
      task: 'Поездки, снятие наличных и платежи в евро',
      bin: 'Великобритания', format: 'Виртуальная и пластиковая',
      transfers: 'Личный IBAN для переводов в EUR по SEPA. В версии с реквизитами США доступны routing number и account number для ACH и Fedwire.',
      alternatives: 'USDT, USDC, SEPA или перевод в USD по условиям версии',
      funding: 'Также доступны USDT и USDC. Если хотите пополнять карту в евро по SEPA или в долларах по американским реквизитам, сообщите об этом при выборе версии.',
      feeTitle: 'Опции EuroCards', feeShort: 'Комиссии за обмен и снятие зависят от версии карты',
      feeScope: 'Можно выбрать одну или обе опции.',
      fees: [['Сопровождение Plus', '+6 000 ₽'], ['Пластик к виртуальной карте', '+12 000 ₽']],
      feeNote: 'Тариф за снятие наличных и конвертацию проверим для выбранной версии. Банкомат может взять свою комиссию.',
      extra: [['В поездке', 'Для оплаты на месте можно взять пластик. Если планируете арендовать автомобиль или оставить депозит в отеле, заранее уточните, какой тип карты там принимают.']],
      check: 'До оплаты проверим доступность нужных реквизитов, требования к документам и доставку пластика в вашу страну.'
    },
    {
      id: 'gold', name: 'Gold Card', country: 'Болгария', flag: 'bg', price: 24000,
      face: 'assets/ec-satin-gold.webp',
      primaryFilter: 'europe', filters: ['travel', 'europe'],
      criteria: ['physical', 'iban', 'sepa', 'swift', 'sepaInstant'], wallets: ['applepay'],
      purpose: {europe: 'Личный IBAN, SEPA Instant и SWIFT в евро.'},
      summary: 'Для зарплаты в евро и международных переводов.',
      description: 'Получайте зарплату на личный IBAN в Болгарии и отправляйте переводы в евро и долларах.',
      highlights: ['Личный IBAN в Болгарии', 'Переводы SEPA и SEPA Instant', 'SWIFT в евро и долларах США'],
      task: 'Зарплата в евро и международные переводы',
      jurisdiction: 'Болгария', bin: 'Болгария', format: 'Виртуальная и пластиковая',
      transfers: 'SEPA и SEPA Instant в евро, SWIFT в евро и долларах США.',
      alternatives: 'перевод на IBAN',
      funding: 'Евро можно получить по личному IBAN. Для ВТБ и Т-Банка отдельно уточним способ пополнения.',
      feeShort: 'Исходящий SEPA на Standard для граждан стран вне ЕЭЗ — 0,60 €',
      feeScope: 'Тариф Standard для граждан стран вне Европейской экономической зоны.',
      fees: [['Исходящий SEPA или SEPA Instant', '0,60 €'], ['Входящий перевод', '2%'], ['Исходящий SWIFT', '0,5%, от 20 USD']],
      feeNote: 'Для граждан или постоянных жителей стран вне ЕС, ЕЭЗ и Швейцарии проверка при открытии счёта стоит 50 €.',
      extra: [['Получение зарплаты', 'Передайте работодателю личный IBAN. Перед первой выплатой уточните лимит зачисления и требования к документам.']],
      check: 'Нужен загранпаспорт. Доставка в Россию обычно занимает от 10 до 20 дней после отправки.'
    },
    {
      id: 'ocean', name: 'Ocean Card', country: 'США', flag: 'us', price: 24000,
      face: 'assets/ec-satin-ocean.webp',
      primaryFilter: 'us', filters: ['us', 'subscriptions'],
      criteria: ['virtualOnly', 'ach', 'wire', 'stablecoins'],
      purpose: {us: 'Для выплат в долларах по ACH и Wire внутри США.'},
      summary: 'Для выплат от заказчиков из США и покупок в долларах.',
      description: 'Если заказчик переводит доллары внутри США, передайте ему routing number и account number. Деньги можно потратить на покупки в USD.',
      highlights: ['Личные реквизиты для ACH и Wire', 'Без ежемесячной платы', 'Покупки в USD без комиссии'],
      task: 'Выплаты из США и покупки в долларах',
      bin: 'США', format: 'Виртуальная Visa',
      transfers: 'Routing number и account number для входящих переводов в USD по ACH и Wire внутри США.',
      alternatives: 'ACH, Wire, USDC или USDT',
      funding: 'Можно получить доллары по реквизитам США или пополнить баланс в USDC без комиссии сервиса. Для USDT комиссия составляет 0,1%.',
      feeShort: 'Покупки в USD без комиссии, в других валютах 1,5%',
      feeScope: 'Условия виртуальной карты.',
      fees: [['Покупки в USD', '0%'], ['В другой валюте', '1,5%'], ['Обслуживание карты', '0 USD в месяц']],
      extra: [['Контроль расходов', 'В приложении можно ограничить сумму одной покупки и траты за день. Если заметите незнакомое списание, карту можно сразу заморозить.']],
      check: 'Нужен загранпаспорт. Уточните у заказчика тип перевода. До оплаты проверим доступность реквизитов для вашей страны проживания.'
    },
    {
      id: 'green', name: 'Green Card', country: 'Великобритания', flag: 'gb', miniId: 'uk', price: 12000,
      face: 'assets/ec-satin-green.webp',
      primaryFilter: 'subscriptions', filters: ['subscriptions', 'travel'],
      criteria: ['virtualOnly', 'stablecoins'],
      purpose: {travel: 'Оплата телефоном без пластика.'},
      summary: 'Для подписок с автопродлением и покупок онлайн.', miniSummary: 'Для регулярных подписок. Кэшбэк 3% на первые 500 USD покупок в месяц.',
      description: 'Привяжите карту к подпискам, чтобы все ежемесячные списания были в одном месте. Личные реквизиты для получения зарплаты в этот вариант не входят.',
      highlights: ['Британская Visa с долларовым балансом', 'Кэшбэк 3% на первые 500 USD покупок в месяц', 'Оплата в USD без комиссии с долларового баланса'],
      task: 'Подписки и интернет-покупки', bin: 'Великобритания', format: 'Виртуальная Visa',
      transfers: 'Личные банковские реквизиты в предложение не входят.',
      alternatives: 'USDT или USDC',
      funding: 'Можно также пополнить баланс напрямую в USDT или USDC. Перед оплатой подписки сверьте валюту списания с валютой баланса.',
      feeTitle: 'Бесплатный тариф Core', feeShort: 'Покупки в USD с долларового баланса без комиссии',
      feeScope: 'Кэшбэк зависит от суммы подходящих покупок за месяц.',
      fees: [['Обслуживание', '0 USD в месяц'], ['Кэшбэк за первые 500 USD в месяц', '3%'], ['Кэшбэк сверх этой суммы', '1%']],
      feeNote: 'С каждой покупки учитывается до 500 USD. Кэшбэк становится доступен через 14 дней. Сумма выплаты зависит от выбранной валюты.',
      extra: [['Бонусы за подписки', 'На платных тарифах есть повышенный кэшбэк за отдельные ИИ-сервисы, музыку и стриминг. Важны категория продавца и оплата напрямую у сервиса.']],
      check: 'Нужен загранпаспорт. Сообщите, где оформлена подписка и какая страна указана в аккаунте. Проверим требования продавца до оплаты.'
    },
    {
      id: 'ruby', name: 'Ruby Card', country: 'Гонконг', region: 'Сервис в Гонконге', flag: 'hk', price: 12000,
      face: 'assets/ec-satin-ruby.webp',
      primaryFilter: 'subscriptions', filters: ['subscriptions', 'us'],
      criteria: ['virtualOnly', 'stablecoins', 'ach', 'wire', 'swift'], wallets: ['googlepay'],
      purpose: {us: 'Приём USD по ACH, Wire и SWIFT. Счёт недоступен жителям РФ.'},
      summary: 'Для подписок и покупок через Google Pay.', miniSummary: 'Приём USD по ACH, Wire и SWIFT. Счёт недоступен жителям РФ.',
      description: 'Оплачивайте подписки и покупки через Google Pay. В поддерживаемых странах можно открыть отдельный долларовый счёт на своё имя.',
      highlights: ['Личные реквизиты США для приёма USD', 'Входящие переводы ACH, Wire и SWIFT', 'Счёт в USD недоступен жителям РФ'],
      task: 'Покупки и получение переводов в USD',
      jurisdiction: 'Гонконг', bin: 'Уточним для нового выпуска', format: 'Виртуальная Visa',
      transfers: 'Личные реквизиты США для получения долларов по ACH, Wire (Fedwire) и SWIFT. Счёт недоступен жителям РФ и не принимает переводы от отправителей с адресом в РФ.',
      alternatives: 'USDT или USDC, отдельно от счёта в USD',
      funding: 'Баланс карты можно пополнить в USDT или USDC. Для пополнения из рублей долларовые реквизиты не используются.',
      feeShort: 'Покупки в USD без комиссии, в других валютах 1%',
      feeScope: 'Ежемесячной платы за карту нет.',
      fees: [['Покупки в USD', '0%'], ['В другой валюте', '1%'], ['Активация первой карты', '5 USD']],
      feeNote: 'После активации вы сразу получаете 5 USD бонусом на покупки.',
      extra: [['Как получать доллары', 'Для USDT и USDC выдаются отдельные номера счёта. Поступления зачисляются в выбранной валюте один к одному. За приём сервис комиссию не берёт, при SWIFT возможны удержания банков-посредников.']],
      check: 'Проверим доступность счёта в USD по стране проживания и уточним страну выпуска карты (BIN) до оплаты.'
    }
  ];

  window.euroRegionLabel = product => product.bin === product.country
    ? `<span class="bin-tag">BIN</span> ${product.country}`
    : product.region;

  const names = {applepay: 'Apple Pay', googlepay: 'Google Pay'};
  window.euroWalletLogos = ids => ids.map(id =>
    `<img class="pay-mark" src="assets/brands/${id}-compact.png" srcset="assets/brands/${id}-compact.png 4x, assets/brands/${id}-compact.svg 5x" alt="${names[id]}" width="46" height="26">`
  ).join('');

  window.euroPriceTag = (card, plastic = false) =>
    `<mini-base-price class="offer-price" data-product="${card.miniId || card.id}"${plastic ? ' data-plastic' : ''}></mini-base-price>`;

  window.EuroCardCatalog = cards.map(card => ({
    wallets: ['applepay', 'googlepay'],
    ...card,
    formatShort: card.criteria.includes('physical') ? 'Можно выпустить пластик' : 'Только виртуальная',
    region: card.region || card.country,
    binFlag: card.binFlag || (card.bin === card.country ? card.flag : null),
    criteria: [...card.criteria, 'rubTopup'],
    filters: card.criteria.includes('physical') ? [...card.filters, 'physical'] : card.filters,
    fundingShort: 'Из банков РФ через партнёров · ' + card.alternatives,
    funding: 'Из банков РФ — рублями через партнёров. В пакете Plus поможем выбрать способ и проверим курс и комиссию до перевода. ' + card.funding,
    price: window.euroPriceTag(card),
    basePrice: card.price
  }));

  window.euroCardsFor = (items, filter) => filter === 'all' ? items : items
    .filter(card => card.filters.includes(filter))
    .sort((a, b) => Number(b.primaryFilter === filter) - Number(a.primaryFilter === filter));

  window.EuroMiniProducts = window.EuroCardCatalog.map(card => ({
    ...card,
    catalogId: card.id,
    id: card.miniId || card.id,
    price: card.basePrice,
    asset: card.face,
    formats: card.criteria.includes('physical') ? ['Виртуальная', 'Пластиковая'] : ['Виртуальная'],
    facts: [['Пополнение', card.funding], ...card.extra, ['Перед оформлением', card.check]]
  }));
})();

window.EuroMiniPackages = {
  Base: {
    title: 'Самостоятельно по инструкции',
    description: 'После оплаты сообщим название сервиса, объясним ограничения и дадим инструкцию по регистрации, проверке личности и пополнению через P2P.'
  },
  Plus: {
    title: 'С eSIM и поддержкой',
    description: 'Всё из Base, европейская eSIM для SMS, личная поддержка и помощь с пополнением из банков РФ через партнёров.'
  }
};

(() => {
  const rubles = new Intl.NumberFormat('ru-RU', {style: 'currency', currency: 'RUB', maximumFractionDigits: 0});
  const deadlineFormat = new Intl.DateTimeFormat('ru-RU', {
    timeZone: 'Europe/Moscow', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit'
  });
  let serverEpoch;
  let sampledAt;

  function now() {
    return serverEpoch == null ? Date.now() : serverEpoch + performance.now() - sampledAt;
  }

  function setServerTime(isoTime, sample) {
    const epoch = Date.parse(isoTime);
    if (!Number.isFinite(epoch)) return;
    serverEpoch = epoch;
    sampledAt = sample;
    window.dispatchEvent(new Event('eurocards-clock'));
  }

  function basePrice(product, time = now()) {
    const sale = product.sale;
    return sale && time >= sale.start && time < sale.end ? sale.price : product.price;
  }

  function countdown(remaining) {
    const sec = Math.ceil(remaining / 1000);
    const clock = [Math.floor(sec / 3600) % 24, Math.floor(sec / 60) % 60, sec % 60]
      .map(value => String(value).padStart(2, '0')).join(':');
    return Math.floor(sec / 86400) + ' д ' + clock;
  }

  customElements.define('mini-base-price', class extends HTMLElement {
    connectedCallback() {
      const product = window.EuroMiniProducts.find(item => item.id === this.dataset.product);
      if (!product) return;
      const sale = product.sale;
      let previous;
      this.updatePrice = () => {
        clearTimeout(this.timer);
        const time = now();
        const amount = basePrice(product, time);
        const discounted = sale && amount === sale.price;
        const extra = this.hasAttribute('data-plastic') ? window.EuroMiniPricing.plasticFee : 0;
        if (previous !== amount) {
          if (discounted) {
            this.innerHTML = '<span class="sale-prices"><span class="sr-only">Обычная цена </span><del></del> <b></b></span><small class="sale-countdown" role="timer" aria-live="off"></small>';
            this.querySelector('del').textContent = rubles.format(product.price + extra);
            this.querySelector('b').textContent = (this.classList.contains('offer-price') ? 'от ' : '') + rubles.format(amount + extra);
            this.querySelector('small').title = 'До ' + deadlineFormat.format(sale.end) + ' МСК';
          } else {
            this.textContent = amount == null ? 'По запросу' : (this.classList.contains('offer-price') ? 'от ' : '') + rubles.format(amount + extra);
          }
          previous = amount;
          this.dispatchEvent(new CustomEvent('basepricechange', {bubbles: true, detail: {product, amount}}));
        }
        if (discounted) {
          this.querySelector('.sale-countdown').textContent = 'До конца акции · ' + countdown(sale.end - time);
        }
        if (!sale || document.hidden || time >= sale.end) return;
        const delay = time < sale.start ? sale.start - time : (sale.end - time) % 1000 || 1000;
        this.timer = setTimeout(this.updatePrice, Math.min(2147483647, Math.ceil(delay)));
      };
      this.updatePrice();
      if (sale) {
        window.addEventListener('pageshow', this.updatePrice);
        window.addEventListener('eurocards-clock', this.updatePrice);
        document.addEventListener('visibilitychange', this.updatePrice);
      }
    }

    disconnectedCallback() {
      clearTimeout(this.timer);
      window.removeEventListener('pageshow', this.updatePrice);
      window.removeEventListener('eurocards-clock', this.updatePrice);
      document.removeEventListener('visibilitychange', this.updatePrice);
    }
  });

  window.EuroMiniPricing = {basePrice, setServerTime, plusFee: 6000, plasticFee: 12000};
})();
