(() => {
  'use strict';

  // Public product names only. Website and Telegram use different IDs for two cards.
  const cards = [
    {
      id: 'onyx', name: 'Onyx Card', country: 'Швейцария', flag: 'ch',
      face: 'assets/onyx-card-face.webp', price: 30000,
      sale: {price: 24000, start: Date.parse('2026-12-04T10:05:00Z'), end: Date.parse('2026-12-14T10:05:00Z')},
      primaryFilter: 'travel', filters: ['travel', 'subscriptions', 'us'],
      criteria: ['physical', 'ach', 'wire', 'stablecoins'],
      summary: 'Для поездок, подписок и переводов в долларах.',
      description: 'Удобно разделить расходы на поездки и подписки. Одну карту можно оставить для регулярных списаний, а вторую взять в дорогу.',
      highlights: ['До 3 карт на бесплатном тарифе', 'Кешбэк 1% или 2% в зависимости от тарифа', 'Личные долларовые реквизиты в США'],
      task: 'Поездки, подписки и переводы в USD',
      jurisdiction: 'Швейцария', bin: 'Пуэрто-Рико', format: 'Visa, виртуальная и пластиковая',
      transfers: 'Реквизиты США на ваше имя для ACH и FedWire. Доллары поступают на баланс в USDC.',
      alternatives: 'ACH, FedWire, USDT или USDC',
      funding: 'Также можно отправить доллары из банка США по ACH или FedWire либо пополнить баланс в USDT или USDC. Для SWIFT эти реквизиты не подходят.',
      feeTitle: 'Тарифы карты', feeShort: 'Basic бесплатно, Plus 29,99 USD в месяц',
      feeScope: 'Тарифы карты оплачиваются отдельно от сопровождения EuroCards.',
      fees: [['Basic · Visa Platinum', '0 USD в месяц'], ['Plus · Visa Signature', '29,99 USD в месяц'], ['Пополнение по ACH', 'Basic 1 USD · Plus 0 USD']],
      feeNote: 'Лимит выпуска на Basic составляет 3 карты, на Plus можно выпустить до 5. В лимит входят и виртуальные карты, и пластик.',
      extra: [['Как работает кешбэк', 'За подходящие покупки от 30 USD тариф Basic возвращает 1% (до 100 USD в месяц), а Plus возвращает 2% (до 300 USD). За покупки в торговых точках ЕС кешбэк не начисляется.']],
      check: 'Нужны документ и адрес проживания в поддерживаемой стране. Пластик можно добавить за 12 000 ₽. Срок и стоимость доставки зависят от адреса.'
    },
    {
      id: 'orange', name: 'Orange Card', country: 'Великобритания', flag: 'gb', miniId: 'travel', price: 24000,
      primaryFilter: 'travel', filters: ['travel', 'us', 'europe', 'subscriptions'],
      criteria: ['physical', 'ach', 'wire', 'sepa', 'stablecoins'],
      summary: 'Для повседневных покупок и поездок. Можно выбрать вариант с реквизитами США.',
      description: 'Для магазинов и онлайн-покупок подойдёт обычная версия. Если нужны личные реквизиты для получения долларов из США, скажите об этом менеджеру до оплаты.',
      highlights: ['Снятие наличных в банкоматах с пластиковой картой', 'Переводы в евро через SEPA', 'Вариант с реквизитами США для ACH и FedWire'],
      task: 'Поездки и покупки, по выбору переводы из США',
      bin: 'Великобритания', format: 'Виртуальная и пластиковая',
      transfers: 'EUR через SEPA. В версии с реквизитами США доступны routing number и account number для ACH и FedWire.',
      alternatives: 'USDT, USDC, SEPA или перевод в USD по условиям версии',
      funding: 'Также доступны USDT и USDC. Если хотите пополнять карту в евро по SEPA или в долларах по американским реквизитам, сообщите об этом при выборе версии.',
      feeTitle: 'Опции EuroCards', feeShort: 'Комиссии за обмен и снятие зависят от версии карты',
      feeScope: 'Доплаты к пакету Base. Можно выбрать одну или обе опции.',
      fees: [['Сопровождение Plus', '+6 000 ₽'], ['Пластик к виртуальной карте', '+12 000 ₽']],
      feeNote: 'Тариф за снятие наличных и конвертацию проверим для выбранной версии. Банкомат может взять свою комиссию.',
      extra: [['В поездке', 'Для оплаты на месте можно взять пластик. Если планируете арендовать автомобиль или оставить депозит в отеле, заранее уточните, какой тип карты там принимают.']],
      check: 'До оплаты проверим доступность нужных реквизитов, требования к документам и доставку пластика в вашу страну.'
    },
    {
      id: 'gold', name: 'Gold Card', country: 'Болгария', flag: 'bg', price: 24000,
      primaryFilter: 'europe', filters: ['travel', 'europe'],
      criteria: ['physical', 'iban', 'sepa', 'swift', 'sepaInstant'], wallets: ['applepay'],
      summary: 'Для зарплаты в евро и переводов между европейскими счетами.',
      description: 'Если работодатель или заказчик просит европейский IBAN, вы сможете дать ему реквизиты на своё имя. С этого же счёта удобно оплачивать счета в евро.',
      highlights: ['Личный болгарский IBAN', 'Быстрые переводы через SEPA Instant', 'Доставка пластика в Россию'],
      task: 'Зарплата в евро и международные переводы',
      jurisdiction: 'Болгария', bin: 'Болгария', format: 'Виртуальная и пластиковая',
      transfers: 'SEPA и SEPA Instant в евро, SWIFT в евро и долларах США.',
      alternatives: 'перевод на IBAN',
      funding: 'Для ВТБ и Т-Банка проверим доступный способ перевода. Евро можно получить сразу на свой IBAN.',
      feeShort: 'Входящие переводы 2%, отправка SEPA 0,60 € на Standard вне ЕЭЗ',
      feeScope: 'Тариф Standard для граждан стран вне Европейской экономической зоны.',
      fees: [['Исходящий SEPA или SEPA Instant', '0,60 €'], ['Входящий перевод', '2%'], ['Исходящий SWIFT', '0,5%, от 20 USD']],
      feeNote: 'Для граждан или постоянных жителей стран вне ЕС, ЕЭЗ и Швейцарии проверка при открытии счёта стоит 50 €.',
      extra: [['Получение зарплаты', 'Перед первой выплатой уточните лимит зачисления и требования к документам. Например, при ставке 2% комиссия с перевода в 1 000 € составит 20 €.']],
      check: 'Нужен загранпаспорт. Пластик можно добавить за 12 000 ₽. Доставка в Россию обычно занимает от 10 до 20 дней после отправки.'
    },
    {
      id: 'ocean', name: 'Ocean Card', country: 'США', flag: 'us', price: 24000,
      primaryFilter: 'us', filters: ['us', 'subscriptions'],
      criteria: ['virtualOnly', 'ach', 'wire', 'stablecoins'],
      summary: 'Для выплат от заказчиков из США и покупок в американских магазинах.',
      description: 'Подойдёт, если заказчик платит внутри США и просит местные банковские реквизиты. Полученные доллары можно тратить онлайн без обмена валюты.',
      highlights: ['Реквизиты США на ваше имя', 'Без ежемесячной платы за карту', 'Лимиты на одну покупку и на день'],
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
      face: 'assets/green-card-face.webp',
      primaryFilter: 'subscriptions', filters: ['subscriptions', 'travel'],
      criteria: ['virtualOnly', 'stablecoins'],
      summary: 'Виртуальная Visa с кешбэком для зарубежных подписок и покупок.',
      description: 'Если каждый месяц платите за несколько сервисов, их удобно собрать на одной карте. За подходящие покупки можно получать кешбэк уже на бесплатном тарифе.',
      highlights: ['Британский BIN для онлайн-покупок', 'Кешбэк до 3% на бесплатном тарифе', 'Покупки в USD с долларового баланса без комиссии'],
      task: 'Подписки и интернет-покупки', bin: 'Великобритания', format: 'Виртуальная Visa',
      transfers: 'Личные банковские реквизиты в предложение не входят.',
      alternatives: 'USDT или USDC',
      funding: 'Можно также пополнить баланс напрямую в USDT или USDC. Перед оплатой подписки сверьте валюту списания с валютой баланса.',
      feeTitle: 'Бесплатный тариф Core', feeShort: 'Покупки в USD с долларового баланса без комиссии',
      feeScope: 'Кешбэк зависит от суммы подходящих покупок за месяц.',
      fees: [['Обслуживание', '0 USD в месяц'], ['Первые 500 USD покупок', '3%'], ['Сверх этой суммы', '1%']],
      feeNote: 'С каждой покупки учитывается до 500 USD. Кешбэк становится доступен через 14 дней. Сумма выплаты зависит от выбранной валюты.',
      extra: [['Бонусы за подписки', 'На платных тарифах есть повышенный кешбэк за отдельные ИИ-сервисы, музыку и стриминг. Важны категория продавца и оплата напрямую у сервиса.']],
      check: 'Нужен загранпаспорт. Сообщите, где оформлена подписка и какая страна указана в аккаунте. Проверим требования продавца до оплаты.'
    },
    {
      id: 'ruby', name: 'Ruby Card', country: 'Гонконг', flag: 'hk', price: 12000,
      primaryFilter: 'subscriptions', filters: ['subscriptions', 'us'],
      criteria: ['virtualOnly', 'stablecoins', 'ach', 'wire', 'swift'], wallets: ['googlepay'],
      summary: 'Для подписок, покупок в долларах и оплаты телефоном на Android.',
      description: 'Удобно завести отдельную карту для онлайн-покупок и задать лимит расходов. Если живёте в поддерживаемой стране, можно ещё и получать доллары от клиентов.',
      highlights: ['Покупки в USD без комиссии', 'Лимит расходов в приложении', 'Счёт в USD для жителей поддерживаемых стран'],
      task: 'Подписки и получение USD в поддерживаемых странах',
      jurisdiction: 'Гонконг', bin: 'Уточним для нового выпуска', format: 'Виртуальная Visa',
      transfers: 'Личные реквизиты в USD для ACH, FedWire и SWIFT. Счёт недоступен жителям РФ и не принимает переводы от отправителей с адресом в РФ.',
      alternatives: 'USDT или USDC, отдельно от счёта в USD',
      funding: 'Баланс карты можно пополнить в USDT или USDC. Для пополнения из рублей долларовые реквизиты не используются.',
      feeShort: 'Покупки в USD без комиссии, в других валютах 1%',
      feeScope: 'Ежемесячной платы за карту нет.',
      fees: [['Покупки в USD', '0%'], ['В другой валюте', '1%'], ['Активация первой карты', '5 USD']],
      feeNote: 'После активации вы сразу получаете 5 USD бонусом на покупки.',
      extra: [['Как получать доллары', 'Для USDT и USDC выдаются отдельные номера счёта. Поступления зачисляются в выбранной валюте один к одному. За приём сервис комиссию не берёт, при SWIFT возможны удержания банков-посредников.']],
      check: 'Если магазин требует карту конкретной страны, проверим BIN до оплаты. При замене старой карты обновите её номер, срок действия и код в сохранённых подписках.'
    }
  ];

  const names = {applepay: 'Apple Pay', googlepay: 'Google Pay'};
  window.euroWalletLogos = ids => ids.map(id =>
    `<img src="assets/brands/${id}.svg" alt="${names[id]}" width="46" height="22">`
  ).join('');

  window.EuroCardCatalog = cards.map(card => ({
    wallets: ['applepay', 'googlepay'],
    ...card,
    face: card.face || 'assets/catalog-' + card.id + '-face.webp',
    criteria: [...card.criteria, 'rubTopup'],
    fundingShort: 'Из банков РФ через партнёров · ' + card.alternatives,
    funding: 'Пополнение из банков РФ доступно в рублях через партнёрские сервисы. В пакете EuroCards Plus подберём способ для вашего банка и заранее проверим курс и комиссию. ' + card.funding,
    price: `<mini-base-price class="offer-price" data-product="${card.miniId || card.id}"></mini-base-price>`,
    basePrice: card.price
  }));

  window.EuroMiniProducts = window.EuroCardCatalog.map(card => ({
    ...card,
    id: card.miniId || card.id,
    price: card.basePrice,
    asset: card.face,
    formats: card.criteria.includes('physical') ? ['Виртуальная', 'Пластиковая'] : ['Виртуальная'],
    filters: [...new Set(card.filters.map(filter => ['us', 'europe'].includes(filter) ? 'transfers' : filter))],
    facts: [['Пополнение', card.funding], ...card.extra, ['Перед оформлением', card.check]]
  }));
})();

window.EuroMiniPackages = {
  Base: {
    title: 'Для самостоятельного оформления',
    description: 'После оплаты вы узнаете название сервиса и получите инструкцию по регистрации, проверке личности и первому пополнению через P2P. Объясним, какие ограничения есть у карты.'
  },
  Plus: {
    title: 'Если нужна помощь с номером и пополнением',
    description: 'Всё из Base, а также европейская eSIM для регистрации и SMS-кодов, личная поддержка и помощь с пополнением из банков РФ через партнёрские сервисы. До перевода сверим курс и комиссию.'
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
        if (previous !== amount) {
          if (discounted) {
            this.innerHTML = '<span class="sale-prices"><span class="sr-only">Обычная цена </span><del></del> <b></b></span><small class="sale-countdown" role="timer" aria-live="off"></small>';
            this.querySelector('del').textContent = rubles.format(product.price);
            this.querySelector('b').textContent = (this.classList.contains('offer-price') ? 'от ' : '') + rubles.format(amount);
            this.querySelector('small').title = 'До ' + deadlineFormat.format(sale.end) + ' МСК';
          } else {
            this.textContent = amount == null ? 'По запросу' : 'от ' + rubles.format(amount);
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
