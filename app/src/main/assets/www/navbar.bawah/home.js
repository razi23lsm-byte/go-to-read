document.addEventListener('DOMContentLoaded', function () {
  const bannerSlider = document.getElementById('bannerSlider');
  const bannerSlides = document.querySelectorAll('.banner-slide');
  const bannerDots = document.getElementById('bannerDots');

  let currentBanner = getCurrentBanner();
  let bannerInterval = null;
  let startX = 0;
  let endX = 0;

  function createDots() {
    if (!bannerDots) return;

    bannerDots.innerHTML = '';

    bannerSlides.forEach(function (_, index) {
      const dot = document.createElement('span');
      dot.className = 'banner-dot';
      dot.addEventListener('click', function () {
        currentBanner = index;
        showBanner(currentBanner);
        restartBannerAutoSlide();
      });
      bannerDots.appendChild(dot);
    });
  }

  function updateDots(index) {
    const dots = document.querySelectorAll('.banner-dot');
    dots.forEach(function (dot, i) {
      dot.classList.toggle('active', i === index);
    });
  }

  function showBanner(index) {
    bannerSlides.forEach(function (slide, i) {
      slide.classList.toggle('active', i === index);
    });

    updateDots(index);
    saveCurrentBanner(index);
  }

  function nextBanner() {
    currentBanner++;
    if (currentBanner >= bannerSlides.length) {
      currentBanner = 0;
    }
    showBanner(currentBanner);
  }

  function prevBanner() {
    currentBanner--;
    if (currentBanner < 0) {
      currentBanner = bannerSlides.length - 1;
    }
    showBanner(currentBanner);
  }

  function startBannerAutoSlide() {
    if (bannerSlides.length <= 1) return;

    if (bannerInterval) {
      clearInterval(bannerInterval);
    }

    bannerInterval = setInterval(function () {
      nextBanner();
    }, 7000); // 10 detik
  }

  function restartBannerAutoSlide() {
    if (bannerInterval) {
      clearInterval(bannerInterval);
    }
    startBannerAutoSlide();
  }

  function openWhatsAppAdmin() {
  const url = "https://wa.me/000000000000?text=Assalamualaikum%20Admin%2C%20izin%20bertanya%20tentang%20kelas%20online%20dan%20pembuatan%20website.%20Apa%20saja%20persyaratannya%20ya%3F";
  window.location.href = url;
}

function bindBannerClicks() {
  const waBanners = document.querySelectorAll('[data-wa-banner="true"]');

  waBanners.forEach(function (banner) {
    banner.addEventListener('click', function (e) {
      e.preventDefault();
      e.stopPropagation();
      openWhatsAppAdmin();
    });
  });
}

function initSwipe() {
  if (!bannerSlider) return;

  let isSwiping = false;

  bannerSlider.addEventListener('touchstart', function (e) {
    startX = e.touches[0].clientX;
    endX = startX;
    isSwiping = false;
  }, { passive: true });

  bannerSlider.addEventListener('touchmove', function (e) {
    endX = e.touches[0].clientX;

    if (Math.abs(startX - endX) > 10) {
      isSwiping = true;
    }
  }, { passive: true });

  bannerSlider.addEventListener('touchend', function () {
    const diff = startX - endX;

    if (isSwiping && Math.abs(diff) > 40) {
      if (diff > 0) {
        nextBanner();
      } else {
        prevBanner();
      }
      restartBannerAutoSlide();
    }

    startX = 0;
    endX = 0;
    isSwiping = false;
  });
}

  function initBanner() {
  if (bannerSlides.length === 0) return;

  if (currentBanner >= bannerSlides.length) {
    currentBanner = 0;
  }

  createDots();
  showBanner(currentBanner);
  startBannerAutoSlide();
  initSwipe();
  bindBannerClicks();
}

  initBanner();
});
