document.addEventListener('DOMContentLoaded', function () {
  const MANAGE_SUBSCRIPTION_URL = 'https://play.google.com/store/account/subscriptions';

  function getLocalSubscription() {
    if (typeof window.getSubscriptionData === 'function') {
      return window.getSubscriptionData();
    }

    return {
      isPremium: false,
      productId: '',
      lastCheckedAt: ''
    };
  }

  function saveLocalSubscription(data) {
    if (typeof window.saveSubscriptionData === 'function') {
      window.saveSubscriptionData(data);
    }
  }

  function clearLocalSubscription() {
    if (typeof window.clearSubscriptionData === 'function') {
      window.clearSubscriptionData();
      return;
    }

    saveLocalSubscription({
      isPremium: false,
      productId: '',
      lastCheckedAt: ''
    });
  }

  function isPremiumActiveNow() {
    if (typeof window.isPremiumActiveLocally === 'function') {
      return window.isPremiumActiveLocally();
    }

    const subscription = getLocalSubscription();
    return subscription.isPremium === true;
  }

  function applyPremiumStatusUI() {
    const subscription = getLocalSubscription();
    const premiumActive = isPremiumActiveNow();

    document.body.classList.toggle('premium-active', premiumActive);

    const premiumBadges = document.querySelectorAll('[data-premium-badge]');
    premiumBadges.forEach(function (el) {
      el.style.display = premiumActive ? 'inline-flex' : 'none';
    });

    const premiumLocks = document.querySelectorAll('[data-premium-locked]');
    premiumLocks.forEach(function (el) {
      el.style.display = premiumActive ? 'none' : '';
    });

    const premiumOnly = document.querySelectorAll('[data-premium-only]');
    premiumOnly.forEach(function (el) {
      el.style.display = premiumActive ? '' : 'none';
    });

    if (!premiumActive && subscription.isPremium) {
      clearLocalSubscription();
    }
  }

  function markSubscriptionFromCheck(result) {
    const safeResult = result || {};
    const isActive = safeResult.isPremium === true || safeResult.isActive === true;

    if (typeof window.setPremiumState === 'function') {
      window.setPremiumState(isActive, {
        productId: String(safeResult.productId || ''),
        lastCheckedAt: new Date().toISOString()
      });
    } else {
      saveLocalSubscription({
        isPremium: isActive,
        productId: String(safeResult.productId || ''),
        lastCheckedAt: new Date().toISOString()
      });
    }

    applyPremiumStatusUI();
  }

  function fallbackLocalStatusCheck() {
    applyPremiumStatusUI();
  }

 function checkSubscriptionStatus() {
  if (
    window.AndroidSubscriptionBridge &&
    typeof window.AndroidSubscriptionBridge.restorePurchases === 'function'
  ) {
    try {
      window.AndroidSubscriptionBridge.restorePurchases();
      return;
    } catch (error) {
      console.error('Gagal memanggil AndroidSubscriptionBridge.restorePurchases:', error);
    }
  }

  fallbackLocalStatusCheck();
}

  function restorePurchases() {
    if (
      window.AndroidSubscriptionBridge &&
      typeof window.AndroidSubscriptionBridge.restorePurchases === 'function'
    ) {
      try {
        window.AndroidSubscriptionBridge.restorePurchases();
        return;
      } catch (error) {
        console.error('Gagal memanggil AndroidSubscriptionBridge.restorePurchases:', error);
      }
    }

    checkSubscriptionStatus();
  }

  function openManageSubscription() {
  window.location.href = MANAGE_SUBSCRIPTION_URL;
}

  window.SubscriptionGuard = {
  checkSubscriptionStatus: checkSubscriptionStatus,
  restorePurchases: restorePurchases,
  openManageSubscription: openManageSubscription,

  onSubscriptionStatusResult: function (payload) {
    markSubscriptionFromCheck(payload);
  },

  onSubscriptionError: function (message) {
    console.error('Subscription error:', message);
  },

  onSubscriptionExpired: function () {
    clearLocalSubscription();
    applyPremiumStatusUI();
  }
};

  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState === 'visible') {
      checkSubscriptionStatus();
    }
  });

  fallbackLocalStatusCheck();
  checkSubscriptionStatus();
});