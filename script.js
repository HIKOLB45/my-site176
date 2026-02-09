const PRICE_MIN = 100;
const PRICE_MAX = 130;
const FIX_DURATION_DAYS = 3;
const LIVE_UPDATE_INTERVAL_MS = 5000;

const START_DATE_KEY = 'gmm_demo_start_date';

const priceEl = document.getElementById('current-price');
const statusEl = document.getElementById('price-status');
const openEl = document.getElementById('open-price');
const highEl = document.getElementById('high-price');
const lowEl = document.getElementById('low-price');
const volumeEl = document.getElementById('volume');

const themeToggleBtn = document.getElementById('theme-toggle');

// Зберігаємо та отримуємо дату початку
function getStartDate() {
  let stored = localStorage.getItem(START_DATE_KEY);
  if (!stored) {
    stored = new Date().toISOString();
    localStorage.setItem(START_DATE_KEY, stored);
  }
  return new Date(stored);
}

const startDate = getStartDate();

function diffDays() {
  const now = new Date();
  return (now - startDate) / (1000 * 60 * 60 * 24);
}

// Генерація фіксованої ціни у межах [100,130] з плавним коливанням ±2
function generateFixedPrice(lastPrice) {
  const change = (Math.random() * 4 - 2); // від -2 до +2
  let newPrice = lastPrice + change;
  if (newPrice > PRICE_MAX) newPrice = PRICE_MAX - Math.random() * 1;
  if (newPrice < PRICE_MIN) newPrice = PRICE_MIN + Math.random() * 1;
  return +newPrice.toFixed(2);
}

// Імітація обсягу (volume)
function generateVolume() {
  return Math.floor(500 + Math.random() * 5000);
}

// Створення даних для графіка: години за 3 дні з фіксованою ціною
function generateFixedData() {
  const labels = [];
  const data = [];
  let price = (PRICE_MIN + PRICE_MAX) / 2;
  const start = new Date(startDate);
  for (let i = 0; i < FIX_DURATION_DAYS * 24; i++) {
    const hour = new Date(start.getTime() + i * 60 * 60 * 1000);
    labels.push(hour.toISOString().slice(0, 13) + ':00');
    price = generateFixedPrice(price);
    data.push(price);
  }
  return { labels, data };
}

// Імітація живих даних, коливаються навколо ~24-25
function generateLivePoint(lastTime) {
  const nextTime = new Date(lastTime.getTime() + 60 * 60 * 1000);
  const nextLabel = nextTime.toISOString().slice(0, 13) + ':00';
  const price = 23.5 + Math.random() * 1;
  return { time: nextTime, label: nextLabel, price: +price.toFixed(2), volume: generateVolume() };
}

const fixedData = generateFixedData();

let liveLabels = [];
let liveData = [];
let liveVolume = [];

const ctx = document.getElementById('price-chart').getContext('2d');

const chartConfig = {
  type: 'line',
  data: {
    labels: fixedData.labels,
    datasets: [{
      label: 'Silver Price (XAG/USD)',
      data: fixedData.data,
      borderColor: '#2a8cff',
      backgroundColor: 'rgba(42, 140, 255, 0.3)',
      fill: true,
      pointRadius: 0,
      borderWidth: 2,
      tension: 0.25
    }]
  },
  options: {
    responsive: true,
    interaction: {
      mode: 'nearest',
      axis: 'x',
      intersect: false
    },
    scales: {
      x: {
        display: true,
        title: { display: true, text: 'Date & Hour (UTC)' },
        ticks: { maxRotation: 45, minRotation: 45, maxTicksLimit: 12 }
      },
      y: {
        min: PRICE_MIN - 10,
        max: PRICE_MAX + 10,
        title: { display: true, text: 'Price (USD)' }
      }
    },
    plugins: {
      legend: {
        display: true,
        labels: { color: '#333', font: { weight: 'bold', size: 14 } }
      },
      tooltip: { mode: 'index', intersect: false }
    }
  }
};

const priceChart = new Chart(ctx, chartConfig);

// Оновлення інформації про ціну та ринок
function updateMarketInfo(priceArr) {
  const open = priceArr[0];
  const high = Math.max(...priceArr);
  const low = Math.min(...priceArr);
  const volume = generateVolume();

  openEl.textContent = `$${open.toFixed(2)}`;
  highEl.textContent = `$${high.toFixed(2)}`;
  lowEl.textContent = `$${low.toFixed(2)}`;
  volumeEl.textContent = volume.toLocaleString();
}

// Оновлення поточної ціни
function updateCurrentPrice(price, status) {
  priceEl.textContent = `$${price}`;
  statusEl.textContent = status;
}

// Живі оновлення графіка та даних
function startLiveUpdates() {
  let lastTime = new Date(fixedData.labels[fixedData.labels.length - 1] + ':00');
  let prices = [...fixedData.data];

  updateMarketInfo(prices);
  updateCurrentPrice(prices[prices.length - 1].toFixed(2), `Demo mode: price range $${PRICE_MIN} - $${PRICE_MAX}`);

  function addLivePoint() {
    const point = generateLivePoint(lastTime);
    lastTime = point.time;

    liveLabels.push(point.label);
    liveData.push(point.price);

    // Обмежуємо масив для продуктивності
    if (liveLabels.length > 50) {
      liveLabels.shift();
      liveData.shift();
    }

    // Об’єднуємо з фіксованими даними
    const combinedLabels = fixedData.labels.concat(liveLabels);
    const combinedData = prices.concat(liveData);

    priceChart.data.labels = combinedLabels;
    priceChart.data.datasets[0].data = combinedData;
    priceChart.update();

    updateMarketInfo(combinedData);
    updateCurrentPrice(point.price.toFixed(2), 'Live market price (XAG/USD)');
  }

  addLivePoint();

  setInterval(addLivePoint, LIVE_UPDATE_INTERVAL_MS);
}

function startApp() {
  if (diffDays() < FIX_DURATION_DAYS) {
    const lastFixedPrice = fixedData.data[fixedData.data.length - 1].toFixed(2);
    updateCurrentPrice(lastFixedPrice, `Demo mode: price range $${PRICE_MIN} - $${PRICE_MAX}`);
    updateMarketInfo(fixedData.data);

    const msLeft = (FIX_DURATION_DAYS - diffDays()) * 24 * 60 * 60 * 1000;
    setTimeout(() => {
      startLiveUpdates();
    }, msLeft);
  } else {
    startLiveUpdates();
  }
}

// Темна/світла тема
function loadTheme() {
  const theme = localStorage.getItem('gmm_theme') || 'light';
  if (theme === 'dark') {
    document.body.classList.add('dark-theme');
    themeToggleBtn.textContent = 'Switch to Light Theme';
  }
}

function toggleTheme() {
  if (document.body.classList.contains('dark-theme')) {
    document.body.classList.remove('dark-theme');
    themeToggleBtn.textContent = 'Switch to Dark Theme';
    localStorage.setItem('gmm_theme', 'light');
  } else {
    document.body.classList.add('dark-theme');
    themeToggleBtn.textContent = 'Switch to Light Theme';
    localStorage.setItem('gmm_theme', 'dark');
  }
}

themeToggleBtn.addEventListener('click', toggleTheme);

window.onload = () => {
  loadTheme();
  startApp();
};

function diffDays() {
  const now = new Date();
  return (now - startDate) / (1000 * 60 * 60 * 24);
}
