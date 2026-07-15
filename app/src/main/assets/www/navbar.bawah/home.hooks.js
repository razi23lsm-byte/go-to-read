(function () {
  let cachedHookItems = [];

  const hookCategories = [
  'sejarah',
  'kisah-cerita',
  'agama-spiritual',
  'akhir-zaman',
  'alam-akhirat',
  'motivasi',
  'ilmu-pengetahuan',
  'kehidupan-sosial',
  'terjemahan-kitab'
];

  const HOOK_MAX_ITEMS = 12;
  const HOOK_MAX_AGE_DAYS = 2;

  const HOOK_CACHE_KEY = 'home_hook_items_cache_v1';
  const HOOK_CACHE_MAX_AGE_MS = 15 * 60 * 1000; // 15 menit
  const DB_WAIT_DELAY_MS = 50;
  const DB_WAIT_MAX_ATTEMPTS = 40;

  function escapeHtml(value) {
    return String(value || '')
      .replaceAll('&', '&amp;')
      .replaceAll('<', '&lt;')
      .replaceAll('>', '&gt;')
      .replaceAll('"', '&quot;')
      .replaceAll("'", '&#039;');
  }

  function formatCategoryTitle(categoryKey) {
    const manualMap = {
  'sejarah': 'Sejarah',
  'kisah-cerita': 'Kisah & Cerita',
  'agama-spiritual': 'Agama & Spiritual',
  'akhir-zaman': 'Akhir Zaman',
  'alam-akhirat': 'Alam Akhirat',
  'motivasi': 'Motivasi & Pengembangan Diri',
  'ilmu-pengetahuan': 'Ilmu & Pengetahuan',
  'kehidupan-sosial': 'Kehidupan & Sosial',
  'terjemahan-kitab': 'Terjemahan Kitab'
};
    if (manualMap[categoryKey]) return manualMap[categoryKey];

    return String(categoryKey || '')
      .replaceAll('-', ' ')
      .replace(/\b\w/g, function (char) {
        return char.toUpperCase();
      });
  }

  function delay(ms) {
    return new Promise(function (resolve) {
      setTimeout(resolve, ms);
    });
  }

  async function waitForDb(maxAttempts) {
    const totalAttempts = typeof maxAttempts === 'number' ? maxAttempts : DB_WAIT_MAX_ATTEMPTS;

    for (let attempt = 0; attempt < totalAttempts; attempt += 1) {
      if (window.db && typeof window.db.collection === 'function') {
        return window.db;
      }
      await delay(DB_WAIT_DELAY_MS);
    }

    throw new Error('Firestore belum siap.');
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

  function pickBookDate(data) {
    if (!data || typeof data !== 'object') return null;

    return normalizeDate(
      data.createdAt ||
      data.publishedAt ||
      data.updatedAt ||
      data.timestamp ||
      data.created_at ||
      data.date ||
      null
    );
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

  function normalizeHookItem(rawItem) {
    if (!rawItem || typeof rawItem !== 'object') return null;

    return {
      id: String(rawItem.id || ''),
      title: rawItem.title || 'Tanpa Judul',
      category: rawItem.category || '',
      image: rawItem.image || 'Gambar/Scrool.png',
      description: rawItem.description || '',
      status: rawItem.status || 'Terbaru',
      createdAt: Number(rawItem.createdAt || 0)
    };
  }

  function sanitizeHookItems(items) {
    if (!Array.isArray(items)) return [];

    return items
      .map(normalizeHookItem)
      .filter(function (item) {
        return item && item.id && item.category;
      })
      .slice(0, HOOK_MAX_ITEMS);
  }

  function saveHookCache(items) {
    try {
      const safeItems = sanitizeHookItems(items);
      localStorage.setItem(HOOK_CACHE_KEY, JSON.stringify({
        savedAt: Date.now(),
        items: safeItems
      }));
    } catch (error) {
      console.warn('Gagal menyimpan cache home hooks:', error);
    }
  }

  function readHookCache(maxAgeMs) {
    try {
      const raw = localStorage.getItem(HOOK_CACHE_KEY);
      if (!raw) return [];

      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object') return [];

      const savedAt = Number(parsed.savedAt || 0);
      if (!savedAt) return [];

      const ageMs = Date.now() - savedAt;
      if (ageMs < 0 || ageMs > maxAgeMs) {
        return [];
      }

      return sanitizeHookItems(parsed.items);
    } catch (error) {
      console.warn('Gagal membaca cache home hooks:', error);
      return [];
    }
  }

  function sortAndTrimHookItems(items) {
    return shuffleArray(items)
      .sort(function (a, b) {
        return (b.createdAt || 0) - (a.createdAt || 0);
      })
      .slice(0, HOOK_MAX_ITEMS);
  }

  async function fetchHomeHookItems() {
    const db = await waitForDb();
    const collected = [];
    const usedIds = new Set();

    for (const categoryKey of hookCategories) {
      const snapshot = await db
        .collection('books')
        .where('category', '==', categoryKey)
        .limit(10)
        .get();

      snapshot.docs.forEach(function (doc) {
        if (usedIds.has(doc.id)) return;

        const data = doc.data() || {};
        const isPremium = data.isPremium === true;
        if (isPremium) return;
        const bookDate = pickBookDate(data);

        if (!isWithinLastDays(bookDate, HOOK_MAX_AGE_DAYS)) {
          return;
        }

        collected.push({
          id: doc.id,
          title: data.title || formatCategoryTitle(categoryKey),
          category: data.category || categoryKey,
          image: data.homeImageUrl || data.globalImageUrl || 'Gambar/Scrool.png',
          description: data.listDescription || data.description || data.summaryText || '',
          status: data.status || 'Terbaru',
          createdAt: bookDate ? bookDate.getTime() : 0
        });

        usedIds.add(doc.id);
      });
    }

    return sortAndTrimHookItems(collected);
  }

  function openHookItem(button) {
    const categoryKey = button.dataset.category || '';
    const bookId = button.dataset.bookId || '';

    if (!categoryKey || !bookId) return;

    if (typeof window.chooseReadModeFromGlobal === 'function') {
      window.chooseReadModeFromGlobal(categoryKey, bookId);
      return;
    }

    window.location.hash = 'reader/' + encodeURIComponent(categoryKey) + '/' + encodeURIComponent(bookId) + '/summary';
  }

  function buildHookCard(item) {
    return `
      <button
        class="home-hook-item"
        type="button"
        data-book-id="${escapeHtml(item.id)}"
        data-category="${escapeHtml(item.category)}"
      >
        <div class="home-hook-thumb-wrap">
          <img
            class="home-hook-thumb"
            src="${escapeHtml(item.image)}"
            alt="${escapeHtml(item.title)}"
            loading="lazy"
            decoding="async"
          >
          <span class="home-hook-badge">${escapeHtml(item.status)}</span>
        </div>
        <div class="home-hook-copy">
          <h3>${escapeHtml(item.title)}</h3>
          <div class="home-hook-meta">${escapeHtml(formatCategoryTitle(item.category))}</div>
        </div>
      </button>
    `;
  }

  function renderHomeHookItems(items) {
    const track = document.getElementById('homeHookTrack');
    const empty = document.getElementById('homeHookEmpty');

    if (!track) return;

    if (!Array.isArray(items) || !items.length) {
      track.innerHTML = '';
      if (empty) {
        empty.style.display = 'block';
        empty.textContent = 'Belum ada bacaan terbaru dalam 2 hari terakhir.';
      }
      return;
    }

    if (empty) empty.style.display = 'none';

    track.innerHTML = items.map(buildHookCard).join('');

    Array.from(track.querySelectorAll('.home-hook-item')).forEach(function (button) {
      button.addEventListener('click', function () {
        openHookItem(button);
      });
    });
  }

  function bindSeeAllButton() {
    const seeAllBtn = document.getElementById('seeAllHooksBtn');
    if (!seeAllBtn || seeAllBtn.dataset.bound === 'true') return;

    seeAllBtn.dataset.bound = 'true';
    seeAllBtn.addEventListener('click', function () {
      const firstBooksSection = document.querySelector('.books-card');
      if (firstBooksSection) {
        firstBooksSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    });
  }

  async function refreshHomeHookItemsInBackground() {
    try {
      const freshItems = await fetchHomeHookItems();
      cachedHookItems = freshItems;
      saveHookCache(freshItems);
      renderHomeHookItems(freshItems);
    } catch (error) {
      console.error('Gagal refresh home hooks:', error);
    }
  }

  async function initHomeHookSection() {
    const section = document.getElementById('homeHookSection');
    const empty = document.getElementById('homeHookEmpty');

    if (!section) return;

    bindSeeAllButton();

    try {
      section.classList.add('is-loading');

      const cachedItems = readHookCache(HOOK_CACHE_MAX_AGE_MS);

      if (cachedItems.length) {
        cachedHookItems = cachedItems;
        renderHomeHookItems(cachedItems);
        section.classList.remove('is-loading');

        refreshHomeHookItemsInBackground();
        return;
      }

      const freshItems = await fetchHomeHookItems();
      cachedHookItems = freshItems;
      saveHookCache(freshItems);
      renderHomeHookItems(freshItems);
    } catch (error) {
      if (cachedHookItems.length) {
        renderHomeHookItems(cachedHookItems);
      } else if (empty) {
        empty.style.display = 'block';
        empty.textContent = 'Rekomendasi belum tersedia. Coba lagi sebentar ya.';
      }

      console.error('Gagal memuat home hooks:', error);
    } finally {
      section.classList.remove('is-loading');
    }
  }

  window.HomeHookBridge = {
    init: initHomeHookSection,
    refresh: refreshHomeHookItemsInBackground,
    clearCache: function () {
      try {
        localStorage.removeItem(HOOK_CACHE_KEY);
      } catch (error) {
        console.warn('Gagal menghapus cache home hooks:', error);
      }
    }
  };

  document.addEventListener('DOMContentLoaded', initHomeHookSection);
})();