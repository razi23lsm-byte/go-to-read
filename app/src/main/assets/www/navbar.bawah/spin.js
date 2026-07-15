document.addEventListener('DOMContentLoaded', function () {
  injectSpinModals();

  const coinCountEl = document.getElementById('coinCount');
  const openSpinBtn = document.getElementById('openSpinBtn');

  const spinModal = document.getElementById('spinModal');
  const closeSpinBtn = document.getElementById('closeSpinBtn');
  const spinBtn = document.getElementById('spinBtn');
  const spinResult = document.getElementById('spinResult');

  const rewardConfirmModal = document.getElementById('rewardConfirmModal');
  const confirmRewardYesBtn = document.getElementById('confirmRewardYesBtn');
  const confirmRewardNoBtn = document.getElementById('confirmRewardNoBtn');

  const resultModal = document.getElementById('resultModal');
  const resultText = document.getElementById('resultText');
  const closeResultBtn = document.getElementById('closeResultBtn');

  const spinItems = document.querySelectorAll('.spin-item');

  let currentCoins = getCoins();
let isSpinning = false;
let isWaitingRewardAd = false;
let rewardBackupTimer = null;
let rewardFallbackUsed = false;
let rewardAdShown = false;

  function injectSpinModals() {
    const appShell = document.querySelector('.app-shell');
    if (!appShell) return;

    const modalHTML = `
      <div class="modal" id="spinModal">
        <div class="modal-sheet large-sheet">
          <div class="drag-line"></div>

          <div class="content-card">
            <h4>Spin Koin</h4>
            <p>Tekan tombol spin untuk mendapatkan hadiah koin.</p>

          <div id="spinBoard" class="spin-grid-3x3">
  <div class="spin-box spin-item" data-value="10000">10.000</div>
  <div class="spin-box spin-item" data-value="20000">20.000</div>
  <div class="spin-box spin-item" data-value="50000">50.000</div>

  <div class="spin-box spin-item" data-value="40000">40.000</div>
  <div class="spin-box spin-item center-box" data-value="60000">60.000</div>
  <div class="spin-box spin-item" data-value="70000">70.000</div>

  <div class="spin-box spin-item" data-value="bonus-spin-3">Bonus<br>Spin 3x</div>
  <div class="spin-box spin-item" data-value="80000">80.000</div>
  <div class="spin-box spin-item" data-value="90000">90.000</div>
</div>

            <button class="primary-btn full-btn" id="spinBtn" type="button">Spin</button>
            <button class="secondary-btn full-btn" id="closeSpinBtn" type="button">Tutup</button>

            <div class="read-result" id="spinResult">Hadiah akan muncul di sini.</div>
          </div>
        </div>
      </div>

      <div class="modal center-modal" id="rewardConfirmModal">
        <div class="modal-sheet result-sheet">
          <div class="content-card result-card">
            <h3>🎁 Spin Gratis</h3>
            <p>Untuk mendapatkan spin gratis, kamu harus menonton iklan terlebih dahulu. Lanjut?</p>

            <button class="primary-btn full-btn" id="confirmRewardYesBtn" type="button">
              Ya, Tonton Iklan
            </button>

            <button class="secondary-btn full-btn" id="confirmRewardNoBtn" type="button">
              Tidak
            </button>
          </div>
        </div>
      </div>

      <div class="modal center-modal" id="resultModal">
        <div class="modal-sheet result-sheet">
          <div class="content-card result-card">
            <h3>🎉 Selamat!</h3>
            <p id="resultText">Anda mendapatkan koin</p>

            <button class="primary-btn full-btn" id="closeResultBtn" type="button">
              OK
            </button>
          </div>
        </div>
      </div>
    `;

    appShell.insertAdjacentHTML('beforeend', modalHTML);
  }

  function formatNumber(number) {
    return new Intl.NumberFormat('id-ID').format(number);
  }

  function updateCoinDisplay() {
    if (coinCountEl) {
      coinCountEl.textContent = formatNumber(currentCoins);
    }
    saveCoins(currentCoins);
  }

function clearRewardBackupTimer() {
  if (rewardBackupTimer) {
    clearTimeout(rewardBackupTimer);
    rewardBackupTimer = null;
  }
}

function startRewardBackupTimer() {
  clearRewardBackupTimer();

  rewardFallbackUsed = false;

  rewardBackupTimer = setTimeout(function () {
    if (!isWaitingRewardAd || isSpinning || rewardFallbackUsed) return;

    rewardFallbackUsed = true;
    isWaitingRewardAd = false;

    if (spinResult) {
      spinResult.textContent =
        'Iklan tidak muncul. Sistem backup mengaktifkan spin gratis...';
    }

    startSpinGame();
  }, 9000);
}

function startBackupSpinNow(message) {
  clearRewardBackupTimer();

  if (isSpinning) return;

  rewardFallbackUsed = true;
  isWaitingRewardAd = false;

  if (spinResult) {
    spinResult.textContent =
      message || 'Iklan tidak tersedia. Sistem backup mengaktifkan spin gratis...';
  }

  setTimeout(function () {
    startSpinGame();
  }, 500);
}


  function requestRewardedAdForSpin() {
  if (isSpinning || isWaitingRewardAd) return;

 isWaitingRewardAd = true;
rewardFallbackUsed = false;
rewardAdShown = false;

  if (spinResult) {
    spinResult.textContent = 'Iklan sedang disiapkan...';
  }

  try {
    if (
      window.AndroidRewardBridge &&
      typeof window.AndroidRewardBridge.showRewardedAdForSpin === 'function'
    ) {
      startRewardBackupTimer();
      window.AndroidRewardBridge.showRewardedAdForSpin();
      return;
    }

    startBackupSpinNow('Iklan belum tersedia. Sistem backup mengaktifkan spin gratis...');
  } catch (error) {
    console.error('Gagal memanggil rewarded ad native:', error);
    startBackupSpinNow('Gagal membuka iklan. Sistem backup mengaktifkan spin gratis...');
  }
}

  function clearActiveSpin() {
    spinItems.forEach(function (item) {
      item.classList.remove('active');
    });
  }

const spinOrder = [0, 1, 2, 5, 8, 7, 6, 3, 4];


 function getBonusSpinReward() {
  const bonusRewards = [10000, 15000, 20000];
  const randomIndex = Math.floor(Math.random() * bonusRewards.length);
  return bonusRewards[randomIndex];
}

function runBonusSpinSequence(totalSpin, currentSpin, totalReward) {
  if (currentSpin > totalSpin) {
    currentCoins = getCoins();
currentCoins += totalReward;
updateCoinDisplay();


    if (spinResult) {
      spinResult.textContent =
        'Bonus Spin 3x selesai. Total bonus yang didapat: ' +
        formatNumber(totalReward) +
        ' koin 🎁';
    }

    if (resultText) {
      resultText.textContent =
        'Anda mendapatkan total bonus ' +
        formatNumber(totalReward) +
        ' koin dari Bonus Spin 3x 🎁';
    }

    if (resultModal) {
      resultModal.classList.add('open');
    }

    spinBtn.disabled = false;
    spinBtn.textContent = 'Spin';
    isSpinning = false;
    return;
  }

  if (spinResult) {
    spinResult.textContent =
      'Bonus spin ke-' + currentSpin + ' dari ' + totalSpin + ' sedang berjalan...';
  }

  const reward = getBonusSpinReward();

  setTimeout(function () {
    if (spinResult) {
      spinResult.textContent =
        'Bonus spin ke-' +
        currentSpin +
        ' mendapatkan ' +
        formatNumber(reward) +
        ' koin 🎁';
    }

    runBonusSpinSequence(totalSpin, currentSpin + 1, totalReward + reward);
  }, 900);
}

function startSpinGame() {
  if (!spinBtn || spinItems.length === 0) return;

  currentCoins = getCoins();

  clearRewardBackupTimer();

  isSpinning = true;
  isWaitingRewardAd = false;
  spinBtn.disabled = true;
  spinBtn.textContent = 'Sedang berputar...';

  if (spinResult) {
    spinResult.textContent = 'Spin sedang berjalan...';
  }

  clearActiveSpin();

  const rewardIndex = Math.floor(Math.random() * spinOrder.length);
  const finalGridIndex = spinOrder[rewardIndex];
  const rewardRawValue = spinItems[finalGridIndex].dataset.value;
  const isBonusSpin = rewardRawValue === 'bonus-spin-3';
  const rewardValue = isBonusSpin ? 0 : parseInt(rewardRawValue, 10);

  let step = 0;
  const totalSteps = (spinOrder.length * 4) + rewardIndex;

  function animateSpin() {
    clearActiveSpin();

    const activeIndex = spinOrder[step % spinOrder.length];
    spinItems[activeIndex].classList.add('active');

    if (step < totalSteps) {
      step++;

      let delay = 80;
      if (step > totalSteps - 12) delay = 120;
      if (step > totalSteps - 8) delay = 180;
      if (step > totalSteps - 4) delay = 260;

      setTimeout(animateSpin, delay);
    } else {
      clearActiveSpin();
      spinItems[finalGridIndex].classList.add('active');

      if (isBonusSpin) {
        if (spinResult) {
          spinResult.textContent = 'Anda mendapatkan Bonus Spin 3x 🎁';
        }

        setTimeout(function () {
          runBonusSpinSequence(3, 1, 0);
        }, 600);

        return;
      }

      currentCoins += rewardValue;
      updateCoinDisplay();

      if (spinResult) {
        spinResult.textContent =
          'Selamat, Anda sudah mendapatkan koin ' + formatNumber(rewardValue) + ' 🎉';
      }

      setTimeout(function () {
        if (resultText) {
          resultText.textContent =
            'Anda sudah mendapatkan koin ' + formatNumber(rewardValue) + ' 🎉';
        }

        if (resultModal) {
          resultModal.classList.add('open');
        }

        spinBtn.disabled = false;
        spinBtn.textContent = 'Spin';
        isSpinning = false;
      }, 250);
    }
  }

  animateSpin();
}

window.onSpinRewardShown = function () {
  rewardAdShown = true;
  clearRewardBackupTimer();

  if (spinResult) {
    spinResult.textContent = 'Iklan sedang tampil. Selesaikan iklan untuk mulai spin...';
  }
};

window.onSpinRewardEarned = function () {
  clearRewardBackupTimer();
  isWaitingRewardAd = false;
  rewardAdShown = false;

  if (isSpinning) {
    return;
  }

  if (spinResult) {
    spinResult.textContent = 'Iklan selesai. Spin dimulai...';
  }

  startSpinGame();
};

window.onSpinRewardClosed = function () {
  clearRewardBackupTimer();

  if (isSpinning) return;

  if (rewardAdShown) {
    isWaitingRewardAd = false;
    rewardAdShown = false;

    if (spinResult) {
      spinResult.textContent = 'Iklan ditutup sebelum selesai. Spin dibatalkan.';
    }

    return;
  }

  startBackupSpinNow('Iklan tidak tampil. Anda tetap bisa spin gratis...');
};


window.onSpinRewardFailed = function (message) {
  clearRewardBackupTimer();

  if (isSpinning) return;

  startBackupSpinNow(message || 'Iklan gagal dimuat. anda tetap bisa spin gratis...');
};


  updateCoinDisplay();

  if (openSpinBtn) {
    openSpinBtn.addEventListener('click', function () {
      if (spinModal) {
        spinModal.classList.add('open');
      }
    });
  }

  if (closeSpinBtn) {
    closeSpinBtn.addEventListener('click', function () {
      if (!isSpinning && !isWaitingRewardAd && spinModal) {
        spinModal.classList.remove('open');
      }
    });
  }

  if (spinModal) {
    spinModal.addEventListener('click', function (e) {
      if (e.target === spinModal && !isSpinning && !isWaitingRewardAd) {
        spinModal.classList.remove('open');
      }
    });
  }

  if (spinBtn) {
  spinBtn.addEventListener('click', function () {
    if (isSpinning || isWaitingRewardAd) return;

    const premiumActive =
      typeof window.isPremiumActive === 'function' &&
      window.isPremiumActive();

    // Premium: langsung spin tanpa iklan
    if (premiumActive) {
      if (spinResult) {
        spinResult.textContent = 'Mode premium aktif. Spin dimulai tanpa iklan...';
      }
      startSpinGame();
      return;
    }

    if (rewardConfirmModal) {
      rewardConfirmModal.classList.add('open');
    }
  });
}

  if (confirmRewardYesBtn) {
    confirmRewardYesBtn.addEventListener('click', function () {
      if (rewardConfirmModal) {
        rewardConfirmModal.classList.remove('open');
      }
      requestRewardedAdForSpin();
    });
  }

  if (confirmRewardNoBtn) {
    confirmRewardNoBtn.addEventListener('click', function () {
      if (rewardConfirmModal) {
        rewardConfirmModal.classList.remove('open');
      }

      if (spinResult) {
        spinResult.textContent = 'Spin dibatalkan.';
      }
    });
  }

  if (rewardConfirmModal) {
    rewardConfirmModal.addEventListener('click', function (e) {
      if (e.target === rewardConfirmModal && !isWaitingRewardAd) {
        rewardConfirmModal.classList.remove('open');
      }
    });
  }

  if (closeResultBtn) {
    closeResultBtn.addEventListener('click', function () {
      if (resultModal) {
        resultModal.classList.remove('open');
      }
    });
  }

  if (resultModal) {
    resultModal.addEventListener('click', function (e) {
      if (e.target === resultModal) {
        resultModal.classList.remove('open');
      }
    });
  }
});