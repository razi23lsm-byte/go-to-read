(function () {
  let cachedNewsHookItems = [];

  const NEWS_HOOK_MAX_ITEMS = 12;
  const NEWS_HOOK_MAX_AGE_DAYS = 2;

  function escapeHtml(value) {
    return String(value || '')
      .replaceAll('&', '&amp;')
      .replaceAll('<', '&lt;')
      .replaceAll('>', '&gt;')
      .replaceAll('"', '&quot;')
      .replaceAll("'", '&#039;');
  }

  function shuffleArray(items) {
    const cloned = Array.isArray(items) ? items.slice() : [];

    for (let i = cloned.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      const temp = cloned[i];
      cloned[i] = cloned[j];
      cloned[j] = temp;
    }

    return cloned;
  }

  function normalizeCategoryLabel(category) {
    return String(category || 'Berita')
      .replace(/[-_]+/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
      .replace(/\b\w/g, function (char) {
        return char.toUpperCase();
      });
  }

  async function waitForDb(maxAttempts) {
    const totalAttempts = typeof maxAttempts === 'number' ? maxAttempts : 30;

    for (let attempt = 0; attempt < totalAttempts; attempt += 1) {
      if (window.db && typeof window.db.collection === 'function') {
        return window.db;
      }
      await new Promise(function (resolve) {
        setTimeout(resolve, 350);
      });
    }

    throw new Error('Firestore belum siap.');
  }

  function normalizeDate(rawValue) {
    if (!rawValue) return null;

    if (typeof rawValue.toDate === 'function') {
      const dateFromTimestamp = rawValue.toDate();
      return Number.isNaN(dateFromTimestamp.getTime()) ? null : dateFromTimestamp;
    }

    if (rawValue instanceof Date) {
      return Number.isNaN(rawValue.getTime()) ? null : rawValue;
    }

    if (typeof rawValue === 'number') {
      const dateFromNumber = new Date(rawValue);
      return Number.isNaN(dateFromNumber.getTime()) ? null : dateFromNumber;
    }

    if (typeof rawValue === 'string') {
      const dateFromString = new Date(rawValue);
      return Number.isNaN(dateFromString.getTime()) ? null : dateFromString;
    }

    if (rawValue.seconds && typeof rawValue.seconds === 'number') {
      const dateFromSeconds = new Date(rawValue.seconds * 1000);
      return Number.isNaN(dateFromSeconds.getTime()) ? null : dateFromSeconds;
    }

    return null;
  }

  function isWithinLastDays(dateValue, maxDays) {
    if (!(dateValue instanceof Date) || Number.isNaN(dateValue.getTime())) {
      return false;
    }

    const now = Date.now();
    const diffMs = now - dateValue.getTime();
    const maxAgeMs = maxDays * 24 * 60 * 60 * 1000;

    return diffMs >= 0 && diffMs <= maxAgeMs;
  }

  async function fetchNewsHookItems() {
    const db = await waitForDb();

    const snapshot = await db
      .collection('news_items')
      .orderBy('uploadedAt', 'desc')
      .limit(30)
      .get();

    const collected = snapshot.docs.map(function (doc) {
      const data = doc.data() || {};
      const uploadedDate = normalizeDate(data.uploadedAt);

      return {
        id: doc.id,
        title: data.title || 'Tanpa judul',
        image: data.homeImageUrl || data.globalImageUrl || data.imageUrl || 'Gambar/Scrool.png',
        status: normalizeCategoryLabel(data.status || data.category || 'Berita'),
        meta: data.referenceName || 'Sumber tidak diketahui',
        createdAt: uploadedDate ? uploadedDate.getTime() : 0
      };
    }).filter(function (item) {
      return isWithinLastDays(new Date(item.createdAt), NEWS_HOOK_MAX_AGE_DAYS);
    });

    const randomized = shuffleArray(collected);

    return randomized
      .sort(function (a, b) {
        return (b.createdAt || 0) - (a.createdAt || 0);
      })
      .slice(0, NEWS_HOOK_MAX_ITEMS);
  }

  function openNewsHookItem(button) {
    const newsId = button.dataset.newsId || '';
    if (!newsId) return;

    if (typeof window.openNewsScreenFromOutside === 'function') {
      window.openNewsScreenFromOutside(newsId, true);
    }
  }

  function buildNewsHookCard(item) {
    return `
      <button
        class="home-hook-item"
        type="button"
        data-news-id="${escapeHtml(item.id)}"
      >
        <div class="home-hook-thumb-wrap">
          <img class="home-hook-thumb" src="${escapeHtml(item.image)}" alt="${escapeHtml(item.title)}">
          <span class="home-hook-badge">${escapeHtml(item.status)}</span>
        </div>
        <div class="home-hook-copy">
          <h3>${escapeHtml(item.title)}</h3>
          <div class="home-hook-meta">${escapeHtml(item.meta)}</div>
        </div>
      </button>
    `;
  }

  function renderNewsHookItems(items) {
    const track = document.getElementById('homeNewsHookTrack');
    const empty = document.getElementById('homeNewsHookEmpty');

    if (!track) return;

    if (!Array.isArray(items) || !items.length) {
      track.innerHTML = '';
      if (empty) {
        empty.style.display = 'block';
        empty.textContent = 'Belum ada berita untuk 2 hari terakhir.';
      }
      return;
    }

    if (empty) {
      empty.style.display = 'none';
      empty.textContent = '';
    }

    track.innerHTML = items.map(buildNewsHookCard).join('');

    Array.from(track.querySelectorAll('.home-hook-item')).forEach(function (button) {
      button.addEventListener('click', function () {
        openNewsHookItem(button);
      });
    });
  }

  function bindSeeAllNewsButton() {
    const seeAllBtn = document.getElementById('seeAllNewsHooksBtn');
    if (!seeAllBtn || seeAllBtn.dataset.bound === 'true') return;

    seeAllBtn.dataset.bound = 'true';
    seeAllBtn.addEventListener('click', function () {
      const navNewsBtn = document.getElementById('navNewsBtn');
      if (navNewsBtn) {
        navNewsBtn.click();
      }
    });
  }

  async function initHomeNewsHookSection() {
    const section = document.getElementById('homeNewsHookSection');
    const empty = document.getElementById('homeNewsHookEmpty');

    if (!section) return;

    try {
      section.classList.add('is-loading');

      if (empty) {
        empty.style.display = 'block';
        empty.textContent = 'Memuat berita terbaru...';
      }

      cachedNewsHookItems = await fetchNewsHookItems();
      renderNewsHookItems(cachedNewsHookItems);
      bindSeeAllNewsButton();
    } catch (error) {
      if (empty) {
        empty.style.display = 'block';
        empty.textContent = 'Belum ada berita untuk 2 hari terakhir.';
      }
      console.error('Gagal memuat home news hooks:', error);
    } finally {
      section.classList.remove('is-loading');
    }
  }

  window.HomeNewsHookBridge = {
    init: initHomeNewsHookSection
  };

  document.addEventListener('DOMContentLoaded', initHomeNewsHookSection);
})();