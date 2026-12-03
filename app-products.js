// Public offer from the EuroCards register and owner-confirmed updates.
// The price is the starting price for Base assistance, in roubles.
window.EuroMiniProducts = [
  {
    id: 'travel',
    name: 'Карта для поездок',
    country: 'Реквизиты США',
    summary: 'Для покупок в поездках, бронирования отелей и аренды авто.',
    price: null,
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
    price: 20000,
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
  },
  {
    id: 'onyx',
    name: 'Onyx Card',
    summary: 'Узнайте доступный формат, сроки и стоимость оформления у менеджера.',
    price: null,
    asset: 'assets/onyx-card-face.webp',
    formats: [],
    highlights: [],
    facts: [],
    filters: []
  }
];
