document.addEventListener('DOMContentLoaded', function () {
  injectDailyRewardModals();

  const openDailyRewardBtn = document.getElementById('openDailyRewardBtn');
  const dailyRewardModal = document.getElementById('dailyRewardModal');
  const closeDailyRewardBtn = document.getElementById('closeDailyRewardBtn');
  const claimDailyRewardBtn = document.getElementById('claimDailyRewardBtn');
  const dailyRewardGrid = document.getElementById('dailyRewardGrid');
  const dailyRewardInfo = document.getElementById('dailyRewardInfo');
  const dailyRewardCoins = document.getElementById('dailyRewardCoins');

  const dailyRewardToastModal = document.getElementById('dailyRewardToastModal');
  const dailyRewardToastText = document.getElementById('dailyRewardToastText');
  const closeDailyRewardToastBtn = document.getElementById('closeDailyRewardToastBtn');

  const rewardMap = [30000, 50000, 70000, 100000, 120000, 130000, 150000];

  function injectDailyRewardModals() {
    const appShell = document.querySelector('.app-shell');
    if (!appShell) return;

    const html = `
      <div class="modal" id="dailyRewardModal">
        <div class="modal-sheet large-sheet auth-sheet">
          <div class="drag-line"></div>

          <div class="content-card">
            <div class="daily-reward-hero">
              <div>
                <h3>Login Harian</h3>
                <p class="auth-muted">Klaim hadiah sekali sehari. Hari ke-7 selesai, siklus kembali ke hari pertama.</p>
              </div>
              <div class="daily-reward-hero-icon">🎁</div>
            </div>

            <div class="daily-reward-summary" id="dailyRewardInfo">Memuat hadiah harian...</div>

            <div class="daily-reward-grid" id="dailyRewardGrid"></div>

            <div class="daily-reward-summary">
              Saldo kamu sekarang: <strong id="dailyRewardCoins">0</strong> koin
            </div>

            <button class="primary-btn full-btn" id="claimDailyRewardBtn" type="button">Klaim Hari Ini</button>
            <button class="secondary-btn full-btn" id="closeDailyRewardBtn" type="button">Tutup</button>
          </div>
        </div>
      </div>

      <div class="modal center-modal daily-reward-toast" id="dailyRewardToastModal">
        <div class="modal-sheet result-sheet">
          <div class="content-card result-card">
            <h3>🎉 Selamat!</h3>
            <p id="dailyRewardToastText">Anda mendapatkan hadiah login harian.</p>
            <button class="primary-btn full-btn" id="closeDailyRewardToastBtn" type="button">OK</button>
          </div>
        </div>
      </div>
    `;

    appShell.insertAdjacentHTML('beforeend', html);
  }

  function getRewardState() {
    if (typeof window.getDailyRewardData !== 'function') {
      return {
        streakDay: 1,
        lastClaimDate: '',
        cycleCount: 0
      };
    }

    return window.getDailyRewardData();
  }

  function saveRewardState(state) {
    if (typeof window.saveDailyRewardData === 'function') {
      window.saveDailyRewardData(state);
    }
  }

  function getTodayKey() {
    if (typeof window.getTodayDateKey === 'function') {
      return window.getTodayDateKey();
    }

    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');
    return year + '-' + month + '-' + day;
  }

  function formatRewardCoins(value) {
    if (typeof window.formatCoins === 'function') {
      return window.formatCoins(value);
    }

    return String(value || 0);
  }

  function hasClaimedToday(state) {
    const todayKey = getTodayKey();
    return String(state.lastClaimDate || '') === todayKey;
  }

  function getCurrentRewardAmount(state) {
    const dayIndex = Math.max(1, Math.min(7, Number(state.streakDay) || 1)) - 1;
    return rewardMap[dayIndex] || rewardMap[0];
  }

  function getNextStreakDay(currentDay) {
    const safeDay = Math.max(1, Math.min(7, Number(currentDay) || 1));
    if (safeDay >= 7) return 1;
    return safeDay + 1;
  }

  function buildRewardGrid(state) {
  const currentDay = Math.max(1, Math.min(7, Number(state.streakDay) || 1));
  const claimedToday = hasClaimedToday(state);

  let claimedDay = 0;
  if (claimedToday) {
    claimedDay = currentDay === 1 ? 7 : currentDay - 1;
  }

  return rewardMap.map(function (amount, index) {
    const dayNumber = index + 1;
    let stateLabel = 'Belum diklaim';
    let className = 'daily-reward-card';

    if (claimedToday) {
      if (dayNumber === claimedDay) {
        className += ' claimed active';
        stateLabel = 'Sudah diklaim hari ini';
      } else if (
        (claimedDay === 7 && dayNumber < 7) ||
        (claimedDay !== 7 && dayNumber < claimedDay)
      ) {
        className += ' claimed';
        stateLabel = 'Sudah lewat';
      } else if (dayNumber === currentDay) {
        stateLabel = 'Menunggu besok';
      }
    } else {
      if (dayNumber < currentDay) {
        className += ' claimed';
        stateLabel = 'Sudah lewat';
      } else if (dayNumber === currentDay) {
        className += ' active';
        stateLabel = 'Siap diklaim';
      }
    }

    return `
      <div class="${className}">
        <div class="daily-reward-day">Hari ${dayNumber}</div>
        <div class="daily-reward-amount">${formatRewardCoins(amount)}</div>
        <div class="daily-reward-state">${stateLabel}</div>
      </div>
    `;
  }).join('');
}

  function updateDailyRewardUI() {
    const state = getRewardState();
    const currentDay = Math.max(1, Math.min(7, Number(state.streakDay) || 1));
    const claimedToday = hasClaimedToday(state);
    const rewardAmount = getCurrentRewardAmount(state);

    if (dailyRewardGrid) {
      dailyRewardGrid.innerHTML = buildRewardGrid(state);
    }

    if (dailyRewardCoins && typeof window.getCoins === 'function') {
      dailyRewardCoins.textContent = formatRewardCoins(window.getCoins());
    }

    if (dailyRewardInfo) {
      if (claimedToday) {
        dailyRewardInfo.textContent =
          'Kamu sudah klaim hadiah hari ke-' + currentDay + ' hari ini. Besok lanjut ke hadiah berikutnya.';
      } else {
        dailyRewardInfo.textContent =
          'Hari ini kamu bisa klaim hadiah hari ke-' + currentDay + ' sebesar ' + formatRewardCoins(rewardAmount) + ' koin.';
      }
    }

    if (claimDailyRewardBtn) {
      claimDailyRewardBtn.disabled = claimedToday;
      claimDailyRewardBtn.textContent = claimedToday ? 'Sudah Diklaim Hari Ini' : 'Klaim Hari Ini';
    }
  }

  function openDailyRewardModal() {
    updateDailyRewardUI();
    if (dailyRewardModal) {
      dailyRewardModal.classList.add('open');
    }
  }

  function closeDailyRewardModal() {
    if (dailyRewardModal) {
      dailyRewardModal.classList.remove('open');
    }
  }

  function closeDailyRewardToastModal() {
    if (dailyRewardToastModal) {
      dailyRewardToastModal.classList.remove('open');
    }
  }

  function claimTodayReward() {
    const state = getRewardState();

    if (hasClaimedToday(state)) {
      updateDailyRewardUI();
      return;
    }

    const rewardAmount = getCurrentRewardAmount(state);

    if (typeof window.addCoins === 'function') {
      window.addCoins(rewardAmount);
    }

    const updatedState = {
      streakDay: getNextStreakDay(state.streakDay),
      lastClaimDate: getTodayKey(),
      cycleCount: Number(state.cycleCount || 0) + 1
    };

    saveRewardState(updatedState);
    updateDailyRewardUI();

    closeDailyRewardModal();

    if (dailyRewardToastText) {
      dailyRewardToastText.textContent =
        'Selamat, Anda telah mendapatkan koin senilai ' + formatRewardCoins(rewardAmount) + ' 🎉';
    }

    if (dailyRewardToastModal) {
      dailyRewardToastModal.classList.add('open');
    }

    if (typeof window.updateCoinUI === 'function') {
      window.updateCoinUI();
    }
  }

  if (openDailyRewardBtn) {
    openDailyRewardBtn.addEventListener('click', function () {
      openDailyRewardModal();
    });
  }

  if (closeDailyRewardBtn) {
    closeDailyRewardBtn.addEventListener('click', function () {
      closeDailyRewardModal();
    });
  }

  if (claimDailyRewardBtn) {
    claimDailyRewardBtn.addEventListener('click', function () {
      claimTodayReward();
    });
  }

  if (closeDailyRewardToastBtn) {
    closeDailyRewardToastBtn.addEventListener('click', function () {
      closeDailyRewardToastModal();
    });
  }

  if (dailyRewardModal) {
    dailyRewardModal.addEventListener('click', function (event) {
      if (event.target === dailyRewardModal) {
        closeDailyRewardModal();
      }
    });
  }

  if (dailyRewardToastModal) {
    dailyRewardToastModal.addEventListener('click', function (event) {
      if (event.target === dailyRewardToastModal) {
        closeDailyRewardToastModal();
      }
    });
  }

  updateDailyRewardUI();
});

