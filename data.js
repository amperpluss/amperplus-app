const DEFAULT_PRICES = {
  work: [
    // Чистовой монтаж
    {category: "Чистовой монтаж", name: "Розетка или выключатель 220 В, скрытая установка", unit: "шт.", price: 15.00},
    {category: "Чистовой монтаж", name: "Розетка или выключатель 220 В, накладная", unit: "шт.", price: 15.00},
    {category: "Чистовой монтаж", name: "Информационная розетка (интернет / ТВ), скрытая", unit: "шт.", price: 20.00},
    {category: "Чистовой монтаж", name: "Терморегулятор тёплого пола, установка и подключение", unit: "шт.", price: 25.00},
    {category: "Чистовой монтаж", name: "Силовая розетка 380 В, скрытая / накладная", unit: "шт.", price: 35.00},
    {category: "Чистовой монтаж", name: "Обжим коннектора RJ45 / RJ11", unit: "шт.", price: 5.00},

    // Освещение
    {category: "Освещение", name: "Монтаж точечного светильника (встраиваемого)", unit: "шт.", price: 12.00},
    {category: "Освещение", name: "Монтаж и подключение люстры / накладного светильника", unit: "шт.", price: 25.00},
    {category: "Освещение", name: "Монтаж светодиодной ленты в профиль", unit: "пог.м", price: 10.00},
    {category: "Освещение", name: "Подключение блока питания LED-ленты", unit: "шт.", price: 15.00},

    // Черновой монтаж
    {category: "Черновой монтаж", name: "Высверливание подрозетника (бетон)", unit: "шт.", price: 12.00},
    {category: "Черновой монтаж", name: "Высверливание подрозетника (кирпич / газосиликат)", unit: "шт.", price: 7.00},
    {category: "Черновой монтаж", name: "Вмазывание подрозетника на алебастр / гипс", unit: "шт.", price: 3.00},
    {category: "Черновой монтаж", name: "Штроба до 20×20 мм — бетон", unit: "пог.м", price: 12.00},
    {category: "Черновой монтаж", name: "Штроба до 20×20 мм — кирпич, газосиликат", unit: "пог.м", price: 7.00},
    {category: "Черновой монтаж", name: "Заделка штробы шириной до 20 мм", unit: "пог.м", price: 3.00},
    {category: "Черновой монтаж", name: "Прокладка кабеля до 3×4 / 5×2,5 мм² (по потолку / в гофре)", unit: "пог.м", price: 4.50},
    {category: "Черновой монтаж", name: "Прокладка силового кабеля от 3×6 / 5×4 мм²", unit: "пог.м", price: 6.50},
    {category: "Черновой монтаж", name: "Сквозное отверстие Ø до 22 мм (стена до 250 мм)", unit: "шт.", price: 10.00},
    {category: "Черновой монтаж", name: "Расключение распределительной коробки (сварка / опрессовка)", unit: "шт.", price: 15.00},

    // Электрощит
    {category: "Электрощит", name: "Монтаж встраиваемого щита до 24 модулей (бетон / кирпич)", unit: "шт.", price: 80.00},
    {category: "Электрощит", name: "Монтаж накладного электрощита", unit: "шт.", price: 45.00},
    {category: "Электрощит", name: "Установка и подключение автомата 1P / 2P", unit: "шт.", price: 10.00},
    {category: "Электрощит", name: "Установка и подключение УЗО / дифавтомата / реле напряжения", unit: "шт.", price: 15.00},
    {category: "Электрощит", name: "Установка и подключение трёхфазного автомата 3P / 4P", unit: "шт.", price: 20.00}
  ],
  material: [
    // Кабельная продукция
    {category: "Кабельная продукция", name: "Кабель ВВГнг(А)-LS 3×1.5 мм²", unit: "пог.м", price: 2.20},
    {category: "Кабельная продукция", name: "Кабель ВВГнг(А)-LS 3×2.5 мм²", unit: "пог.м", price: 3.50},
    {category: "Кабельная продукция", name: "Кабель ВВГнг(А)-LS 3×4.0 мм²", unit: "пог.м", price: 5.40},
    {category: "Кабельная продукция", name: "Кабель ВВГнг(А)-LS 3×6.0 мм²", unit: "пог.м", price: 7.90},
    {category: "Кабельная продукция", name: "Кабель ВВГнг(А)-LS 5×2.5 мм²", unit: "пог.м", price: 5.80},
    {category: "Кабельная продукция", name: "Кабель витая пара UTP Cat.5e (медь)", unit: "пог.м", price: 1.10},

    // Расходники и крепёж
    {category: "Расходники и крепёж", name: "Труба гофрированная ПВХ Ø20 мм с зондом", unit: "пог.м", price: 0.65},
    {category: "Расходники и крепёж", name: "Подрозетник для сплошных стен 68×45 мм", unit: "шт.", price: 0.80},
    {category: "Расходники и крепёж", name: "Подрозетник глубокий 68×60 мм", unit: "шт.", price: 1.10},
    {category: "Расходники и крепёж", name: "Коробка распределительная 100×100×50 мм", unit: "шт.", price: 3.50},
    {category: "Расходники и крепёж", name: "Клипса крепёжная Ø20 мм / Дюбель-хомут (уп. 100 шт.)", unit: "уп.", price: 7.50},
    {category: "Расходники и крепёж", name: "Гипс строительный (алебастр) 3 кг", unit: "уп.", price: 4.50},

    // Автоматика и щиты
    {category: "Автоматика и щиты", name: "Автоматический выключатель 1P 10A / 16A (характеристика C)", unit: "шт.", price: 11.00},
    {category: "Автоматика и щиты", name: "Автоматический выключатель 1P 25A / 32A (характеристика C)", unit: "шт.", price: 13.00},
    {category: "Автоматика и щиты", name: "Дифавтомат / УЗО 2P 16A–40A 30mA", unit: "шт.", price: 55.00},
    {category: "Автоматика и щиты", name: "Реле напряжения с вольтметром (на DIN-рейку)", unit: "шт.", price: 65.00},
    {category: "Автоматика и щиты", name: "Щит распределительный на 24 модуля", unit: "шт.", price: 75.00}
  ]
};

let prices = JSON.parse(localStorage.getItem('amperplus_prices')) || JSON.parse(JSON.stringify(DEFAULT_PRICES));
let quantities = { work: {}, material: {} };
let editMode = false;

function savePricesToStorage() {
  localStorage.setItem('amperplus_prices', JSON.stringify(prices));
}

function fmt(num) {
  return num.toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, " ");
}

const CURRENCIES = {
  BYN: { symbol: 'BYN', rate: 1 },
  RUB: { symbol: 'RUB', rate: 28.5 },
  USD: { symbol: 'USD', rate: 0.31 }
};

let currentCurrency = localStorage.getItem('amperplus_currency') || 'BYN';

function getCurrSymbol() {
  return (CURRENCIES[currentCurrency] || CURRENCIES.BYN).symbol;
}

function changeCurrency(newCurr) {
  if (!CURRENCIES[newCurr]) return;
  const oldRate = (CURRENCIES[currentCurrency] || CURRENCIES.BYN).rate;
  const newRate = CURRENCIES[newCurr].rate;

  if (confirm(`Пересчитать текущие цены в прайсе по курсу ${newCurr}? (Нажмите «Отмена», чтобы просто сменить валюту без изменения цифр)`)) {
    ['work', 'material'].forEach(kind => {
      prices[kind].forEach(item => {
        item.price = Math.round((item.price / oldRate) * newRate * 100) / 100;
      });
    });
    savePricesToStorage();
  }

  currentCurrency = newCurr;
  localStorage.setItem('amperplus_currency', currentCurrency);

  renderList('work');
  renderList('material');
  renderSmeta();
  renderObjects();
  updateDock();
}

document.addEventListener('DOMContentLoaded', () => {
  const sel = document.getElementById('currency-select');
  if (sel) sel.value = currentCurrency;
});
