document.addEventListener('DOMContentLoaded', function () {
  injectGlobalScreen();

  const navHomeBtn = document.getElementById('navHomeBtn');
  const navGlobalBtn = document.getElementById('navGlobalBtn');
  const homeScreen = document.getElementById('homeScreen');
  const globalScreen = document.getElementById('globalScreen');
  const globalFeedWrap = document.getElementById('globalFeedWrap');

  const globalDetailModal = document.getElementById('globalDetailModal');
  const globalDetailTitle = document.getElementById('globalDetailTitle');
  const globalDetailDescription = document.getElementById('globalDetailDescription');
  const closeGlobalDetailBtn = document.getElementById('closeGlobalDetailBtn');

  let globalFeedData = [];

  function injectGlobalScreen() {
    const appShell = document.querySelector('.app-shell');
    if (!appShell || document.getElementById('globalScreen')) return;

    const globalHTML = `
      <section id="globalScreen" class="global-screen">
        <div class="global-feed-wrap" id="globalFeedWrap"></div>

        <nav class="bottom-nav home-nav">
          <button class="nav-item" id="globalHomeMirrorBtn" type="button">
            <span>⌂</span><small>Beranda</small>
          </button>

          <button class="nav-item active" id="globalNavGlobalBtn" type="button">
            <span>🌐</span><small>Global</small>
          </button>

          <button class="nav-item" id="globalNavNewsBtn" type="button">
            <span>📰</span><small>Berita Harian</small>
          </button>
        </nav>
      </section>

      <div class="modal global-detail-modal" id="globalDetailModal">
        <div class="modal-sheet global-detail-sheet">
          <div class="content-card global-detail-card">
            <h3 id="globalDetailTitle">Judul konten</h3>
            <p id="globalDetailDescription">Deskripsi lengkap konten akan tampil di sini.</p>
            <button class="primary-btn full-btn global-detail-close-btn" id="closeGlobalDetailBtn" type="button">
              Tutup
            </button>
          </div>
        </div>
      </div>
    `;

    appShell.insertAdjacentHTML('beforeend', globalHTML);
  }

  function escapeHtml(text) {
    return String(text || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }

  function getSafeMillis(timestampValue) {
    if (!timestampValue) return 0;

    if (typeof timestampValue.toMillis === 'function') {
      return timestampValue.toMillis();
    }

    if (typeof timestampValue === 'number') {
      return timestampValue;
    }

    return 0;
  }

  function renderMedia(item) {
    const mediaUrl = escapeHtml(item.mediaUrl || '');

    if (item.mediaType === 'video') {
      return `
        <video src="${mediaUrl}" muted autoplay loop playsinline></video>
      `;
    }

    return `
      <img src="${mediaUrl}" alt="${escapeHtml(item.title || 'Global Feed')}">
    `;
  }

  function createFeedItemHTML(item) {
    return `
      <article class="global-feed-item" data-id="${escapeHtml(item.id)}" data-type="${escapeHtml(item.itemType || '')}">
        <div class="global-media">
          ${renderMedia(item)}
        </div>

       <div class="global-right-actions">
  <button
    class="global-action-btn global-refresh-btn"
    type="button"
    data-action="refresh-global"
    aria-label="Refresh global"
    title="Refresh global"
  >
    <div>↻</div>
    <strong></strong>
  </button>

  <button class="global-action-btn" type="button" data-action="read" data-id="${escapeHtml(item.id)}">
    <div>📖</div>
    <strong>${escapeHtml(item.reads || '0')}</strong>
  </button>
</div>

        <div class="global-bottom-info">
          <h3 class="global-title">${escapeHtml(item.title || 'Judul konten')}</h3>
          <div class="global-caption-preview">${escapeHtml(item.caption || '')}</div>
          <button class="global-read-more-btn" type="button" data-action="detail" data-id="${escapeHtml(item.id)}">
            ... Lihat lengkapnya
          </button>
        </div>
      </article>
    `;
  }

  function renderGlobalFeed(feedData) {
    if (!globalFeedWrap) return;

    if (!Array.isArray(feedData) || feedData.length === 0) {
      globalFeedWrap.innerHTML = `
        <article class="global-feed-item">
          <div class="global-media"></div>
          <div class="global-overlay"></div>

          <div class="global-bottom-info">
            <h3 class="global-title">Belum ada konten global</h3>
            <div class="global-caption-preview">Nanti konten dari backend atau upload user akan tampil di sini.</div>
            <button class="global-read-more-btn" type="button" disabled>
              ... Lihat lengkapnya
            </button>
          </div>
        </article>
      `;
      return;
    }

    globalFeedWrap.innerHTML = feedData.map(createFeedItemHTML).join('');
  }

  async function loadGlobalFeedFromBackend() {
    try {
      if (!window.db) {
        console.error('Firestore belum siap');
        renderGlobalFeed([]);
        return;
      }

      const [booksSnapshot, newsSnapshot] = await Promise.all([
        window.db.collection('books').orderBy('createdAt', 'desc').limit(10).get(),
        window.db.collection('news_items').orderBy('uploadedAt', 'desc').limit(10).get()
      ]);

      const booksData = booksSnapshot.docs.map(function (doc) {
        const data = doc.data() || {};

        return {
          id: doc.id,
          itemType: 'book',
          mediaType: 'image',
          mediaUrl: data.globalImageUrl || data.homeImageUrl || '',
          title: data.title || 'Tanpa Judul',
          caption: data.listDescription || data.content_summary || data.summaryText || '',
          description: data.description || data.listDescription || data.content_summary || data.summaryText || '',
          username: '@admin',
          category: data.category || '',
          likes: String(data.likes || '0'),
          comments: String(data.comments || '0'),
          shares: String(data.shares || '0'),
          reads: String(data.reads || '0'),
          searchText: data.title || '',
          createdAtValue: getSafeMillis(data.createdAt)
        };
      });

      const newsData = newsSnapshot.docs.map(function (doc) {
        const data = doc.data() || {};

        return {
          id: doc.id,
          itemType: 'news',
          mediaType: 'image',
          mediaUrl: data.globalImageUrl || data.homeImageUrl || data.imageUrl || '',
          title: data.title || 'Tanpa Judul',
          caption: data.listDescription || data.summaryText || data.summary || '',
          description: data.description || data.listDescription || data.summaryText || data.summary || '',
          username: '@admin',
          category: data.category || '',
          likes: String(data.likes || '0'),
          comments: String(data.comments || '0'),
          shares: String(data.shares || '0'),
          reads: String(data.reads || '0'),
          searchText: data.title || '',
          createdAtValue: getSafeMillis(data.uploadedAt)
        };
      });

      globalFeedData = booksData
        .concat(newsData)
        .sort(function (a, b) {
          return (b.createdAtValue || 0) - (a.createdAtValue || 0);
        });

      window.globalFeedDataShared = globalFeedData;

      renderGlobalFeed(globalFeedData);

      if (window.GlobalShare && typeof window.GlobalShare.openItemFromHash === 'function') {
        window.GlobalShare.openItemFromHash();
      } else {
        openFromHashDirectly();
      }
    } catch (error) {
      console.error('Gagal ambil data Firestore:', error);
      renderGlobalFeed([]);
    }
  }

  function openGlobalScreen() {
    const globalHomeMirrorBtn = document.getElementById('globalHomeMirrorBtn');
    const globalNavGlobalBtn = document.getElementById('globalNavGlobalBtn');

    if (homeScreen) {
      homeScreen.classList.remove('active');
    }

    if (globalScreen) {
      globalScreen.classList.add('active');
    }

    if (navHomeBtn) {
      navHomeBtn.classList.remove('active');
    }

    if (navGlobalBtn) {
      navGlobalBtn.classList.add('active');
    }

    if (globalHomeMirrorBtn) {
      globalHomeMirrorBtn.classList.remove('active');
    }

    if (globalNavGlobalBtn) {
      globalNavGlobalBtn.classList.add('active');
    }
  }

  function openHomeScreen() {
    const globalHomeMirrorBtn = document.getElementById('globalHomeMirrorBtn');
    const globalNavGlobalBtn = document.getElementById('globalNavGlobalBtn');

    if (globalDetailModal) {
      globalDetailModal.classList.remove('open');
    }

    if (globalScreen) {
      globalScreen.classList.remove('active');
    }

    if (homeScreen) {
      homeScreen.classList.add('active');
    }

    if (navHomeBtn) {
      navHomeBtn.classList.add('active');
    }

    if (navGlobalBtn) {
      navGlobalBtn.classList.remove('active');
    }

    if (globalHomeMirrorBtn) {
      globalHomeMirrorBtn.classList.add('active');
    }

    if (globalNavGlobalBtn) {
      globalNavGlobalBtn.classList.remove('active');
    }
  }

  function openGlobalDetail(itemId) {
    const selectedItem = globalFeedData.find(function (item) {
      return String(item.id) === String(itemId);
    });

    if (!selectedItem) return;

    if (globalDetailTitle) {
      globalDetailTitle.textContent = selectedItem.title || 'Judul konten';
    }

    if (globalDetailDescription) {
      globalDetailDescription.textContent =
        selectedItem.description ||
        selectedItem.caption ||
        'Deskripsi lengkap belum tersedia.';
    }

    if (globalDetailModal) {
      globalDetailModal.classList.add('open');
    }
  }

  function closeGlobalDetail() {
    if (globalDetailModal) {
      globalDetailModal.classList.remove('open');
    }
  }

  function openNewsFromGlobalWithChooser(articleId) {
    if (typeof window.openNewsScreenFromOutside === 'function') {
      window.openNewsScreenFromOutside(articleId, true);
      return;
    }

    if (typeof window.openNewsDetail === 'function') {
      window.openNewsDetail(articleId);
      return;
    }

    if (typeof window.showNewsDetail === 'function') {
      window.showNewsDetail(articleId);
      return;
    }

    const newsBtn = document.getElementById('navNewsBtn');
    if (newsBtn) {
      newsBtn.click();
    }
  }

  function openBookFromGlobalWithChooser(categoryKey, bookId) {
    if (typeof window.chooseReadModeFromGlobal === 'function') {
      window.chooseReadModeFromGlobal(categoryKey, bookId);
      return;
    }

    if (typeof window.openBookDetail === 'function') {
      window.openBookDetail(bookId);
      return;
    }

    if (typeof window.showBookDetail === 'function') {
      window.showBookDetail(bookId);
      return;
    }

    if (typeof window.chooseReadMode === 'function') {
      window.chooseReadMode(
        encodeURIComponent(categoryKey || ''),
        encodeURIComponent(bookId || '')
      );
    }
  }

  function openFromHashDirectly() {
    const hash = window.location.hash || '';

    if (!hash) return;

    if (hash.indexOf('#book-') === 0) {
      const id = decodeURIComponent(hash.replace('#book-', ''));
      const selectedItem = globalFeedData.find(function (item) {
        return String(item.id) === String(id) && item.itemType === 'book';
      });

      if (!selectedItem) return;

      openGlobalScreen();
      openBookFromGlobalWithChooser(selectedItem.category, id);
      return;
    }

    if (hash.indexOf('#news-') === 0) {
      const id = decodeURIComponent(hash.replace('#news-', ''));
      const selectedItem = globalFeedData.find(function (item) {
        return String(item.id) === String(id) && item.itemType === 'news';
      });

      if (!selectedItem) return;

      openGlobalScreen();
      openNewsFromGlobalWithChooser(id);
    }
  }

  if (navGlobalBtn) {
    navGlobalBtn.addEventListener('click', function () {
      openGlobalScreen();
    });
  }

  if (navHomeBtn) {
    navHomeBtn.addEventListener('click', function () {
      openHomeScreen();
    });
  }

  document.addEventListener('click', function (e) {
    const globalHomeMirrorBtn = e.target.closest('#globalHomeMirrorBtn');
    const globalNavGlobalBtn = e.target.closest('#globalNavGlobalBtn');
    const globalNavNewsBtn = e.target.closest('#globalNavNewsBtn');
    const actionButton = e.target.closest('.global-action-btn');
    const readMoreButton = e.target.closest('.global-read-more-btn');

    if (globalHomeMirrorBtn) {
      openHomeScreen();
      return;
    }

    if (globalNavGlobalBtn) {
      openGlobalScreen();
      return;
    }

    if (globalNavNewsBtn) {
      const newsBtn = document.getElementById('navNewsBtn');

      if (newsBtn) {
        newsBtn.click();
      } else if (
        typeof window.openNewsScreenFromOutside === 'function' &&
        globalFeedData.length
      ) {
        const firstNews = globalFeedData.find(function (item) {
          return item.itemType === 'news';
        });

        if (firstNews) {
          window.openNewsScreenFromOutside(firstNews.id, true);
        }
      }

      return;
    }

    if (actionButton) {
      const action = actionButton.dataset.action;
      const id = actionButton.dataset.id;

      if (action === 'refresh-global') {
        if (window.GlobalRefreshController && typeof window.GlobalRefreshController.refreshGlobalFeed === 'function') {
          window.GlobalRefreshController.refreshGlobalFeed();
        }
        return;
      }
      
      if (action === 'read') {
        const selectedItem = globalFeedData.find(function (item) {
          return String(item.id) === String(id);
        });

        if (!selectedItem) return;

        if (selectedItem.itemType === 'news') {
          openNewsFromGlobalWithChooser(id);
          return;
        }

        if (selectedItem.itemType === 'book') {
          openBookFromGlobalWithChooser(selectedItem.category, id);
          return;
        }

        return;
      }
      
      console.log('Action:', action, 'ID:', id);
      return;
    }

    if (readMoreButton && !readMoreButton.disabled) {
      e.preventDefault();
      e.stopPropagation();

      const itemId = readMoreButton.dataset.id;
      openGlobalDetail(itemId);
      return;
    }
  });

  if (closeGlobalDetailBtn) {
    closeGlobalDetailBtn.addEventListener('click', function () {
      closeGlobalDetail();
    });
  }

  if (globalDetailModal) {
    globalDetailModal.addEventListener('click', function (e) {
      if (e.target === globalDetailModal) {
        closeGlobalDetail();
      }
    });
  }

  window.openNewsFromGlobal = function (articleId) {
    openNewsFromGlobalWithChooser(articleId);
  };

  window.GlobalRefreshBridge = {
    getGlobalFeedData: function () {
      return Array.isArray(globalFeedData) ? globalFeedData.slice() : [];
    },
    renderGlobalFeed: renderGlobalFeed
  };
  
  window.addEventListener('hashchange', function () {
    if (window.GlobalShare && typeof window.GlobalShare.openItemFromHash === 'function') {
      window.GlobalShare.openItemFromHash();
      return;
    }

    openFromHashDirectly();
  });

  loadGlobalFeedFromBackend();
});
