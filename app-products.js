// Public offer from the EuroCards register and owner-confirmed updates.
// The price is the starting price for Base assistance, in roubles.
window.EuroMiniProducts = [
  {
    id: 'onyx',
    name: 'Onyx Card',
    summary: 'Формат карты и сроки оформления уточнит менеджер.',
    price: 30000,
    sale: {
      price: 24000,
      start: Date.parse('2026-12-04T10:05:00Z'),
      end: Date.parse('2026-12-14T10:05:00Z')
    },
    asset: 'assets/onyx-card-face.webp',
    formats: [],
    highlights: [],
    facts: [],
    filters: []
  },
  {
    id: 'travel',
    name: 'Orange Card',
    country: 'Реквизиты США',
    summary: 'Для покупок в поездках, бронирования отелей и аренды авто.',
    price: 24000,
    asset: 'assets/catalog-orange-face.webp',
    formats: ['Виртуальная', 'Пластиковая'],
    highlights: ['Пластиковая и виртуальная Visa', 'Личные реквизиты для ACH и FedWire'],
    facts: [
      ['Формат', 'Виртуальная Visa и пластик. Доставка доступна в страну проживания, подтверждённую при регистрации.'],
      ['Пополнение', 'USDT, USDC или перевод в долларах по американским реквизитам. Входящие доллары зачисляются в USDC.'],
      ['Для оформления', 'Подойдёт внутренний паспорт РФ. Нужен адрес проживания в стране, где доступен сервис.'],
      ['Бронирования', 'Перед поездкой уточните у отеля или прокатной компании, подходит ли карта для внесения депозита.']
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
    highlights: ['Личный болгарский IBAN', 'SEPA Instant и SWIFT'],
    facts: [
      ['Переводы', 'Получайте евро на личный IBAN. Доступны SEPA, SEPA Instant и SWIFT в евро и долларах.'],
      ['Формат', 'К виртуальной карте можно заказать пластиковую. Доставка в Россию обычно занимает 10–20 дней после отправки.'],
      ['Пополнение', 'Перевод по IBAN. Для пополнения из рублей уточним доступный маршрут, курс и комиссию до перевода.'],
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
    highlights: ['Виртуальная карта с BIN США', 'Входящие переводы ACH и Wire'],
    facts: [
      ['Реквизиты', 'Личные routing number и account number для получения долларов по ACH и Wire внутри США.'],
      ['Формат', 'Виртуальная карта в долларах. Поддерживает Apple Pay и Google Pay.'],
      ['Пополнение', 'Входящий перевод в долларах или стейблкоины USDC и USDT.'],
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
    highlights: ['Британский BIN', 'Apple Pay и Google Pay'],
    facts: [
      ['Формат', 'Виртуальная Visa с балансом в долларах. Покупки в USD без комиссии сервиса.'],
      ['Пополнение', 'USDT и USDC. Пополнение из рублей доступно через сервисы пакета EUROCARDS Plus.'],
      ['Кешбэк', 'На бесплатном тарифе — 3% за подходящие покупки, до 50 USD в месяц.'],
      ['Для оформления', 'Загранпаспорт.']
    ],
    filters: ['subscriptions']
  }
];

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

  window.EuroMiniPricing = {basePrice, setServerTime};
})();
