"""Materialize six indexable pages from the public catalog. Run from the site root."""
import hashlib
from html import escape
import json
from pathlib import Path
import subprocess
import sys

SITE = 'https://evrocards.ru'
DATE = '2026-12-29'
COPY = {
    'green': (
        'Green Card — виртуальная Visa для подписок и покупок',
        'Виртуальная карта для подписок с автопродлением и покупок в интернете. На тарифе Core можно получать кэшбэк до 3%.',
        'Подписки на одной карте',
        'Если сервисы списывают 20, 12 и 8 USD в месяц, на три продления понадобится 40 USD. С долларового баланса Green комиссия за эти покупки составит 0 USD. Удобно держать этот бюджет отдельно от повседневных трат.',
        'Как считается кэшбэк на Core?',
        'Возьмём две подходящие покупки на 200 и 100 USD в одном месяце. За первые 250 USD начислят 7,50 USD, за оставшиеся 50 USD — ещё 0,50 USD. Итого 8 USD при выплате в долларах.',
        'Можно ли получать на Green зарплату?',
        'В этот вариант Green личные банковские реквизиты не входят. Для выплат из США по ACH или Wire посмотрите Ocean. Для зарплаты в евро подойдёт счёт с личным IBAN.',
        'virtual-cards', 'Сравнить Green и Ruby для подписок', 'ruby', 'ocean'),
    'ruby': (
        'Ruby Card — виртуальная Visa с Google Pay и покупками в USD',
        'Виртуальная Visa для подписок и покупок через Google Pay. В поддерживаемых странах можно отдельно подключить счёт в долларах на своё имя.',
        'Покупки в двух валютах',
        'За покупку на 80 USD комиссия Ruby составит 0 USD. Если тот же магазин выставит счёт на 80 евро, комиссия 1% составит эквивалент 0,80 евро. На итог в долларах также повлияет курс обмена.',
        'Почему для первой покупки нужны дополнительные 5 USD?',
        'Столько стоит активация первой карты. После неё сервис начисляет бонус в размере 5 USD на покупки. Перед оплатой уточните, где можно использовать этот бонус.',
        'Чем отдельный счёт отличается от карты?',
        'Для покупок хватит виртуальной Visa. Чтобы получить перевод от заказчика по реквизитам США, нужен отдельный счёт. Доступность зависит от страны проживания.',
        'online-shopping', 'Как оплатить покупку и найти возврат', 'green', 'ocean'),
    'orange': (
        'Orange Card — карта для поездок с личным IBAN и SEPA',
        'Карта для поездок и повседневных расходов в евро. Для выплат от заказчиков из США есть версия с американскими реквизитами.',
        'Если в поездке понадобится банкомат',
        'Для онлайн-бронирования можно использовать виртуальную карту. Для снятия наличных закажите пластик. Разовая стоимость Base вместе с пластиком составит 36 000 ₽. Комиссии за снятие зависят от версии карты и выбранного банкомата.',
        'Как получать выплаты из США?',
        'Для ACH и Fedwire выбирайте версию с американскими реквизитами. У неё есть routing number и account number. Если заказчик платит в евро по SEPA, ему понадобится ваш IBAN.',
        'Можно ли оставить депозит за автомобиль?',
        'Уточните правила конкретного пункта проката. Некоторые компании при выдаче требуют именную физическую кредитную карту, даже когда предоплата уже прошла онлайн.',
        'travel', 'Когда в поездке нужен пластик', 'gold', 'onyx'),
    'gold': (
        'Gold Card — личный IBAN в Болгарии, SEPA Instant и SWIFT',
        'Счёт для зарплаты в евро и международных переводов. Можно пользоваться виртуальной картой или заказать пластик с доставкой.',
        'Сколько поступит на счёт',
        'Предположим, работодатель отправляет 1 000 € на счёт Gold. На тарифе Standard для граждан стран вне ЕЭЗ комиссия за входящий перевод составляет 2%. Если её удержат из этой суммы, на счёт поступит 980 €.',
        'Что передать работодателю?',
        'Скопируйте из приложения имя владельца счёта и личный IBAN. До первой выплаты уточните у бухгалтерии, в какой валюте и через какую систему она отправит деньги.',
        'Сколько времени занимает доставка?',
        'Обычный срок доставки пластика в Россию после отправки составляет 10–20 дней. Отдельно заложите время на проверку документов и выпуск.',
        'transfers', 'Какие реквизиты сообщить заказчику', 'orange', 'ocean'),
    'ocean': (
        'Ocean Card — виртуальная Visa для выплат из США по ACH и Wire',
        'Виртуальная Visa для тех, кому заказчики переводят доллары внутри США. В приложении можно настроить лимиты на день и на одну покупку.',
        'Если заказчик платит из США',
        'Спросите бухгалтерию, какой перевод она делает. Для ACH или внутреннего Wire в США понадобятся routing number и account number. Возьмите реквизиты для выбранного типа платежа из приложения Ocean.',
        'Сколько стоит покупка в другой валюте?',
        'Если после пересчёта покупка в другой валюте равна 200 USD, комиссия в 1,5% составит 3 USD. Если продавец сразу выставляет счёт на 200 USD, комиссии за покупку нет.',
        'Подойдёт ли Ocean для командировки?',
        'Для бесконтактных платежей можно добавить карту в кошелёк телефона. Ocean выпускается только в виртуальном формате. Для мест, где нужен пластик, посмотрите Orange или Onyx.',
        'transfers', 'Чем отличаются ACH, Wire и SWIFT', 'ruby', 'orange'),
    'onyx': (
        'Onyx Card — Visa для поездок и получения выплат из США',
        'Visa для поездок и подписок с кредитным BIN и расходами в пределах своего баланса. Для оформления нужен адрес в поддерживаемой стране.',
        'Что означает кредитный BIN',
        'По начальным цифрам номера система определяет карту как кредитную. Вы расходуете собственные средства, кредитной линии нет. Если планируете арендовать автомобиль, заранее уточните у прокатчика, подходит ли ему такая карта для депозита.',
        'В чём разница между двумя вариантами Plus?',
        'Plus у Onyx — ежемесячный тариф карты с Visa Signature. Plus у EuroCards — разовый пакет сопровождения с eSIM и поддержкой. Можно выбрать сопровождение Plus и пользоваться тарифом Basic у Onyx.',
        'Можно ли принять SWIFT?',
        'Американские реквизиты Onyx принимают ACH и Fedwire. Для SWIFT рассмотрите Gold или отдельный долларовый счёт Ruby и уточните направление перевода.',
        'hotel', 'Как рассчитать депозит в отеле', 'orange', 'gold'),
}

CATALOG = """
const fs=require('node:fs'),vm=require('node:vm');
const env={window:{}, customElements:{define(){}}, HTMLElement:class{}};
vm.runInNewContext(fs.readFileSync('app-products.js','utf8'),env);
const {EuroCardCatalog:cards, EuroMiniPricing:pricing}=env.window;
process.stdout.write(JSON.stringify({cards, pricing}));
"""
def asset(name):
    version = hashlib.sha256(Path(name).read_bytes()).hexdigest()[:10]
    return f'/{name}?v={version}'

def rub(value):
    return f'{value:,}'.replace(',', '\xa0') + '\xa0₽'

def facts(rows, style=''):
    items=''.join(f'<div><dt>{escape(label)}</dt><dd>{escape(value)}</dd></div>' for label,value in rows)
    return f'<dl class="{style}">{items}</dl>'

def render(c, cards, pricing):
    slug=c['id']
    title, summary, use, story, q1, a1, q2, a2, guide, link, first, second = COPY[slug]
    name = c['name']
    url = f'{SITE}/cards/{slug}'
    picture = SITE+'/'+c['face']
    cost = c['basePrice']
    checkout = '/checkout.html?card='+c.get('miniId',slug)
    details = [
        ('Формат',c['format']), ('Страна BIN',c['bin']),
        ('Оплата телефоном', ' и '.join('Apple Pay' if w=='applepay' else 'Google Pay' for w in c['wallets'])),
    ]
    wallet=''.join('<img src="/assets/brands/'+w+'-compact.png" alt="'+('Apple Pay' if w=='applepay' else 'Google Pay')+'" width="50" height="28">' for w in c['wallets'])
    bullets=''.join(f'<li>{escape(text)}</li>' for text in c['highlights'])
    if slug=='ruby':
        bullets='<li>Покупки в USD без комиссии</li><li>Без ежемесячной платы за карту</li><li>С отдельным счётом доступны ACH, Wire и SWIFT</li>'
    if slug=='onyx':
        bullets=bullets.replace('на Plus','на тарифе Onyx Plus')
    fee_block = f'''<h3>{escape(c.get("feeTitle","Тарифы карты"))}</h3>
        <p>{escape(c["feeScope"])}</p>
        {facts(c["fees"], "fee-grid")}
        {('<p>'+escape(c["feeNote"])+'</p>') if c.get("feeNote") else ''}'''
    if slug == 'orange':
        fee_block='<h3>Снятие наличных и обмен валюты</h3><p>'+escape(c['feeNote'])+'</p>'
    other = ''.join(f'<a href="/cards/{k}"><img src="/{cards[k]["face"]}" alt="" width="1104" height="696" loading="lazy">{cards[k]["name"]} →</a>' for k in (first,second))
    plastic = ''
    if 'physical' in c['criteria']:
        plastic=f'<h3>Пластик к любому пакету</h3><p>Доплата за пластиковую карту — {rub(pricing["plasticFee"])}. С пакетом Base получится <strong>{rub(cost+pricing["plasticFee"])}</strong>, с Plus — <strong>{rub(cost+pricing["plusFee"]+pricing["plasticFee"])}</strong>. Доставку согласуем отдельно.</p>'
    arrow='<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M4.5 12h14m-6-6 6 6-6 6"/></svg>'
    action=f'<a class="card-action" href="{checkout}">Оформить {slug.capitalize()} {arrow}</a>'
    org={'@type':'Organization','@id':SITE+'/#organization','name':'EuroCards','url':SITE+'/'}
    page={'@type':'WebPage','@id':url+'#webpage','url':url,'name':title,'description':summary,
          'inLanguage':'ru','image':picture,'dateModified':DATE,'publisher':org,
          'breadcrumb':{'@id':url+'#breadcrumbs'},'mainEntity':{'@id':url+'#assistance'}}
    service={'@type':'Service','@id':url+'#assistance','name':'Сопровождение при оформлении '+name,
             'provider':{'@id':org['@id']},'url':url,'offers':[
                 {'@type':'Offer','name':'Сопровождение EuroCards '+label,'priceCurrency':'RUB',
                  'price':p,'url':url+'#packages'} for label,p in [('Base',cost),('Plus',cost+pricing['plusFee'])]]}
    crumbs={'@type':'BreadcrumbList','@id':url+'#breadcrumbs',
            'itemListElement':[{'@type':'ListItem','position':i,'name':label,'item':href} for i,(label,href) in enumerate([('EuroCards',SITE+'/'),('Каталог карт',SITE+'/#cards'),(name,url)],1)]}
    ld=json.dumps({'@context':'https://schema.org','@graph':[page,crumbs,service]},ensure_ascii=False,indent=2)
    return f'''<!doctype html>
<html lang="ru">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>{escape(title)} | EuroCards</title>
  <meta name="description" content="{escape(summary)}">
  <meta name="robots" content="max-image-preview:large">
  <link rel="canonical" href="{url}">
  <meta property="og:url" content="{url}">
  <meta property="og:type" content="website">
  <meta property="og:locale" content="ru_RU">
  <meta property="og:site_name" content="EuroCards">
  <meta property="og:title" content="{escape(title)} | EuroCards">
  <meta property="og:description" content="{escape(summary)}">
  <meta property="og:image" content="{picture}">
  <meta property="og:image:alt" content="Карта {name}">
  <meta property="og:image:width" content="1104">
  <meta property="og:image:height" content="696">
  <meta name="twitter:card" content="summary_large_image">
  <link rel="icon" type="image/svg+xml" href="{asset('assets/favicon.svg')}">
  <link rel="preload" href="/assets/inter-variable.woff2" as="font" type="font/woff2" crossorigin>
  <link rel="stylesheet" href="{asset('styles.css')}">
  <link rel="stylesheet" href="{asset('editorial.css')}">
  <link rel="stylesheet" href="{asset('card-page.css')}">
  <script defer src="{asset('promo-links.js')}"></script>
  <script defer src="{asset('site-stats.js')}"></script>
  <script type="application/ld+json">
{ld}
  </script>
</head>
<body class="card-page">
  <a class="skip-link" href="#main">К содержанию</a>
  <header class="reading-bar shell">
    <a class="wordmark" href="/" aria-label="EuroCards, на главную"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M0 2h8v3H3v2h5v2H3v2h5v3H0z M11 2h5v3h-5z M8 5h3v2H8z M8 9h3v2H8z M11 11h5v3h-5z"/></svg>EuroCards</a>
    <a href="/#cards">Каталог карт <span aria-hidden="true">↗</span></a>
  </header>
  <main id="main" class="shell">
    <nav class="breadcrumbs" aria-label="Навигация по каталогу"><a href="/">Главная</a><span aria-hidden="true">/</span><a href="/#cards">Карты</a><span aria-hidden="true">/</span><span aria-current="page">{name}</span></nav>
    <section class="card-intro" aria-labelledby="card-name">
      <figure class="card-scene">
        <img class="landscape" src="/assets/scene-{slug}.webp" alt="" fetchpriority="high">
        <img class="card-face" src="/{c['face']}" width="1104" height="696" alt="Карта {name}" fetchpriority="high">
      </figure>
      <div>
        <div class="card-identity">
          <span><img class="country-icon" src="/assets/flags/{c['flag']}.svg" alt="" width="24" height="17">{escape(c["region"])}</span>
          <span class="pay-logos">{wallet}</span>
        </div>
        <h1 id="card-name">{name}</h1>
        <p class="card-purpose">{escape(summary)}</p>
        <ul class="card-highlights">{bullets}</ul>
        <div class="card-price"><strong>от {rub(cost)}</strong><a href="#packages">Что входит в сопровождение</a></div>
        <div class="card-buttons">{action}<a href="https://t.me/vladethlemon">Спросить в Telegram</a></div>
      </div>
    </section>
    <div class="card-sections">
      <section class="card-row">
        <h2>Возможности карты</h2>
        <div class="card-copy">
          {facts(details)}
          <h3>Переводы</h3>
          <p>{escape(c['transfers']) if slug!='ruby' else 'При подключении отдельного счёта в USD можно получить личные реквизиты США для входящих переводов по ACH, Wire и SWIFT.'}</p>
          <h3>Как пополнять</h3>
          <p>{escape(c['funding'])}</p>
          <p><a href="/journal/topup.html#compare">Сравнить стоимость пополнения</a></p>
          <aside class="card-note"><h3>{escape(use)}</h3><p>{escape(story)}</p></aside>
        </div>
      </section>
      <section class="card-row" id="fees">
        <h2>Условия {slug.capitalize()}</h2>
        <div class="card-copy">
          {fee_block}
          <h3>{escape(c['extra'][0][0])}</h3>
          <p>{escape(c['extra'][0][1])}</p>
        </div>
      </section>
      <section class="card-row" id="packages">
        <h2>Сколько стоит сопровождение</h2>
        <div class="card-copy">
          <h3>Base · {rub(cost)}</h3>
          <p>Пошаговая инструкция по регистрации, проверке личности и пополнению. Вы самостоятельно оформляете карту у финансовой организации.</p>
          <h3>Plus · {rub(cost+pricing['plusFee'])}</h3>
          <p>Всё из Base, европейская eSIM для получения кодов, личная поддержка и помощь с пополнением из банков РФ через партнёров.</p>
          {plastic}
          <p>Услугу EuroCards вы оплачиваете один раз. Комиссии и обслуживание самой карты оплачиваются отдельно.</p>
          <aside class="card-note"><h3>Перед оформлением</h3><p>{escape(c['check'])}</p><p><a href="/info.html#terms">Условия услуги и возврата</a></p></aside>
          {action}
        </div>
      </section>
      <section class="card-row">
        <h2>Частые вопросы</h2>
        <div class="card-copy">
          <details><summary>{escape(q1)}</summary><p>{escape(a1)}</p></details>
          <details><summary>{escape(q2)}</summary><p>{escape(a2)}</p></details>
          <h3>Читайте в блоге</h3>
          <p><a href="/journal/{guide}.html">{escape(link)}</a></p>
          <p><a href="/journal/open-card.html">Как проходит оформление зарубежной карты</a></p>
          <h3>Другие карты</h3>
          <div class="card-related">{other}</div>
        </div>
      </section>
    </div>
  </main>
  <footer class="reading-footer shell"><span>EuroCards · Условия на <time datetime="{DATE}">29 декабря 2026 года</time></span><a href="/#journal">Все статьи</a><a href="/info.html#contacts">Контакты</a><a href="/info.html#privacy">Конфиденциальность</a></footer>
</body>
</html>
'''

if __name__ == '__main__':
    data = json.loads(subprocess.check_output(['node','-e',CATALOG]).decode('utf-8'))
    by_id = {c['id']:c for c in data['cards']}
    if by_id.keys() != COPY.keys():
        sys.exit('Check the list of card pages and the catalog.')
    for slug,card in by_id.items():
        path=Path(slug+'.html')
        page=render(card,by_id,data['pricing'])
        page = '\n'.join(line.rstrip() for line in page.splitlines() if line.strip()) + '\n'
        if '--check' in sys.argv:
            if page != path.read_text(encoding="utf-8"):
                sys.exit(f'Regenerate {path} with python .github/scripts/render_cards.py')
        else:
            path.write_bytes(page.encode('utf-8'))
        print(path, len(page))
