(function () {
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

  function escapeHtml(text) {
    return String(text || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }

  function showRefreshSpin(buttonEl) {
    if (!buttonEl) return;
    buttonEl.classList.add('is-refreshing');
  }

  function hideRefreshSpin(buttonEl) {
    if (!buttonEl) return;
    buttonEl.classList.remove('is-refreshing');
  }

  function findTriggerButton(scopeName) {
    return document.querySelector('[data-refresh-scope="' + scopeName + '"]');
  }

  function findTriggerButtonByAction(actionName) {
    return document.querySelector('[data-action="' + actionName + '"]');
  }

  function buildBookListHtml(items, categoryKey) {
    if (!Array.isArray(items) || !items.length) {
      return '<div class="book-empty-state">Belum ada daftar buku untuk kategori ini.</div>';
    }

    const coverGetter =
      window.BookRefreshBridge && typeof window.BookRefreshBridge.getBookCover === 'function'
        ? window.BookRefreshBridge.getBookCover
        : function (book) {
            return book && book.homeImageUrl ? book.homeImageUrl : '';
          };

    const textGetter =
      window.BookRefreshBridge && typeof window.BookRefreshBridge.getBookListText === 'function'
        ? window.BookRefreshBridge.getBookListText
        : function (book) {
            return book && book.description ? book.description : 'Deskripsi belum tersedia.';
          };

    return items
      .map(function (book) {
        const cover = coverGetter(book);
        const listText = textGetter(book);

        return `
          <button
            class="books-list-item"
            type="button"
            onclick="chooseReadMode('${encodeURIComponent(categoryKey)}','${encodeURIComponent(book.id)}')"
          >
            <div class="books-list-cover">
              ${
                cover
                  ? `<img src="${escapeHtml(cover)}" alt="${escapeHtml(book.title || 'Cover Buku')}">`
                  : `<div class="books-cover-placeholder">📚</div>`
              }
            </div>

            <div class="books-list-content">
              <h3>${escapeHtml(book.title || 'Tanpa Judul')}</h3>
              <p>${escapeHtml(listText || '')}</p>
              <span class="books-list-badge">${escapeHtml(book.status || 'Umum')}</span>
            </div>
          </button>
        `;
      })
      .join('');
  }

  function buildBookRecommendationHtml(items, categoryKey) {
    if (!Array.isArray(items) || !items.length) {
      return `
        <div style="
          font-size:14px;
          line-height:1.7;
          color:#6b7280;
        ">
          Belum ada rekomendasi cerita lainnya.
        </div>
      `;
    }

    const textGetter =
      window.BookRefreshBridge && typeof window.BookRefreshBridge.getBookListText === 'function'
        ? window.BookRefreshBridge.getBookListText
        : function (book) {
            return book && book.description ? book.description : 'Deskripsi belum tersedia.';
          };

    return `
      <div style="
        width:100%;
        overflow:hidden;
        position:relative;
      ">
        <div id="readerRecommendationTrack" style="
          display:flex;
          gap:12px;
          transition:transform 0.55s ease;
          will-change:transform;
        ">
          ${items
            .map(function (item) {
              return `
                <button
                  class="reader-recommendation-item"
                  type="button"
                  onclick="chooseReadMode('${encodeURIComponent(item.category || categoryKey)}','${encodeURIComponent(item.id)}')"
                  style="
                    min-width:220px;
                    max-width:220px;
                    flex:0 0 220px;
                    border:none;
                    background:#ffffff;
                    border-radius:16px;
                    overflow:hidden;
                    text-align:left;
                    cursor:pointer;
                    padding:0;
                    box-shadow:0 6px 18px rgba(0,0,0,0.08);
                  "
                >
                  <div style="
                    width:100%;
                    height:130px;
                    overflow:hidden;
                    background:#e5e7eb;
                  ">
                    ${
                      item.homeImageUrl
                        ? `<img src="${escapeHtml(item.homeImageUrl)}" alt="${escapeHtml(item.title || 'Cerita')}" style="width:100%;height:100%;object-fit:cover;display:block;">`
                        : `<div style="width:100%;height:100%;display:flex;align-items:center;justify-content:center;font-size:32px;">📚</div>`
                    }
                  </div>

                  <div style="padding:12px;">
                    <div style="
                      font-size:14px;
                      font-weight:700;
                      color:#111827;
                      line-height:1.5;
                      margin-bottom:6px;
                    ">
                      ${escapeHtml(item.title || 'Tanpa Judul')}
                    </div>

                    <div style="
                      font-size:12px;
                      line-height:1.6;
                      color:#6b7280;
                    ">
                      ${escapeHtml(textGetter(item) || '')}
                    </div>
                  </div>
                </button>
              `;
            })
            .join('')}
        </div>
      </div>
    `;
  }

  window.BookRefreshController = {
    refreshBookList: async function (categoryKeyEncoded) {
      const buttonEl = findTriggerButton('book-list');
      showRefreshSpin(buttonEl);

      try {
        if (!window.BookRefreshBridge || typeof window.BookRefreshBridge.fetchBooksByCategory !== 'function') {
          return;
        }

        const categoryKey = decodeURIComponent(categoryKeyEncoded || '');
        const response = await window.BookRefreshBridge.fetchBooksByCategory(categoryKey);
        const books = Array.isArray(response && response.books) ? response.books : [];
        const shuffledBooks = shuffleArray(books);

        const listWrap = document.querySelector('.books-list-wrap');
        if (!listWrap) return;

        listWrap.innerHTML = buildBookListHtml(shuffledBooks, categoryKey);
      } catch (error) {
        console.error('Gagal refresh daftar buku:', error);
      } finally {
        hideRefreshSpin(buttonEl);
      }
    },

    refreshBookRecommendations: async function (categoryKeyEncoded, bookIdEncoded) {
      const buttonEl = findTriggerButton('book-related');
      showRefreshSpin(buttonEl);

      try {
        if (!window.BookRefreshBridge || typeof window.BookRefreshBridge.fetchRandomRecommendations !== 'function') {
          return;
        }

        const categoryKey = decodeURIComponent(categoryKeyEncoded || '');
        const bookId = decodeURIComponent(bookIdEncoded || '');

        const recommendations = await window.BookRefreshBridge.fetchRandomRecommendations(bookId, categoryKey);
        const box = document.querySelector('.reader-recommendation-box');
        if (!box) return;

        const targetBlock = box.querySelector('#readerRecommendationTrack')
          ? box.querySelector('#readerRecommendationTrack').parentElement
          : box.querySelector('.reader-recommendation-empty-target');

        if (window.BookRefreshBridge.stopReaderRecommendationSlider) {
          window.BookRefreshBridge.stopReaderRecommendationSlider();
        }

        const contentTarget =
          targetBlock ||
          box.querySelector('div[style*="overflow:hidden"]') ||
          box;

        if (!contentTarget) return;

        if (contentTarget === box) {
          const oldContent = box.querySelector('.reader-recommendation-dynamic');
          if (oldContent) {
            oldContent.innerHTML = buildBookRecommendationHtml(recommendations, categoryKey);
          } else {
            const dynamicWrap = document.createElement('div');
            dynamicWrap.className = 'reader-recommendation-dynamic';
            dynamicWrap.innerHTML = buildBookRecommendationHtml(recommendations, categoryKey);
            box.appendChild(dynamicWrap);
          }
        } else {
          contentTarget.outerHTML = buildBookRecommendationHtml(recommendations, categoryKey);
        }

        if (window.BookRefreshBridge.initReaderRecommendationSlider) {
          setTimeout(function () {
            window.BookRefreshBridge.initReaderRecommendationSlider();
          }, 80);
        }
      } catch (error) {
        console.error('Gagal refresh rekomendasi buku:', error);
      } finally {
        hideRefreshSpin(buttonEl);
      }
    }
  };

  window.NewsRefreshController = {
    refreshNewsList: function () {
      const buttonEl = findTriggerButton('news-list');
      showRefreshSpin(buttonEl);

      try {
        if (!window.NewsRefreshBridge) return;
        if (typeof window.NewsRefreshBridge.getDailyNewsData !== 'function') return;
        if (typeof window.NewsRefreshBridge.renderNewsFeed !== 'function') return;

        const originalItems = window.NewsRefreshBridge.getDailyNewsData();
        const shuffledItems = shuffleArray(originalItems).map(function (item, index) {
          const cloned = Object.assign({}, item);
          cloned.featured = index === 0;
          return cloned;
        });

        window.NewsRefreshBridge.renderNewsFeed(shuffledItems);
      } catch (error) {
        console.error('Gagal refresh daftar berita:', error);
      } finally {
        hideRefreshSpin(buttonEl);
      }
    },

    refreshRelatedNews: function () {
      const buttonEl = findTriggerButton('news-related');
      showRefreshSpin(buttonEl);

      try {
        if (!window.NewsRefreshBridge) return;

        const allNews =
          typeof window.NewsRefreshBridge.getDailyNewsData === 'function'
            ? window.NewsRefreshBridge.getDailyNewsData()
            : [];

        const activeArticleId =
          typeof window.NewsRefreshBridge.getActiveArticleId === 'function'
            ? window.NewsRefreshBridge.getActiveArticleId()
            : '';

        const activeArticle =
          typeof window.NewsRefreshBridge.getArticleById === 'function'
            ? window.NewsRefreshBridge.getArticleById(activeArticleId)
            : null;

        if (!activeArticle) return;

        let relatedItems = allNews.filter(function (item) {
          return item.id !== activeArticle.id && item.category === activeArticle.category;
        });

        relatedItems = shuffleArray(relatedItems).slice(0, 6);

        if (!relatedItems.length) {
          relatedItems = shuffleArray(
            allNews.filter(function (item) {
              return item.id !== activeArticle.id;
            })
          ).slice(0, 6);
        }

        if (!relatedItems.length) {
          if (typeof window.NewsRefreshBridge.setRelatedListHtml === 'function') {
            window.NewsRefreshBridge.setRelatedListHtml(
              '<div class="news-related-empty">Belum ada rekomendasi berita lainnya.</div>'
            );
          }
          return;
        }

        if (
          typeof window.NewsRefreshBridge.buildRelatedItems === 'function' &&
          typeof window.NewsRefreshBridge.setRelatedListHtml === 'function'
        ) {
          window.NewsRefreshBridge.setRelatedListHtml(
            window.NewsRefreshBridge.buildRelatedItems(relatedItems)
          );
        }
      } catch (error) {
        console.error('Gagal refresh berita lainnya:', error);
      } finally {
        hideRefreshSpin(buttonEl);
      }
    }
  };

  window.GlobalRefreshController = {
    refreshGlobalFeed: function () {
      const buttonEl = findTriggerButtonByAction('refresh-global');
      showRefreshSpin(buttonEl);

      try {
        if (!window.GlobalRefreshBridge) return;
        if (typeof window.GlobalRefreshBridge.getGlobalFeedData !== 'function') return;
        if (typeof window.GlobalRefreshBridge.renderGlobalFeed !== 'function') return;

        const items = window.GlobalRefreshBridge.getGlobalFeedData();
        const shuffledItems = shuffleArray(items);

        window.GlobalRefreshBridge.renderGlobalFeed(shuffledItems);
      } catch (error) {
        console.error('Gagal refresh global feed:', error);
      } finally {
        setTimeout(function () {
          hideRefreshSpin(buttonEl);
        }, 120);
      }
    }
  };
})();

