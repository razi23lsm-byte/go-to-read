document.addEventListener('DOMContentLoaded', function () {
  injectSubscriptionModal();

  const openSubscribeBtn = document.getElementById('openSubscribeBtn');
  const subscribeModal = document.getElementById('subscribeModal');
  const closeSubscribeBtn = document.getElementById('closeSubscribeBtn');
  const backSubscribeBtn = document.getElementById('backSubscribeBtn');
  const startSubscribeBtn = document.getElementById('startSubscribeBtn');
  const cancelSubscriptionBtn = document.getElementById('cancelSubscriptionBtn');

  const monthlyOption = document.getElementById('monthlyOption');
  const yearlyOption = document.getElementById('yearlyOption');

  const subscriptionResultModal = document.getElementById('subscriptionResultModal');
  const subscriptionResultTitle = document.getElementById('subscriptionResultTitle');
  const subscriptionResultText = document.getElementById('subscriptionResultText');
  const closeSubscriptionResultBtn = document.getElementById('closeSubscriptionResultBtn');

  const confirmModal = document.getElementById('confirmPremiumModal');
  const confirmBtn = document.getElementById('confirmPremiumBtn');
  const cancelBtn = document.getElementById('cancelPremiumBtn');
  const confirmText = document.getElementById('confirmPlanText');

  let selectedPlan = 'monthly';
  let isSubscriptionPurchaseFlow = false;

  const PREMIUM_CLASS_URL = 'https://chat.whatsapp.com/example-invite-code';
  const MANAGE_SUBSCRIPTION_URL = 'https://play.google.com/store/account/subscriptions';

  function injectSubscriptionModal() {
    const appShell = document.querySelector('.app-shell');
    const modalHost = document.body || appShell;
    if (!modalHost) return;

    if (document.getElementById('subscribeModal')) return;

    const subscribeHTML = `
      <div class="modal subscription-modal" id="subscribeModal">
        <div class="modal-sheet subscription-sheet">
          <div class="content-card subscription-card">
            <div class="subscription-topbar">
              <button class="subscription-back-btn" id="backSubscribeBtn" type="button">‹</button>
              <div class="subscription-title">Berlangganan Premium</div>
              <button class="subscription-close-btn" id="closeSubscribeBtn" type="button">✕</button>
            </div>

            <div class="subscription-hero">
              <div class="subscription-badge-circle">
                <div class="subscription-badge-inner">★</div>
              </div>
            </div>

            <div class="subscription-plan-head">
              <div class="empty-col"></div>
              <div class="basic-label">Basic</div>
              <div class="premium-label">Premium</div>
            </div>

            <div class="subscription-feature-list">
              <div class="subscription-feature-row">
                <div class="subscription-feature-name">
                  <div class="subscription-feature-icon">🪙</div>
                  <span>Koin unlimited</span>
                </div>
                <div class="subscription-feature-status">
                  <div class="subscription-minus">—</div>
                </div>
                <div class="subscription-feature-status">
                  <div class="subscription-check">✓</div>
                </div>
              </div>

              <div class="subscription-feature-row">
                <div class="subscription-feature-name">
                  <div class="subscription-feature-icon">📚</div>
                  <span>Akses ke buku khusus pelanggan</span>
                </div>
                <div class="subscription-feature-status">
                  <div class="subscription-minus">—</div>
                </div>
                <div class="subscription-feature-status">
                  <div class="subscription-check">✓</div>
                </div>
              </div>

              <div class="subscription-feature-row">
                <div class="subscription-feature-name">
                  <div class="subscription-feature-icon">🎓</div>
                  <span>Kelas khusus pelanggan</span>
                </div>
                <div class="subscription-feature-status">
                  <div class="subscription-minus">—</div>
                </div>
                <div class="subscription-feature-status">
                  <div class="subscription-check">✓</div>
                </div>
              </div>
            </div>

            <p class="subscription-price-title">
              Pilih paket berlanggananmu
            </p>

            <div class="subscription-options">
              <button class="subscription-option active" id="monthlyOption" type="button">
                <div class="subscription-radio"></div>
                <div class="subscription-option-main">
                  <div class="subscription-option-title">Perbulan</div>
                  <div class="subscription-option-desc">Akses premium setiap bulan</div>
                </div>
                <div class="subscription-option-price">
                 Rp 30.000
                 <small>per bulan</small>
                </div>
                <div class="subscription-best-choice">Paling populer</div>
              </button>

              <button class="subscription-option" id="yearlyOption" type="button">
                <div class="subscription-radio"></div>
                <div class="subscription-option-main">
                  <div class="subscription-option-title">Pertahun</div>
                  <div class="subscription-option-desc">Lebih hemat untuk akses penuh</div>
                </div>
                <div class="subscription-option-price">
                  Rp 350.000
                <small>per tahun</small>
                </div>
              </button>
            </div>

            <button class="subscription-start-btn" id="startSubscribeBtn" type="button">
              MULAI BERLANGGANAN
            </button>

            <div class="subscription-note">
              Langganan akan aktif sesuai paket yang dipilih dan bisa kamu ubah nanti sesuai kebutuhan.
            </div>

            <div class="subscription-footer-links">
              <a href="#" id="cancelSubscriptionBtn">Batal Langganan</a>
              <a href="legal-pages/terms.html?back=subscription">Syarat</a>
              <a href="legal-pages/privacy-policy.html?back=subscription">Privasi</a>
            </div>
          </div>
        </div>
      </div>

      <div class="modal center-modal subscription-result-modal" id="subscriptionResultModal">
        <div class="modal-sheet result-sheet subscription-result-sheet">
          <div class="content-card result-card subscription-result-card">
            <h3 id="subscriptionResultTitle">✨ Informasi</h3>
            <p id="subscriptionResultText">Langganan kamu berhasil diaktifkan.</p>

            <button class="primary-btn full-btn" id="closeSubscriptionResultBtn" type="button">
              OK
            </button>
          </div>
        </div>
      </div>

     <div class="modal center-modal" id="confirmPremiumModal">
  <div class="modal-sheet result-sheet">
          <div class="drag-line"></div>

          <h3>Konfirmasi Langganan</h3>

          <p>Anda akan mendapatkan:</p>

          <ul style="margin: 10px 0 16px; padding-left: 18px; line-height: 1.6;">
  <li>Koin unlimited</li>
  <li>Akses kepada buku-buku premium</li>
  <li>Kelas Bahasa Inggris</li>
  <li>Kelas Kreator</li>
  <li>Kelas Al-Qur'an</li>
  <li>Kelas Bahasa Arab</li>
  <li>Kelas Excel</li>
  <li>Kelas lainnya</li>
  <li>Jadwal belajar 3 hari dalam seminggu</li>
</ul>


          <p id="confirmPlanText"></p>

          <div style="display:flex; gap:10px; margin-top:16px;">
            <button id="cancelPremiumBtn" class="secondary-btn full-btn" type="button">
              Tidak
            </button>

            <button id="confirmPremiumBtn" class="primary-btn full-btn" type="button">
              Ya, Lanjut
            </button>
          </div>
        </div>
      </div>
    `;

    modalHost.insertAdjacentHTML('beforeend', subscribeHTML);
  }

  function showSubscriptionResult(message, title) {
    if (subscriptionResultTitle) {
      subscriptionResultTitle.textContent = String(title || '✨ Informasi');
    }

    if (subscriptionResultText) {
      subscriptionResultText.textContent = String(message || '');
    }

    if (subscriptionResultModal) {
      subscriptionResultModal.classList.add('open');
    }
  }

  function closeSubscriptionResultModal() {
    if (subscriptionResultModal) {
      subscriptionResultModal.classList.remove('open');
    }
  }

  function openSubscriptionModal() {
    closeSubscriptionResultModal();

    if (subscribeModal) {
      subscribeModal.classList.add('open');
    }
  }

  function closeSubscriptionModal() {
    if (subscribeModal) {
      subscribeModal.classList.remove('open');
    }
  }

  function closeConfirmModal() {
    if (confirmModal) {
      confirmModal.classList.remove('open');
    }
  }

  function setActivePlan(plan) {
    selectedPlan = plan;

    if (monthlyOption) {
      monthlyOption.classList.toggle('active', plan === 'monthly');
    }

    if (yearlyOption) {
      yearlyOption.classList.toggle('active', plan === 'yearly');
    }
  }

  function applyPremiumUIState() {
    const premiumActive = Boolean(window.isPremiumActive && window.isPremiumActive());
    const premiumBtn = document.getElementById('openSubscribeBtn');
    const coinCountEl = document.getElementById('coinCount');

    if (coinCountEl) {
      if (premiumActive) {
        coinCountEl.textContent = '-';
      } else if (typeof window.updateCoinUI === 'function') {
        window.updateCoinUI();
      }
    }

    if (premiumBtn) {
      if (premiumActive) {
        premiumBtn.textContent = 'Gabung Kelas';
        premiumBtn.classList.add('premium-wa-btn');
        premiumBtn.dataset.mode = 'join-class';
      } else {
        premiumBtn.textContent = 'Premium';
        premiumBtn.classList.remove('premium-wa-btn');
        premiumBtn.dataset.mode = 'subscribe';
      }
    }
  }

  if (openSubscribeBtn) {
    openSubscribeBtn.addEventListener('click', function () {
      const premiumActive = Boolean(window.isPremiumActive && window.isPremiumActive());

      if (premiumActive) {
        window.location.href = PREMIUM_CLASS_URL;
        return;
      }

      openSubscriptionModal();
    });
  }

  if (closeSubscribeBtn) {
    closeSubscribeBtn.addEventListener('click', function () {
      closeSubscriptionModal();
    });
  }

  if (backSubscribeBtn) {
    backSubscribeBtn.addEventListener('click', function () {
      closeSubscriptionModal();
    });
  }

  if (subscribeModal) {
    subscribeModal.addEventListener('click', function (e) {
      if (e.target === subscribeModal) {
        closeSubscriptionModal();
      }
    });
  }

  if (confirmModal) {
    confirmModal.addEventListener('click', function (e) {
      if (e.target === confirmModal) {
        closeConfirmModal();
      }
    });
  }

  if (monthlyOption) {
    monthlyOption.addEventListener('click', function () {
      setActivePlan('monthly');
    });
  }

  if (yearlyOption) {
    yearlyOption.addEventListener('click', function () {
      setActivePlan('yearly');
    });
  }

  if (startSubscribeBtn) {
  startSubscribeBtn.addEventListener('click', function () {
   const selectedPlanText = selectedPlan === 'monthly'
  ? 'Paket yang dipilih: Perbulan Rp 30.000'
  : 'Paket yang dipilih: Pertahun Rp 350.000';

    if (confirmText) {
      confirmText.textContent = selectedPlanText;
    }

    if (subscribeModal) {
      subscribeModal.classList.remove('open');
    }

    setTimeout(function () {
      if (confirmModal) {
        confirmModal.classList.add('open');
      }
    }, 150);
  });
}

  if (cancelBtn) {
  cancelBtn.addEventListener('click', function () {
    closeConfirmModal();

    setTimeout(function () {
      if (subscribeModal) {
        subscribeModal.classList.add('open');
      }
    }, 150);
  });
}

  if (confirmBtn) {
    confirmBtn.addEventListener('click', function () {
      closeConfirmModal();

    const planId = selectedPlan === 'monthly'
  ? 'monthly-plan'
  : 'premium-yearly';

      if (
  window.AndroidSubscriptionBridge &&
  typeof window.AndroidSubscriptionBridge.launchSubscription === 'function'
) {
  isSubscriptionPurchaseFlow = true;
  window.AndroidSubscriptionBridge.launchSubscription(planId);
  return;
}

      closeSubscriptionModal();
      showSubscriptionResult(
        'Google Play Billing belum tersedia di build ini. Bridge Android belum terhubung.',
        '⚠️ Informasi'
      );
    });
  }

  if (cancelSubscriptionBtn) {
    cancelSubscriptionBtn.addEventListener('click', function (event) {
      event.preventDefault();

      if (!MANAGE_SUBSCRIPTION_URL) return;
      window.location.href = MANAGE_SUBSCRIPTION_URL;
    });
  }

  if (closeSubscriptionResultBtn) {
    closeSubscriptionResultBtn.addEventListener('click', function () {
      closeSubscriptionResultModal();
    });
  }

  if (subscriptionResultModal) {
    subscriptionResultModal.addEventListener('click', function (e) {
      if (e.target === subscriptionResultModal) {
        closeSubscriptionResultModal();
      }
    });
  }

  window.SubscriptionGuard = window.SubscriptionGuard || {};

window.SubscriptionGuard.onSubscriptionStatusResult = function (payload) {
  const safePayload = payload || {};

  if (typeof window.saveSubscriptionData === 'function') {
    window.saveSubscriptionData({
      isPremium: Boolean(safePayload.isPremium),
      productId: String(safePayload.productId || ''),
      lastCheckedAt: new Date().toISOString()
    });
  }

  applyPremiumUIState();

  if (safePayload.isPremium && isSubscriptionPurchaseFlow) {
  isSubscriptionPurchaseFlow = false;

  closeSubscriptionModal();
  showSubscriptionResult(
    'Langganan premium berhasil diaktifkan. Sekarang kamu bisa gabung ke kelas dan membuka buku premium.',
    '✨ Berhasil!'
  );
}
};

window.SubscriptionGuard.onSubscriptionError = function (message) {
  isSubscriptionPurchaseFlow = false;

  closeSubscriptionModal();

  showSubscriptionResult(
    String(message || 'Pembayaran tidak berhasil atau dibatalkan.'),
    '⚠️ Informasi'
  );
};


  window.openSubscriptionModal = openSubscriptionModal;
  window.closeSubscriptionModal = closeSubscriptionModal;
  window.applyPremiumUIState = applyPremiumUIState;

  applyPremiumUIState();
});
