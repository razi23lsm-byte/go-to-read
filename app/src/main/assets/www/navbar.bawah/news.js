document.addEventListener('DOMContentLoaded', function () {
  injectNewsScreen();

  const navNewsBtn = document.getElementById('navNewsBtn');
  const navHomeBtn = document.getElementById('navHomeBtn');
  const navGlobalBtn = document.getElementById('navGlobalBtn');

  const homeScreen = document.getElementById('homeScreen');
  const newsScreen = document.getElementById('newsScreen');
  const globalScreen = document.getElementById('globalScreen');

  const newsFeed = document.getElementById('newsFeed');
  const newsFeedView = document.getElementById('newsFeedView');
  const newsDetailView = document.getElementById('newsDetailView');

  const newsDetailBackBtn = document.getElementById('newsDetailBackBtn');
  const newsDetailMiniTitle = document.getElementById('newsDetailMiniTitle');
  const newsStatusChip = document.getElementById('newsStatusChip');
  const newsReadModeBtn = document.getElementById('newsReadModeBtn');
  const newsDetailBody = document.getElementById('newsDetailBody');
  const newsDetailPager = document.getElementById('newsDetailPager');
  const prevNewsPageBtn = document.getElementById('prevNewsPageBtn');
  const nextNewsPageBtn = document.getElementById('nextNewsPageBtn');
  const newsPageIndicator = document.getElementById('newsPageIndicator');
  const newsReferenceContent = document.getElementById('newsReferenceContent');
  const newsRelatedList = document.getElementById('newsRelatedList');

  const newsReadChoiceModal = document.getElementById('newsReadChoiceModal');
  const closeNewsReadChoiceBtn = document.getElementById('closeNewsReadChoiceBtn');
  const chooseSummaryReadBtn = document.getElementById('chooseSummaryReadBtn');
  const chooseFullReadBtn = document.getElementById('chooseFullReadBtn');
  const newsReadChoiceTitle = document.getElementById('newsReadChoiceTitle');
  const newsReadChoiceCoinText = document.getElementById('newsReadChoiceCoinText');
  const newsReadChoiceCurrentCoins = document.getElementById('newsReadChoiceCurrentCoins');

  const newsPaymentConfirmModal = document.getElementById('newsPaymentConfirmModal');
  const newsPaymentConfirmTitle = document.getElementById('newsPaymentConfirmTitle');
  const newsPaymentConfirmText = document.getElementById('newsPaymentConfirmText');
  const newsPaymentCurrentCoins = document.getElementById('newsPaymentCurrentCoins');
  const newsPaymentConfirmError = document.getElementById('newsPaymentConfirmError');
  const confirmNewsPayBtn = document.getElementById('confirmNewsPayBtn');
  const cancelNewsPayBtn = document.getElementById('cancelNewsPayBtn');

  let activeArticleId = '';
let activeArticleMode = 'summary';
let activePageIndex = 0;
let pendingArticleId = '';
let dailyNewsData = [];
let activeNewsCategory = 'semua';
  
  const DEFAULT_NEWS_READ_COST = 3200;

  function injectNewsScreen() {
    const appShell = document.querySelector('.app-shell');
    if (!appShell || document.getElementById('newsScreen')) return;

    const newsHTML = `
      <section id="newsScreen" class="news-screen">
        <div class="news-scroll">
          <div id="newsFeedView" class="news-feed-view active">
            
  <div class="news-header">
  <div class="refresh-section-head">
    <div>
      <span class="news-eyebrow">Berita harian</span>
      <h2 class="news-title">Ringkasan berita penting hari ini</h2>
        </div>

    <button
      type="button"
      class="refresh-icon-btn"
      onclick="window.NewsRefreshController && window.NewsRefreshController.refreshNewsList()"
      aria-label="Refresh daftar berita"
      title="Refresh daftar berita"
    >
      ↻
    </button>
  </div>

  <div class="news-category-scroll" id="newsCategoryScroll">
  <button class="news-chip active" type="button" data-news-category="semua">Semua</button>
  <button class="news-chip" type="button" data-news-category="internasional">Internasional</button>
  <button class="news-chip" type="button" data-news-category="nasional">Nasional</button>
  <button class="news-chip" type="button" data-news-category="islam">Islam</button>
  <button class="news-chip" type="button" data-news-category="politik">Politik</button>
  <button class="news-chip" type="button" data-news-category="sejarah">Sejarah</button>
  <button class="news-chip" type="button" data-news-category="timur-tengah">Timur Tengah</button>
  <button class="news-chip" type="button" data-news-category="teknologi">Teknologi</button>
  <button class="news-chip" type="button" data-news-category="olahraga">Olahraga</button>
  <button class="news-chip" type="button" data-news-category="sains">Sains</button>
  <button class="news-chip" type="button" data-news-category="umum">Umum</button>
</div>
</div>

    
            <div id="newsFeed"></div>
          </div>

          <div id="newsDetailView" class="news-detail-view">
            <div class="news-detail-topbar">
              <button id="newsDetailBackBtn" class="news-detail-back-btn" type="button">← Kembali</button>
              <div id="newsDetailMiniTitle" class="news-detail-mini-title">Detail berita</div>
            </div>

            <div class="news-detail-chips">
              <div id="newsStatusChip" class="news-status-chip">Umum</div>
              <button id="newsReadModeBtn" class="news-read-mode-btn" type="button">Baca Semua</button>
            </div>

            <div id="newsDetailBody" class="news-detail-body"></div>

            <div id="newsDetailPager" class="news-inline-pager">
              <button type="button" id="prevNewsPageBtn" class="news-inline-page-btn">&lt;</button>
              <div id="newsPageIndicator" class="news-inline-page-label">Halaman 1 dari 1</div>
              <button type="button" id="nextNewsPageBtn" class="news-inline-page-btn">&gt;</button>
            </div>

            <div class="news-detail-card">
              <div class="news-detail-card-title">Klik Referensi</div>
              <div id="newsReferenceContent" class="news-detail-card-content">-</div>
            </div>

            <div class="news-detail-card">
  <div class="refresh-section-head">
    <div class="news-detail-card-title">Berita Lainnya</div>

    <button
      type="button"
      class="refresh-icon-btn"
      onclick="window.NewsRefreshController && window.NewsRefreshController.refreshRelatedNews()"
      aria-label="Refresh berita lainnya"
      title="Refresh berita lainnya"
    >
      ↻
    </button>
  </div>

  <div id="newsRelatedList" class="news-related-list">
    <div class="news-related-empty">Belum ada rekomendasi berita lainnya.</div>
  </div>
</div>
    
          </div>
        </div>

        <nav class="bottom-nav home-nav">
          <button class="nav-item" id="newsNavHomeBtn" type="button">
            <span>⌂</span><small>Beranda</small>
          </button>

          <button class="nav-item" id="newsNavGlobalBtn" type="button">
            <span>🌐</span><small>Global</small>
          </button>

          <button class="nav-item active" id="newsNavNewsBtn" type="button">
            <span>📰</span><small>Berita Harian</small>
          </button>
        </nav>
      </section>

      <div class="modal" id="newsReadChoiceModal">
        <div class="modal-sheet">
          <div class="content-card">
            <h3 id="newsReadChoiceTitle">Pilih Mode Baca</h3>
            <p id="newsReadChoiceCoinText">Baca Semua membutuhkan 3200 poin</p>

            <div style="
              background:#fff7ed;
              border:1px solid #fed7aa;
              color:#9a3412;
              border-radius:16px;
              padding:12px 14px;
              margin-bottom:14px;
              font-size:14px;
              line-height:1.6;
            ">
              <div><strong>Saldo kamu:</strong> <span id="newsReadChoiceCurrentCoins">0</span> poin</div>
            </div>

            <button id="chooseSummaryReadBtn" class="secondary-btn full-btn" type="button">
              Baca Ringkasan
            </button>

            <button id="chooseFullReadBtn" class="primary-btn full-btn" type="button">
              Baca Semua
            </button>

            <button id="closeNewsReadChoiceBtn" class="secondary-btn full-btn" type="button">
              Tutup
            </button>
          </div>
        </div>
      </div>

      <div class="modal" id="newsPaymentConfirmModal">
        <div class="modal-sheet">
          <div class="content-card">
            <h3 id="newsPaymentConfirmTitle">Konfirmasi Pembayaran</h3>
            <p id="newsPaymentConfirmText">
              Apakah kamu yakin ingin membayar 3200 poin untuk membuka Baca Semua?
            </p>

            <div style="
              background:#f9fafb;
              border:1px solid #e5e7eb;
              color:#111827;
              border-radius:16px;
              padding:12px 14px;
              margin-bottom:16px;
              font-size:14px;
              line-height:1.7;
            ">
              <div><strong>Saldo saat ini:</strong> <span id="newsPaymentCurrentCoins">0</span> poin</div>
            </div>

            <div id="newsPaymentConfirmError" style="
              display:none;
              margin-bottom:14px;
              background:#fef2f2;
              color:#b91c1c;
              border:1px solid #fecaca;
              border-radius:14px;
              padding:12px;
              font-size:14px;
              line-height:1.6;
            "></div>

            <button id="confirmNewsPayBtn" class="primary-btn full-btn" type="button">
              Ya, Buka Baca Semua
            </button>

            <button id="cancelNewsPayBtn" class="secondary-btn full-btn" type="button">
              Tidak
            </button>
          </div>
        </div>
      </div>
    `;

    appShell.insertAdjacentHTML('beforeend', newsHTML);
  }

  function formatTimeAgo(timestamp) {
    if (!timestamp || typeof timestamp.toDate !== 'function') return 'Baru saja';

    const now = new Date();
    const date = timestamp.toDate();
    const diffInSeconds = Math.floor((now - date) / 1000);

    if (diffInSeconds < 60) return 'Baru saja';
    if (diffInSeconds < 3600) return Math.floor(diffInSeconds / 60) + ' menit lalu';
    if (diffInSeconds < 86400) return Math.floor(diffInSeconds / 3600) + ' jam lalu';
    if (diffInSeconds < 604800) return Math.floor(diffInSeconds / 86400) + ' hari lalu';
    if (diffInSeconds < 2592000) return Math.floor(diffInSeconds / 604800) + ' minggu lalu';

    return Math.floor(diffInSeconds / 2592000) + ' bulan lalu';
  }

function isPremiumUser() {
  return typeof window.isPremiumActive === 'function' && window.isPremiumActive();
}

  async function loadNewsFromFirestore() {
  const CACHE_KEY = 'cache_news_items';
  const CACHE_MAX_AGE = 5 * 60 * 1000; // 5 menit

  try {
    const cached = window.getCache ? window.getCache(CACHE_KEY, CACHE_MAX_AGE) : null;

    if (Array.isArray(cached) && cached.length) {
      dailyNewsData = cached;
      renderNewsFeed(dailyNewsData);
    }

    if (!window.db || typeof window.db.collection !== 'function') {
      console.error('Firestore belum siap');
      if (!Array.isArray(cached) || !cached.length) {
        renderNewsFeed([]);
      }
      return;
    }

    const snapshot = await window.db
      .collection('news_items')
      .orderBy('uploadedAt', 'desc')
      .get();

    dailyNewsData = snapshot.docs.map(function (doc, index) {
      const data = doc.data() || {};
      const pages = Array.isArray(data.pages) ? data.pages : [];

      return {
        id: doc.id,
        featured: index === 0,
        title: data.title || 'Tanpa judul',
        category: data.category || 'umum',
        status: data.status || data.category || 'Umum',
        excerpt: data.listDescription || data.summaryText || data.summary || '',
        source: data.referenceName || 'Sumber tidak diketahui',
        time: formatTimeAgo(data.uploadedAt),
        uploadedAt: data.uploadedAt || null,
        image: data.homeImageUrl || data.globalImageUrl || data.imageUrl || '',
        url: data.referenceUrl || data.referenceLink || '',
        summaryText: data.summaryText || data.summary || '',
        pages: pages,
        coinPrice: Number(data.coinPrice || DEFAULT_NEWS_READ_COST)
      };
    });

    if (window.saveCache) {
      window.saveCache(CACHE_KEY, dailyNewsData);
    }

    renderNewsFeed(dailyNewsData);
  } catch (error) {
    console.error('Gagal memuat berita dari Firestore:', error);

    const cached = window.getCache ? window.getCache('cache_news_items', 24 * 60 * 60 * 1000) : null;
    if (Array.isArray(cached) && cached.length) {
      dailyNewsData = cached;
      renderNewsFeed(dailyNewsData);
      return;
    }

    renderNewsFeed([]);
  }
}
  
  function normalizeNewsCategory(value) {
  return String(value || '')
    .toLowerCase()
    .trim();
}

function getFilteredNewsItems(items) {
  const allItems = Array.isArray(items) ? items : [];

  if (activeNewsCategory === 'semua') {
    return allItems;
  }

  return allItems.filter(function (item) {
    return normalizeNewsCategory(item.category) === activeNewsCategory;
  });
}

function updateNewsCategoryChips() {
  const chips = document.querySelectorAll('.news-chip');

  chips.forEach(function (chip) {
    const chipCategory = chip.getAttribute('data-news-category') || '';
    chip.classList.toggle('active', chipCategory === activeNewsCategory);
  });
}
  
  function renderNewsFeed(items) {
  if (!newsFeed) return;

  const filteredItems = getFilteredNewsItems(items);
  updateNewsCategoryChips();

  if (!Array.isArray(filteredItems) || filteredItems.length === 0) {
    newsFeed.innerHTML = '<div class="news-empty-box">Belum ada berita untuk kategori ini.</div>';
    return;
  }

  const featured = filteredItems.find(function (item) {
    return item.featured;
  }) || filteredItems[0];

  const rest = filteredItems.filter(function (item) {
    return String(item.id) !== String(featured.id);
  });

  newsFeed.innerHTML = `
    ${createFeaturedArticle(featured)}
    <div class="news-list">${rest.map(createListArticle).join('')}</div>
  `;
}

  function createFeaturedArticle(item) {
    const imageSrc = item.image ? escapeHtml(item.image) : '';

    return `
      <article class="news-featured-card" data-id="${escapeHtml(item.id)}">
        <img class="news-featured-image" src="${imageSrc}" alt="${escapeHtml(item.title)}">
        <div class="news-featured-body">
          <div class="news-source-row">
            <span>${escapeHtml(item.source)}</span>
            <span>•</span>
            <span>${escapeHtml(item.time)}</span>
          </div>
          <h3 class="news-card-title">${escapeHtml(item.title)}</h3>
          <p class="news-card-excerpt">${escapeHtml(item.excerpt)}</p>
        </div>
      </article>
    `;
  }

  function createListArticle(item) {
    const imageSrc = item.image ? escapeHtml(item.image) : '';

    return `
      <article class="news-list-card" data-id="${escapeHtml(item.id)}" tabindex="0">
        <img class="news-list-thumb" src="${imageSrc}" alt="${escapeHtml(item.title)}">
        <div class="news-list-body">
          <h4 class="news-list-title">${escapeHtml(item.title)}</h4>
          <div class="news-list-meta">${escapeHtml(item.source)} • ${escapeHtml(item.time)}</div>
        </div>
      </article>
    `;
  }

  function setActiveNav(target) {
    const homeButtons = [
      document.getElementById('navHomeBtn'),
      document.getElementById('globalHomeMirrorBtn'),
      document.getElementById('newsNavHomeBtn')
    ];

    const globalButtons = [
      document.getElementById('navGlobalBtn'),
      document.getElementById('globalNavGlobalBtn'),
      document.getElementById('newsNavGlobalBtn')
    ];

    const newsButtons = [
      document.getElementById('navNewsBtn'),
      document.getElementById('globalNavNewsBtn'),
      document.getElementById('newsNavNewsBtn')
    ];

    homeButtons.forEach(function (btn) {
      if (btn) btn.classList.toggle('active', target === 'home');
    });

    globalButtons.forEach(function (btn) {
      if (btn) btn.classList.toggle('active', target === 'global');
    });

    newsButtons.forEach(function (btn) {
      if (btn) btn.classList.toggle('active', target === 'news');
    });
  }

  function openHomeScreen() {
    if (homeScreen) homeScreen.classList.add('active');
    if (globalScreen) globalScreen.classList.remove('active');
    if (newsScreen) newsScreen.classList.remove('active');

    closeReadChoiceModal();
    closeNewsPaymentConfirmModal();
    showNewsFeed();
    setActiveNav('home');
  }

  function openGlobalScreen() {
    if (homeScreen) homeScreen.classList.remove('active');
    if (globalScreen) globalScreen.classList.add('active');
    if (newsScreen) newsScreen.classList.remove('active');

    closeReadChoiceModal();
    closeNewsPaymentConfirmModal();
    showNewsFeed();
    setActiveNav('global');
  }

  function openNewsScreen() {
    if (homeScreen) homeScreen.classList.remove('active');
    if (globalScreen) globalScreen.classList.remove('active');
    if (newsScreen) newsScreen.classList.add('active');

    setActiveNav('news');
  }

  function showNewsFeed() {
    if (newsFeedView) newsFeedView.classList.add('active');
    if (newsDetailView) newsDetailView.classList.remove('active');

    activeArticleId = '';
    activeArticleMode = 'summary';
    activePageIndex = 0;
  }

  function showNewsDetail() {
    if (newsFeedView) newsFeedView.classList.remove('active');
    if (newsDetailView) newsDetailView.classList.add('active');

    const scroller = document.querySelector('#newsScreen .news-scroll');
    if (scroller) {
      scroller.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }

  function scrollNewsDetailToTop() {
    const scroller = document.querySelector('#newsScreen .news-scroll');
    if (scroller && typeof scroller.scrollTo === 'function') {
      scroller.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }

  function getArticleById(articleId) {
    return dailyNewsData.find(function (item) {
      return String(item.id) === String(articleId);
    });
  }

  function getNewsReadCost(article) {
    return Number(article && article.coinPrice ? article.coinPrice : DEFAULT_NEWS_READ_COST);
  }

  function getFormattedCoins(value) {
    if (typeof window.formatCoins === 'function') {
      return window.formatCoins(value);
    }

    return String(value || 0);
  }

  function refreshReadChoiceCoinInfo(article) {
    if (!article) return;

    if (newsReadChoiceCoinText) {
      newsReadChoiceCoinText.textContent =
        'Baca Semua membutuhkan ' + getFormattedCoins(getNewsReadCost(article)) + ' poin';
    }

    if (newsReadChoiceCurrentCoins && typeof window.getCoins === 'function') {
      newsReadChoiceCurrentCoins.textContent = getFormattedCoins(window.getCoins());
    } else if (newsReadChoiceCurrentCoins) {
      newsReadChoiceCurrentCoins.textContent = '0';
    }
  }

  function openReadChoiceModal(articleId) {
  const article = getArticleById(articleId);
  if (!article) return;

  pendingArticleId = articleId;

  if (isPremiumUser()) {
    openDetail(articleId, 'full');
    return;
  }

  if (newsReadChoiceTitle) {
    newsReadChoiceTitle.textContent = article.title || 'Pilih Mode Baca';
  }

  refreshReadChoiceCoinInfo(article);

  if (newsReadChoiceModal) {
    newsReadChoiceModal.classList.add('open');
  }
}

  function closeReadChoiceModal() {
    if (newsReadChoiceModal) {
      newsReadChoiceModal.classList.remove('open');
    }
  }

  function openNewsPaymentConfirmModal(articleId) {
  const article = getArticleById(articleId);
  if (!article) return;

  if (isPremiumUser()) {
    openDetail(articleId, 'full');
    return;
  }

  const cost = getNewsReadCost(article);

  if (newsPaymentConfirmTitle) {
    newsPaymentConfirmTitle.textContent = 'Konfirmasi Pembayaran';
  }

  if (newsPaymentConfirmText) {
    newsPaymentConfirmText.textContent =
      'Apakah kamu yakin ingin membayar ' + getFormattedCoins(cost) + ' poin untuk membuka Baca Semua?';
  }

  if (newsPaymentCurrentCoins && typeof window.getCoins === 'function') {
    newsPaymentCurrentCoins.textContent = getFormattedCoins(window.getCoins());
  } else if (newsPaymentCurrentCoins) {
    newsPaymentCurrentCoins.textContent = '0';
  }

  if (newsPaymentConfirmError) {
    newsPaymentConfirmError.style.display = 'none';
    newsPaymentConfirmError.textContent = '';
  }

  if (newsPaymentConfirmModal) {
    newsPaymentConfirmModal.classList.add('open');
  }
}

function closeNewsPaymentConfirmModal() {
  if (newsPaymentConfirmModal) {
    newsPaymentConfirmModal.classList.remove('open');
  }

  if (newsPaymentConfirmError) {
    newsPaymentConfirmError.style.display = 'none';
    newsPaymentConfirmError.textContent = '';
  }
}

function confirmNewsReadAllPayment() {
  closeReadChoiceModal();

  if (!pendingArticleId) return;

  const article = getArticleById(pendingArticleId);
  if (!article) return;

  if (isPremiumUser()) {
    openDetail(pendingArticleId, 'full');
    return;
  }

  openNewsPaymentConfirmModal(pendingArticleId);
}

  function proceedPaidNewsReadAll() {
    if (!pendingArticleId) return;

    const article = getArticleById(pendingArticleId);
    if (!article) return;

    const cost = getNewsReadCost(article);

    if (typeof window.hasEnoughCoins !== 'function' || typeof window.spendCoins !== 'function') {
      alert('Sistem poin belum siap.');
      return;
    }

    if (!window.hasEnoughCoins(cost)) {
      if (newsPaymentConfirmError) {
        newsPaymentConfirmError.style.display = 'block';
        newsPaymentConfirmError.textContent = 'Poin kamu belum cukup untuk membuka Baca Semua.';
      }
      return;
    }

    const spendResult = window.spendCoins(cost);

    if (!spendResult || spendResult.success !== true) {
      if (newsPaymentConfirmError) {
        newsPaymentConfirmError.style.display = 'block';
        newsPaymentConfirmError.textContent = 'Gagal memotong poin. Silakan coba lagi.';
      }
      return;
    }

    closeNewsPaymentConfirmModal();
    openDetail(pendingArticleId, 'full');
  }

  function openDetail(articleId, mode) {
    const article = getArticleById(articleId);
    if (!article) return;

    activeArticleId = article.id;
    activeArticleMode = mode || 'summary';
    activePageIndex = 0;

    closeReadChoiceModal();
    closeNewsPaymentConfirmModal();
    showNewsDetail();
    renderDetail();
  }

  function renderArticleHeroBlock(article) {
    const sourceText = (article.source || 'Sumber berita') + ' • ' + (article.time || 'Hari ini');

    return `
      <div class="news-detail-head">
        <h1 class="news-detail-title">${escapeHtml(article.title || 'Judul berita')}</h1>
        <div class="news-detail-source">${escapeHtml(sourceText)}</div>
      </div>

      ${
        article.image
          ? `
            <div class="news-detail-hero">
              <img class="news-detail-hero-image" src="${escapeHtml(article.image)}" alt="${escapeHtml(article.title || 'Berita')}">
            </div>
          `
          : ''
      }
    `;
  }

  function renderArticleSummaryContent(article) {
    return `
      ${renderArticleHeroBlock(article)}
      <div class="news-detail-copy">
        ${formatContent(article.summaryText || article.excerpt || 'Ringkasan belum tersedia.')}
      </div>
    `;
  }

  function renderArticleFullPageContent(article, pageIndex) {
    const pages = Array.isArray(article.pages) ? article.pages : [];
    const page = pages[pageIndex] || {};
    const isFirstPage = pageIndex === 0;

    return `
      ${isFirstPage ? renderArticleHeroBlock(article) : ''}
      <div class="news-detail-copy">
        ${formatContent(page.content || 'Isi lengkap belum tersedia.')}
      </div>
    `;
  }

  function renderDetail() {
    const article = getArticleById(activeArticleId);
    if (!article) return;

    const pages = Array.isArray(article.pages) ? article.pages : [];
    const totalPages = pages.length;

    if (newsDetailMiniTitle) {
      newsDetailMiniTitle.textContent = truncateText(article.title || 'Detail berita', 30);
    }

    if (newsStatusChip) {
      newsStatusChip.textContent = formatLabel(article.status || article.category || 'Umum');
    }

    if (newsReadModeBtn) {
      if (activeArticleMode === 'summary') {
        newsReadModeBtn.textContent = totalPages > 0
          ? 'Baca Semua • ' + getFormattedCoins(getNewsReadCost(article)) + ' poin'
          : 'Ringkasan';
      } else {
        newsReadModeBtn.textContent = 'Ringkasan';
      }

      newsReadModeBtn.classList.toggle('active', activeArticleMode === 'full');
      newsReadModeBtn.disabled = totalPages === 0;
    }

    if (activeArticleMode === 'summary') {
      if (newsDetailBody) {
        newsDetailBody.innerHTML = renderArticleSummaryContent(article);
      }
    } else {
      if (!totalPages) {
        if (newsDetailBody) {
          newsDetailBody.innerHTML = `
            <div class="news-detail-copy">
              <p>Isi lengkap belum tersedia.</p>
            </div>
          `;
        }
      } else {
        if (activePageIndex < 0) activePageIndex = 0;
        if (activePageIndex > totalPages - 1) activePageIndex = totalPages - 1;

        if (newsDetailBody) {
          newsDetailBody.innerHTML = renderArticleFullPageContent(article, activePageIndex);
        }
      }
    }

    if (newsDetailPager) {
      if (activeArticleMode === 'summary') {
        newsDetailPager.style.display = 'none';
      } else {
        if (totalPages > 0) {
          newsDetailPager.style.display = 'flex';
        } else {
          newsDetailPager.style.display = 'none';
        }

        if (totalPages <= 1) {
          if (newsPageIndicator) {
            newsPageIndicator.textContent = 'Halaman 1 dari 1';
          }

          if (prevNewsPageBtn) prevNewsPageBtn.disabled = true;
          if (nextNewsPageBtn) nextNewsPageBtn.disabled = true;
        } else {
          if (newsPageIndicator) {
            newsPageIndicator.textContent = 'Halaman ' + (activePageIndex + 1) + ' dari ' + totalPages;
          }

          if (prevNewsPageBtn) prevNewsPageBtn.disabled = activePageIndex === 0;
          if (nextNewsPageBtn) nextNewsPageBtn.disabled = activePageIndex === totalPages - 1;
        }
      }
    }

    renderReference(article);
    renderRelatedNews(article);
    scrollNewsDetailToTop();
  }

  function renderReference(article) {
    if (!newsReferenceContent) return;

    if (article.url) {
      newsReferenceContent.innerHTML = `
         <a href="${escapeHtml(article.url)}" rel="noopener noreferrer">     
      ${escapeHtml(article.url)}
        </a>
      `;
    } else {
      newsReferenceContent.innerHTML = '<span>-</span>';
    }
  }

  function renderRelatedNews(article) {
    if (!newsRelatedList) return;

    const relatedItems = dailyNewsData
      .filter(function (item) {
        return item.id !== article.id && item.category === article.category;
      })
      .slice(0, 6);

    if (!relatedItems.length) {
      const fallbackItems = dailyNewsData
        .filter(function (item) {
          return item.id !== article.id;
        })
        .slice(0, 6);

      if (!fallbackItems.length) {
        newsRelatedList.innerHTML = '<div class="news-related-empty">Belum ada rekomendasi berita lainnya.</div>';
        return;
      }

      newsRelatedList.innerHTML = buildRelatedItems(fallbackItems);
      return;
    }

    newsRelatedList.innerHTML = buildRelatedItems(relatedItems);
  }

  function buildRelatedItems(items) {
    return items.map(function (item) {
      const imageHtml = item.image
        ? '<img src="' + escapeHtml(item.image) + '" alt="' + escapeHtml(item.title || 'Berita') + '">'
        : '<div class="news-related-placeholder">📰</div>';

      return `
        <button class="news-related-item" type="button" data-related-news="${escapeHtml(item.id)}">
          <div class="news-related-cover">${imageHtml}</div>
          <div class="news-related-body">
            <div class="news-related-title">${escapeHtml(item.title || 'Tanpa Judul')}</div>
            <div class="news-related-excerpt">${escapeHtml(truncateText(item.excerpt || '', 86))}</div>
          </div>
        </button>
      `;
    }).join('');
  }

  function formatContent(text) {
    return String(text || '')
      .split('\n')
      .filter(function (line) {
        return line.trim() !== '';
      })
      .map(function (line) {
        return '<p>' + escapeHtml(line) + '</p>';
      })
      .join('');
  }

  function formatLabel(text) {
    return String(text || 'Umum')
      .replace(/[-_]+/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
      .replace(/\b\w/g, function (char) {
        return char.toUpperCase();
      });
  }

  function truncateText(text, maxLength) {
    const value = String(text || '').trim();
    if (value.length <= maxLength) return value;
    return value.slice(0, maxLength - 1) + '…';
  }

  function goToPrevNewsPage() {
    const article = getArticleById(activeArticleId);
    if (!article) return;

    const totalPages = Array.isArray(article.pages) ? article.pages.length : 0;
    if (totalPages === 0) return;
    if (activeArticleMode !== 'full') return;

    if (activePageIndex > 0) {
      activePageIndex--;
      renderDetail();
    }
  }

  function goToNextNewsPage() {
    const article = getArticleById(activeArticleId);
    if (!article) return;

    const totalPages = Array.isArray(article.pages) ? article.pages.length : 0;
    if (totalPages === 0) return;

    if (activeArticleMode === 'summary') {
      pendingArticleId = activeArticleId;
      openNewsPaymentConfirmModal(activeArticleId);
      return;
    }

    if (activePageIndex < totalPages - 1) {
      activePageIndex++;
      renderDetail();
    }
  }

  document.addEventListener('click', function (event) {
  const newsTrigger = event.target.closest('#navNewsBtn, #globalNavNewsBtn, #newsNavNewsBtn');
  const homeTrigger = event.target.closest('#newsNavHomeBtn');
  const globalTrigger = event.target.closest('#newsNavGlobalBtn');
  const categoryChip = event.target.closest('.news-chip');
  const listCard = event.target.closest('.news-list-card');
  const featuredCard = event.target.closest('.news-featured-card');
  const relatedNewsBtn = event.target.closest('[data-related-news]');
  
    if (newsTrigger) {
      openNewsScreen();
      return;
    }

    if (homeTrigger) {
      openHomeScreen();
      return;
    }

    if (globalTrigger) {
      openGlobalScreen();
      return;
    }

    if (categoryChip) {
  activeNewsCategory = categoryChip.getAttribute('data-news-category') || 'semua';
  renderNewsFeed(dailyNewsData);
  return;
}
    
    if (listCard) {
      openNewsScreen();
      openReadChoiceModal(listCard.getAttribute('data-id'));
      return;
    }

    if (featuredCard) {
      openNewsScreen();
      openReadChoiceModal(featuredCard.getAttribute('data-id'));
      return;
    }

    if (relatedNewsBtn) {
      openNewsScreen();
      openReadChoiceModal(relatedNewsBtn.getAttribute('data-related-news'));
      return;
    }
  });

  document.addEventListener('keydown', function (event) {
    const activeCard = document.activeElement;

    if (event.key === 'Enter' && activeCard && activeCard.classList.contains('news-list-card')) {
      openReadChoiceModal(activeCard.getAttribute('data-id'));
      return;
    }

    if (newsDetailView && newsDetailView.classList.contains('active')) {
      if (event.key === 'ArrowLeft') {
        goToPrevNewsPage();
      }

      if (event.key === 'ArrowRight') {
        goToNextNewsPage();
      }
    }
  });

  if (newsDetailBackBtn) {
    newsDetailBackBtn.addEventListener('click', function () {
      showNewsFeed();
    });
  }

  if (newsReadModeBtn) {
    newsReadModeBtn.addEventListener('click', function () {
      const article = getArticleById(activeArticleId);
      const totalPages = article && Array.isArray(article.pages) ? article.pages.length : 0;

      if (!article || !totalPages) return;

      if (activeArticleMode === 'summary') {
        pendingArticleId = activeArticleId;
        openNewsPaymentConfirmModal(activeArticleId);
      } else {
        activeArticleMode = 'summary';
        activePageIndex = 0;
        renderDetail();
      }
    });
  }

  if (prevNewsPageBtn) {
    prevNewsPageBtn.addEventListener('click', function (event) {
      event.preventDefault();
      event.stopPropagation();
      goToPrevNewsPage();
    });
  }

  if (nextNewsPageBtn) {
    nextNewsPageBtn.addEventListener('click', function (event) {
      event.preventDefault();
      event.stopPropagation();
      goToNextNewsPage();
    });
  }

  if (closeNewsReadChoiceBtn) {
    closeNewsReadChoiceBtn.addEventListener('click', function () {
      closeReadChoiceModal();
      pendingArticleId = '';
    });
  }

  if (chooseSummaryReadBtn) {
    chooseSummaryReadBtn.addEventListener('click', function () {
      if (!pendingArticleId) return;
      openDetail(pendingArticleId, 'summary');
    });
  }

  if (chooseFullReadBtn) {
    chooseFullReadBtn.addEventListener('click', function () {
      if (!pendingArticleId) return;
      confirmNewsReadAllPayment();
    });
  }

  if (newsReadChoiceModal) {
    newsReadChoiceModal.addEventListener('click', function (event) {
      if (event.target === newsReadChoiceModal) {
        closeReadChoiceModal();
        pendingArticleId = '';
      }
    });
  }

  if (confirmNewsPayBtn) {
    confirmNewsPayBtn.addEventListener('click', function () {
      proceedPaidNewsReadAll();
    });
  }

  if (cancelNewsPayBtn) {
    cancelNewsPayBtn.addEventListener('click', function () {
      closeNewsPaymentConfirmModal();
    });
  }

  if (newsPaymentConfirmModal) {
    newsPaymentConfirmModal.addEventListener('click', function (event) {
      if (event.target === newsPaymentConfirmModal) {
        closeNewsPaymentConfirmModal();
      }
    });
  }

  if (navNewsBtn) {
    navNewsBtn.addEventListener('click', openNewsScreen);
  }

  if (navHomeBtn) {
    navHomeBtn.addEventListener('click', function () {
      if (newsScreen && newsScreen.classList.contains('active')) {
        openHomeScreen();
      }
    });
  }

  if (navGlobalBtn) {
    navGlobalBtn.addEventListener('click', function () {
      if (newsScreen && newsScreen.classList.contains('active')) {
        openGlobalScreen();
      }
    });
  }

window.openNewsScreenFromOutside = function (articleId, fromGlobal) {
  openNewsScreen();

  if (isPremiumUser()) {
    openDetail(articleId, 'full');
    return;
  }

  if (fromGlobal) {
    openReadChoiceModal(articleId);
  } else {
    openDetail(articleId, 'summary');
  }
};


  window.handleAndroidBack = function () {
    try {
      const globalDetailModalEl = document.getElementById('globalDetailModal');
      const currentHash = String(window.location.hash || '').trim();

      if (globalDetailModalEl && globalDetailModalEl.classList.contains('open')) {
        globalDetailModalEl.classList.remove('open');
        return true;
      }

      if (newsPaymentConfirmModal && newsPaymentConfirmModal.classList.contains('open')) {
        closeNewsPaymentConfirmModal();
        return true;
      }

      if (newsReadChoiceModal && newsReadChoiceModal.classList.contains('open')) {
        closeReadChoiceModal();
        pendingArticleId = '';
        return true;
      }

      if (currentHash) {
        if (typeof window.closeBookRoute === 'function') {
          window.closeBookRoute();
        } else {
          window.location.hash = '';
        }

        openHomeScreen();
        return true;
      }

      if (newsDetailView && newsDetailView.classList.contains('active')) {
        openHomeScreen();
        return true;
      }

      if (newsScreen && newsScreen.classList.contains('active')) {
        openHomeScreen();
        return true;
      }

      if (globalScreen && globalScreen.classList.contains('active')) {
        openHomeScreen();
        return true;
      }

      return false;
    } catch (error) {
      console.error('Gagal menangani tombol back Android:', error);
      return false;
    }
  };

  window.NewsRefreshBridge = {
    getDailyNewsData: function () {
      return Array.isArray(dailyNewsData) ? dailyNewsData.slice() : [];
    },
    renderNewsFeed: renderNewsFeed,
    getActiveArticleId: function () {
      return activeArticleId;
    },
    getArticleById: getArticleById,
    buildRelatedItems: buildRelatedItems,
    setRelatedListHtml: function (html) {
      if (newsRelatedList) {
        newsRelatedList.innerHTML = html;
      }
    }
  };

  loadNewsFromFirestore();

  function escapeHtml(text) {
    return String(text || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }
});