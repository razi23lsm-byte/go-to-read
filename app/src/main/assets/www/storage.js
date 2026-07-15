const APP_STORAGE_KEY = 'goToReadData';
const APP_DATA_VERSION = 5;
const DEFAULT_START_COINS = 20000;

function getDefaultAppData() {
  return {
    appDataVersion: APP_DATA_VERSION,
    coins: DEFAULT_START_COINS,
  currentBanner: 0,
  dailyReward: {
    streakDay: 1,
    lastClaimDate: '',
    cycleCount: 0
  },
  subscription: {
  isPremium: false,
  productId: '',
  lastCheckedAt: ''
}
};
}

function getAppData() {
  const savedData = localStorage.getItem(APP_STORAGE_KEY);

  if (!savedData) {
    const defaultData = getDefaultAppData();
    saveAppData(defaultData);
    return defaultData;
  }

  try {
    const parsedData = JSON.parse(savedData);
    const defaultData = getDefaultAppData();

    const mergedData = {
      ...defaultData,
      ...parsedData
    };

    if (Number(mergedData.appDataVersion || 0) < APP_DATA_VERSION) {
      mergedData.appDataVersion = APP_DATA_VERSION;
      mergedData.coins = DEFAULT_START_COINS;
      saveAppData(mergedData);
    }

    return mergedData;
  } catch (error) {
    const defaultData = getDefaultAppData();
    saveAppData(defaultData);
    return defaultData;
  }
}

function saveAppData(data) {
  localStorage.setItem(APP_STORAGE_KEY, JSON.stringify(data));
}

function getSubscriptionData() {
  const data = getAppData();
  return {
  isPremium: Boolean(data.subscription && data.subscription.isPremium),
  productId: String(data.subscription && data.subscription.productId || ''),
  lastCheckedAt: String(data.subscription && data.subscription.lastCheckedAt || '')
};
}

function saveSubscriptionData(subData) {
  const data = getAppData();
  data.subscription = {
  isPremium: Boolean(subData && subData.isPremium),
  productId: String(subData && subData.productId || ''),
  lastCheckedAt: String(subData && subData.lastCheckedAt || '')
};
  saveAppData(data);
}

function isPremiumActive() {
  const sub = getSubscriptionData();
  return Boolean(sub.isPremium);
}

function clearPremium() {
  saveSubscriptionData({
    isPremium: false,
    productId: '',
    lastCheckedAt: ''
  });
}

function getDailyRewardData() {
  const data = getAppData();
  return {
    streakDay: Number(data.dailyReward && data.dailyReward.streakDay) || 1,
    lastClaimDate: String(data.dailyReward && data.dailyReward.lastClaimDate || ''),
    cycleCount: Number(data.dailyReward && data.dailyReward.cycleCount) || 0
  };
}

function saveDailyRewardData(rewardData) {
  const data = getAppData();
  data.dailyReward = {
    streakDay: Number(rewardData && rewardData.streakDay) || 1,
    lastClaimDate: String(rewardData && rewardData.lastClaimDate || ''),
    cycleCount: Number(rewardData && rewardData.cycleCount) || 0
  };
  saveAppData(data);
}

function getTodayDateKey() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return year + '-' + month + '-' + day;
}

function isSameDateKey(dateKeyA, dateKeyB) {
  return String(dateKeyA || '') === String(dateKeyB || '');
}

function getCoins() {
  return Number(getAppData().coins) || 0;
}

function saveCoins(coins) {
  const safeCoins = Math.max(0, Number(coins) || 0);
  const data = getAppData();
  data.coins = safeCoins;
  saveAppData(data);
  updateCoinUI();
}

function addCoins(amount) {
  const safeAmount = Math.max(0, Number(amount) || 0);
  const currentCoins = getCoins();
  const newCoins = currentCoins + safeAmount;
  saveCoins(newCoins);
  return newCoins;
}

function hasEnoughCoins(amount) {
  const safeAmount = Math.max(0, Number(amount) || 0);

  // Premium = koin unlimited
  if (isPremiumActive()) {
    return true;
  }

  return getCoins() >= safeAmount;
}

function spendCoins(amount) {
  const safeAmount = Math.max(0, Number(amount) || 0);
  const currentCoins = getCoins();

  // Premium = tidak pernah dipotong koin
  if (isPremiumActive()) {
    return {
      success: true,
      currentCoins,
      requiredCoins: safeAmount,
      remainingCoins: currentCoins,
      skippedBecausePremium: true
    };
  }

  if (currentCoins < safeAmount) {
    return {
      success: false,
      currentCoins,
      requiredCoins: safeAmount,
      remainingCoins: currentCoins
    };
  }

  const remainingCoins = currentCoins - safeAmount;
  saveCoins(remainingCoins);

  return {
    success: true,
    currentCoins,
    requiredCoins: safeAmount,
    remainingCoins
  };
}


function formatCoins(value) {
  return Number(value || 0).toLocaleString('id-ID');
}

function updateCoinUI() {
  const coinCountEl = document.getElementById('coinCount');
  if (!coinCountEl) return;

  coinCountEl.textContent = formatCoins(getCoins());
}

function resetAppData() {
  saveAppData(getDefaultAppData());
  updateCoinUI();
}

function getCurrentBanner() {
  return Number(getAppData().currentBanner) || 0;
}

function saveCurrentBanner(index) {
  const data = getAppData();
  data.currentBanner = Number(index) || 0;
  saveAppData(data);
}

document.addEventListener('DOMContentLoaded', function () {
  updateCoinUI();
});


function saveCache(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify({
      value: value,
      savedAt: Date.now()
    }));
  } catch (error) {
    console.warn('Gagal simpan cache:', key, error);
  }
}

function getCache(key, maxAgeMs) {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return null;

    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return null;

    const savedAt = Number(parsed.savedAt || 0);
    if (!savedAt) return null;

    if (Date.now() - savedAt > maxAgeMs) {
      return null;
    }

    return parsed.value;
  } catch (error) {
    console.warn('Gagal baca cache:', key, error);
    return null;
  }
}

function removeCache(key) {
  localStorage.removeItem(key);
}

window.saveCache = saveCache;
window.getCache = getCache;
window.removeCache = removeCache;
/* =========================================================
   GLOBAL AGAR BISA DIPAKAI FILE LAIN
========================================================= */
window.getAppData = getAppData;
window.saveAppData = saveAppData;
window.getCoins = getCoins;
window.saveCoins = saveCoins;
window.addCoins = addCoins;
window.hasEnoughCoins = hasEnoughCoins;
window.spendCoins = spendCoins;
window.formatCoins = formatCoins;
window.updateCoinUI = updateCoinUI;
window.resetAppData = resetAppData;
window.getCurrentBanner = getCurrentBanner;
window.saveCurrentBanner = saveCurrentBanner;
window.getDailyRewardData = getDailyRewardData;
window.saveDailyRewardData = saveDailyRewardData;
window.getTodayDateKey = getTodayDateKey;
window.isSameDateKey = isSameDateKey;
window.getSubscriptionData = getSubscriptionData;
window.saveSubscriptionData = saveSubscriptionData;
window.isPremiumActive = isPremiumActive;
window.clearPremium = clearPremium;

window.getSubscriptionData = getSubscriptionData;
window.saveSubscriptionData = saveSubscriptionData;
window.isPremiumActive = isPremiumActive;
window.clearSubscriptionData = clearPremium;
window.isPremiumActiveLocally = isPremiumActive;
window.setPremiumState = function(isPremium, payload) {
  if (!isPremium) {
    clearPremium();
    return;
  }

  saveSubscriptionData({
    isPremium: true,
    productId: String(payload && payload.productId || ''),
    lastCheckedAt: String(payload && payload.lastCheckedAt || new Date().toISOString())
  });
};
