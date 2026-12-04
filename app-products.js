// Public offer from the EuroCards register and owner-confirmed updates.
// The price is the starting price for Base assistance, in roubles.
window.EuroMiniProducts = [
  {
    id: 'onyx',
    name: 'Onyx Card',
    country: 'Швейцария · BIN Пуэрто-Рико',
    summary: 'Для покупок в поездках, оплаты подписок и получения переводов в долларах.',
    price: 30000,
    sale: {
      price: 24000,
      start: Date.parse('2026-12-04T10:05:00Z'),
      end: Date.parse('2026-12-14T10:05:00Z')
    },
    asset: 'assets/onyx-card-face.webp',
    formats: ['Виртуальная', 'Пластиковая'],
    highlights: ['Личные реквизиты для переводов ACH и Wire', 'Кешбэк за покупки по условиям тарифа', 'Apple Pay и Google Pay'],
    facts: [
      ['Юрисдикция и BIN', 'Юрисдикция сервиса — Швейцария. BIN карты, по которому магазины определяют страну выпуска, относится к Пуэрто-Рико.'],
      ['Приём переводов', 'Вы получаете долларовые реквизиты на своё имя. По ним можно принимать переводы через американские платёжные системы ACH и Wire.'],
      ['Пополнение', 'Доллары можно зачислить по личным реквизитам. Если вы пополняете из рублей, менеджер сверит маршрут и комиссию до перевода.'],
      ['Формат и доставка', 'Виртуальная карта поддерживает Apple Pay и Google Pay. За 12 000 ₽ можно добавить пластик. Географию доставки и срок менеджер проверит по вашему адресу.'],
      ['Кешбэк', 'Часть стоимости подходящих покупок возвращается. Действующую ставку, категории и лимит менеджер уточнит перед оформлением.']
    ],
    filters: ['travel', 'transfers', 'subscriptions']
  },
  {
    id: 'travel',
    name: 'Orange Card',
    country: 'Великобритания',
    summary: 'Для покупок в поездках, бронирования отелей и аренды авто.',
    price: 24000,
    asset: 'assets/catalog-orange-face.webp',
    formats: ['Виртуальная', 'Пластиковая'],
    highlights: ['Visa с кредитным BIN для бронирований', 'Реквизиты США для долларов и SEPA для евро', 'Подходит внутренний паспорт РФ'],
    facts: [
      ['Приём переводов', 'На ваше имя открываются реквизиты в США (routing number и account number). Доллары поступают через ACH или FedWire и зачисляются в USDC. Для переводов в евро доступны реквизиты SEPA.'],
      ['Пополнение', 'Можно перевести USDT или USDC, отправить доллары по американским реквизитам или евро через SEPA.'],
      ['Формат и доставка', 'К виртуальной Visa можно добавить пластик за 12 000 ₽. Его доставляют в поддерживаемую страну проживания, подтверждённую при регистрации. Приложение покажет срок и тариф доставки до заказа.'],
      ['Для оформления', 'Подойдёт внутренний паспорт РФ. Нужен адрес проживания в стране, где доступен сервис.'],
      ['Бронирования', 'Депозит блокируется из ваших собственных средств. Заранее уточните у отеля или проката, принимают ли они эту карту и нужен ли именной пластик.']
    ],
    filters: ['travel', 'transfers']
  },
  {
    id: 'gold',
    name: 'Gold Card',
    country: 'Болгария',
    summary: 'Европейский счёт для зарплаты, выплат и международных переводов.',
    price: 24000,
    asset: 'assets/catalog-gold-face.webp',
    formats: ['Виртуальная', 'Пластиковая'],
    highlights: ['Европейский IBAN на ваше имя', 'Мгновенные переводы в евро через SEPA Instant', 'Можно заказать пластик с доставкой в Россию'],
    facts: [
      ['Приём переводов', 'Работодатель или заказчик может отправить евро на ваш болгарский IBAN через SEPA. Доступны также SEPA Instant и международные переводы SWIFT в евро и долларах.'],
      ['Пополнение', 'Переведите средства по IBAN. Для пополнения из рублей менеджер сверит маршрут из вашего банка, курс и комиссию до перевода.'],
      ['Формат и доставка', 'К виртуальной карте можно добавить пластик за 12 000 ₽. Ориентир доставки в Россию — 10–20 дней после отправки. Менеджер подтвердит условия по вашему адресу.'],
      ['Для оформления', 'Загранпаспорт.']
    ],
    filters: ['travel', 'transfers']
  },
  {
    id: 'ocean',
    name: 'Ocean Card',
    country: 'США',
    summary: 'Для долларовых выплат от американских заказчиков и покупок в США.',
    price: 24000,
    asset: 'assets/catalog-ocean-face.webp',
    formats: ['Виртуальная'],
    highlights: ['Долларовые выплаты от заказчиков из США', 'Американский BIN для покупок и подписок', 'Apple Pay и Google Pay'],
    facts: [
      ['Приём переводов', 'Заказчику можно передать свои routing number и account number. По этим реквизитам поступают доллары через ACH и Wire внутри США.'],
      ['Пополнение', 'Входящий перевод в долларах по реквизитам или пополнение стейблкоинами USDC и USDT.'],
      ['Формат и доставка', 'Только виртуальная долларовая карта. Её можно добавить в Apple Pay или Google Pay. Пластик с доставкой для Ocean не выпускается.'],
      ['Для оформления', 'Загранпаспорт. Перед заказом сверим доступность реквизитов для вашей страны проживания.']
    ],
    filters: ['transfers', 'subscriptions']
  },
  {
    id: 'uk',
    name: 'Green Card',
    country: 'Великобритания',
    summary: 'Виртуальная Visa для подписок, зарубежных магазинов и оплаты телефоном.',
    price: 12000,
    asset: 'assets/green-card-face.webp',
    formats: ['Виртуальная'],
    highlights: ['Британский BIN для онлайн-покупок и подписок', 'Оплата телефоном через Apple Pay и Google Pay', 'Кешбэк на бесплатном тарифе'],
    facts: [
      ['Покупки', 'Виртуальная Visa с балансом в долларах. При оплате в USD сервис не берёт комиссию за покупку.'],
      ['Пополнение', 'USDT и USDC. Пополнение из рублей доступно через сервисы пакета EUROCARDS Plus.'],
      ['Приём переводов', 'Личные банковские реквизиты для получения зарплаты или переводов в предложение Green не входят.'],
      ['Формат и доставка', 'Карта выпускается только в виртуальном формате. Для покупок телефоном добавьте её в Apple Pay или Google Pay. Доставки пластика нет.'],
      ['Кешбэк', 'На бесплатном тарифе — 3% за подходящие покупки, до 50 USD в месяц.'],
      ['Для оформления', 'Загранпаспорт.']
    ],
    filters: ['subscriptions']
  },
  {
    id: 'ruby',
    name: 'Ruby Card',
    country: 'Гонконг',
    summary: 'Для подписок и покупок в зарубежных магазинах.',
    price: 12000,
    asset: 'assets/catalog-ruby-face.webp',
    formats: ['Виртуальная'],
    highlights: ['Виртуальная долларовая карта', 'Пополнение в USDT или USDC', 'Google Pay на Android'],
    facts: [
      ['Формат', 'Для онлайн-покупок используйте реквизиты виртуальной карты. На Android её можно добавить в Google Pay.'],
      ['Пополнение', 'USDT или USDC. Перед переводом проверьте сеть пополнения в приложении.'],
      ['Приём переводов', 'Личные банковские реквизиты в предложение Ruby не входят.'],
      ['Покупки', 'Комиссия за оплату в долларах США — 0%, в другой валюте — 1%.']
    ],
    filters: ['subscriptions']
  }
];

window.EuroMiniPackages = {
  Base: {
    title: 'Для самостоятельного оформления',
    description: 'После оплаты вы узнаете название сервиса и получите инструкцию по регистрации, проверке личности и первому пополнению через P2P. Объясним, какие ограничения есть у карты.'
  },
  Plus: {
    title: 'Если нужна помощь с номером и пополнением',
    description: 'Всё из Base, а также европейская eSIM для регистрации и SMS-кодов, помощь с пополнением из рублей и личная поддержка по выбранной карте. Менеджер сверит способ пополнения для вашей карты.'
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
