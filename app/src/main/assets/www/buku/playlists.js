(function () {
  const PLAYLIST_PRICE = 10000;

  const sessionStore = {
    key: "active_playlist_session_v1",
    get() {
      try {
        const raw = sessionStorage.getItem(this.key);
        return raw ? JSON.parse(raw) : null;
      } catch (_) {
        return null;
      }
    },
    set(value) {
      sessionStorage.setItem(this.key, JSON.stringify(value));
    },
    clear() {
      sessionStorage.removeItem(this.key);
    }
  };

  const categoryTitleMap = {
    "sejarah": "Sejarah",
    "kisah-cerita": "Kisah & Cerita",
    "agama-spiritual": "Agama & Spiritual",
    "akhir-zaman": "Akhir Zaman",
    "alam-akhirat": "Alam Akhirat",
    "motivasi": "Motivasi & Pengembangan Diri",
    "ilmu-pengetahuan": "Ilmu & Pengetahuan",
    "kehidupan-sosial": "Kehidupan & Sosial",
    "terjemahan-kitab": "Terjemahan Kitab"
  };

  let currentPlaylistDetail = null;
  let currentPlaylistPages = [];
  let currentPlaylistPageIndex = 0;
  let currentPlaylistRecommendations = [];

  function escapePlaylistHtml(value) {
    return String(value == null ? "" : value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function getRouteLayer() {
    if (typeof ensureRouteLayer === "function") {
      return ensureRouteLayer();
    }
    return document.getElementById("bookRouteLayer");
  }

  function formatCoinValue(value) {
    if (typeof window.formatCoins === "function") {
      return window.formatCoins(value);
    }
    return new Intl.NumberFormat("id-ID").format(Number(value || 0));
  }

  function buildParagraphs(content) {
    if (Array.isArray(content)) {
      return content
        .map((item) => `<p style="margin:0 0 18px;font-size:16px;line-height:1.95;font-weight:400;color:#374151;">${escapePlaylistHtml(item)}</p>`)
        .join("");
    }

    if (typeof content === "string" && content.trim()) {
      return content
        .split(/\n\s*\n/)
        .map((item) => `<p style="margin:0 0 18px;font-size:16px;line-height:1.95;font-weight:400;color:#374151;">${escapePlaylistHtml(item.trim())}</p>`)
        .join("");
    }

    return `<p style="margin:0 0 18px;font-size:16px;line-height:1.95;font-weight:400;color:#374151;">Isi playlist belum tersedia.</p>`;
  }

  function truncatePlaylistText(text = "", maxLength = 90) {
    const cleanText = String(text || "").trim();

    if (!cleanText) return "";
    if (cleanText.length <= maxLength) return cleanText;

    return cleanText.slice(0, maxLength).trim() + "...";
  }

  function scrollPlaylistReaderToTop(behavior = "auto") {
    const scrollArea = document.querySelector(".reader-scroll-area");

    if (scrollArea) {
      if (typeof scrollArea.scrollTo === "function") {
        scrollArea.scrollTo({
          top: 0,
          behavior
        });
      } else {
        scrollArea.scrollTop = 0;
      }
    }

    if (typeof window.scrollTo === "function") {
      try {
        window.scrollTo({
          top: 0,
          behavior
        });
      } catch (_) {
        window.scrollTo(0, 0);
      }
    }
  }

  function stopPlaylistRecommendationSlider() {
    if (
      window.BookRefreshBridge &&
      typeof window.BookRefreshBridge.stopReaderRecommendationSlider === "function"
    ) {
      window.BookRefreshBridge.stopReaderRecommendationSlider();
    }
  }

  function initPlaylistRecommendationSlider() {
    if (
      window.BookRefreshBridge &&
      typeof window.BookRefreshBridge.initReaderRecommendationSlider === "function"
    ) {
      window.BookRefreshBridge.initReaderRecommendationSlider();
    }
  }

  function renderPlaylistLoading(message = "Memuat...") {
    stopPlaylistRecommendationSlider();

    if (typeof renderLoading === "function") {
      renderLoading(message);
      return;
    }

    const layer = getRouteLayer();
    if (!layer) return;

    if (typeof showRouteLayer === "function") {
      showRouteLayer();
    }

    layer.innerHTML = `
      <section class="book-fullscreen-page">
        <div class="book-fullscreen-header">
          <button class="book-back-btn" type="button" onclick="closeBookRoute()">← Kembali</button>
          <div class="book-fullscreen-title">Loading</div>
        </div>
        <div class="book-fullscreen-body">
          <div class="book-loading-box">${escapePlaylistHtml(message)}</div>
        </div>
      </section>
    `;
  }

  function renderPlaylistError(message = "Terjadi kesalahan.") {
    stopPlaylistRecommendationSlider();

    if (typeof renderError === "function") {
      renderError(message);
      return;
    }

    const layer = getRouteLayer();
    if (!layer) return;

    if (typeof showRouteLayer === "function") {
      showRouteLayer();
    }

    layer.innerHTML = `
      <section class="book-fullscreen-page">
        <div class="book-fullscreen-header">
          <button class="book-back-btn" type="button" onclick="closeBookRoute()">← Kembali</button>
          <div class="book-fullscreen-title">Error</div>
        </div>
        <div class="book-fullscreen-body">
          <div class="book-error-box">${escapePlaylistHtml(message)}</div>
        </div>
      </section>
    `;
  }

function getPlaylistSortTime(value) {
  if (!value) return 0;

  if (typeof value.toMillis === "function") {
    return value.toMillis();
  }

  if (typeof value.seconds === "number") {
    return value.seconds * 1000;
  }

  const time = new Date(value).getTime();
  return Number.isNaN(time) ? 0 : time;
}

function cleanPlaylistImageUrl(value) {
  if (typeof value !== "string") return "";

  const url = value.trim();

  if (!url) return "";
  if (url === "undefined") return "";
  if (url === "null") return "";

  return url;
}

async function getFirstEpisodeCoverImage(playlistId) {
  try {
    const episodeSnapshot = await db
      .collection("playlists")
      .doc(playlistId)
      .collection("episodes")
      .orderBy("episodeNumber", "asc")
      .limit(1)
      .get();

    if (episodeSnapshot.empty) {
      return "";
    }

    const episodeData = episodeSnapshot.docs[0].data() || {};

    return (
      cleanPlaylistImageUrl(episodeData.homeImageUrl) ||
      cleanPlaylistImageUrl(episodeData.globalImageUrl) ||
      cleanPlaylistImageUrl(episodeData.coverImageUrl) ||
      cleanPlaylistImageUrl(episodeData.imageUrl) ||
      cleanPlaylistImageUrl(episodeData.thumbnailUrl) ||
      cleanPlaylistImageUrl(episodeData.playlistCoverImageUrl) ||
      ""
    );
  } catch (error) {
    console.warn("Gagal mengambil gambar episode pertama:", error);
    return "";
  }
}

async function fetchPlaylistsByCategory(categoryKey) {
  const snapshot = await db
    .collection("playlists")
    .where("category", "==", categoryKey)
    .get();

  const playlists = await Promise.all(snapshot.docs.map(async (doc) => {
    const data = doc.data() || {};

    const firstEpisodeCoverImage = await getFirstEpisodeCoverImage(doc.id);

    const playlistCoverImage =
      cleanPlaylistImageUrl(data.homeImageUrl) ||
      cleanPlaylistImageUrl(data.globalImageUrl) ||
      cleanPlaylistImageUrl(data.coverImageUrl) ||
      cleanPlaylistImageUrl(data.imageUrl) ||
      cleanPlaylistImageUrl(data.image) ||
      cleanPlaylistImageUrl(data.thumbnailUrl) ||
      cleanPlaylistImageUrl(data.coverUrl) ||
      cleanPlaylistImageUrl(data.listImageUrl) ||
      cleanPlaylistImageUrl(data.photoUrl) ||
      cleanPlaylistImageUrl(data.posterUrl) ||
      "";

    return {
      id: doc.id,
      title: data.title || "Tanpa Judul",
      category: data.category || categoryKey,
      description:
        data.listDescription ||
        data.description ||
        data.summaryText ||
        "Playlist baca full per episode.",

      // Ini sengaja episode pertama didahulukan,
      // supaya tampilannya sama seperti daftar buku yang pakai homeImageUrl.
      coverImageUrl: firstEpisodeCoverImage || playlistCoverImage,

      totalEpisodes: Number(data.totalEpisodes || 0),
      status: data.status || "Kajian",
      createdAt: data.createdAt || null,
      updatedAt: data.updatedAt || null
    };
  }));

  playlists.sort((a, b) => {
    const dateA = getPlaylistSortTime(a.createdAt || a.updatedAt);
    const dateB = getPlaylistSortTime(b.createdAt || b.updatedAt);
    return dateB - dateA;
  });

  return playlists;
}


  async function fetchPlaylistMeta(playlistId) {
    const doc = await db.collection("playlists").doc(playlistId).get();

    if (!doc.exists) {
      throw new Error("Playlist tidak ditemukan.");
    }

    const data = doc.data() || {};
    return {
      id: doc.id,
      title: data.title || "Tanpa Judul",
      category: data.category || "",
      status: data.status || "Kajian",
      description: data.description || "Playlist baca full per episode.",
     coverImageUrl:
  data.coverImageUrl ||
  data.homeImageUrl ||
  data.globalImageUrl ||
  data.imageUrl ||
  data.thumbnailUrl ||
  data.coverUrl ||
  data.listImageUrl ||
  data.photoUrl ||
  data.posterUrl ||
  "",
      referenceLink: data.referenceLink || data.references || data.reference || "",
      totalEpisodes: Number(data.totalEpisodes || 0)
    };
  }

  async function fetchPlaylistEpisodes(playlistId) {
    const snapshot = await db
      .collection("playlists")
      .doc(playlistId)
      .collection("episodes")
      .orderBy("episodeNumber", "asc")
      .get();

    return snapshot.docs.map((doc) => {
      const data = doc.data() || {};
      return {
        id: doc.id,
        episodeNumber: Number(data.episodeNumber || 0),
        title: data.title || `Episode ${Number(data.episodeNumber || 0)}`,
        homeImageUrl: data.homeImageUrl || "",
        globalImageUrl: data.globalImageUrl || "",
        coverImageUrl:
          data.homeImageUrl ||
          data.coverImageUrl ||
          data.globalImageUrl ||
          data.playlistCoverImageUrl ||
          "",
        description: data.description || data.listDescription || "",
        listDescription: data.listDescription || data.description || "",
        summaryText: data.summaryText || data.content_summary || "",
        referenceLink: data.referenceLink || data.references || data.reference || "",
        references: data.references || data.reference || "",
        pages: Array.isArray(data.pages) ? data.pages : []
      };
    });
  }

  function buildPlaylistEpisodeOrder(episodes = []) {
  return episodes.map((episode, index) => {
    const episodeNumber = Number(episode.episodeNumber || index + 1);

    return {
      id: episode.id,
      episodeIndex: index,
      episodeNumber,
      title: episode.title || `Episode ${episodeNumber}`,
      coverImageUrl:
        episode.coverImageUrl ||
        episode.homeImageUrl ||
        episode.globalImageUrl ||
        episode.playlistCoverImageUrl ||
        "",
      description:
        episode.listDescription ||
        episode.description ||
        episode.summaryText ||
        `Episode ${episodeNumber}`
    };
  });
}

async function fetchPlaylistRecommendations(categoryKey, currentPlaylistId) {
  const episodes = await fetchPlaylistEpisodes(currentPlaylistId);
  return buildPlaylistEpisodeOrder(episodes);
}

  function closePlaylistPaymentModal() {
    const modal = document.getElementById("playlistPaymentOverlay");
    if (modal) modal.remove();
  }

  function closePlaylistExitModal() {
    const modal = document.getElementById("playlistExitOverlay");
    if (modal) modal.remove();
  }

  function openPlaylistPaymentModal(playlistMeta) {
    closePlaylistPaymentModal();

    const coins = typeof window.getCoins === "function" ? window.getCoins() : 0;

    const overlay = document.createElement("div");
    overlay.className = "playlist-payment-overlay";
    overlay.id = "playlistPaymentOverlay";

    overlay.innerHTML = `
      <div class="playlist-payment-modal">
        <h3>Buka Playlist</h3>
        <p>
          Apakah kamu yakin ingin membayar <strong>${formatCoinValue(PLAYLIST_PRICE)} koin</strong>
          untuk membuka <strong>${escapePlaylistHtml(playlistMeta.title)}</strong>?
        </p>

        <div class="playlist-payment-balance">
          <div><strong>Saldo saat ini:</strong> ${formatCoinValue(coins)} koin</div>
        </div>

        <div class="playlist-payment-error" id="playlistPaymentError"></div>

        <div class="playlist-modal-actions">
          <button class="playlist-action-btn primary" type="button" id="playlistPayYesBtn">Ya, buka playlist</button>
          <button class="playlist-action-btn secondary" type="button" id="playlistPayNoBtn">Batal</button>
        </div>
      </div>
    `;

    overlay.addEventListener("click", (event) => {
      if (event.target === overlay) {
        closePlaylistPaymentModal();
      }
    });

    document.body.appendChild(overlay);

    overlay.querySelector("#playlistPayNoBtn").addEventListener("click", closePlaylistPaymentModal);
    overlay.querySelector("#playlistPayYesBtn").addEventListener("click", async () => {
      const errorBox = overlay.querySelector("#playlistPaymentError");
      errorBox.style.display = "none";
      errorBox.textContent = "";

      if (typeof window.hasEnoughCoins === "function" && !window.hasEnoughCoins(PLAYLIST_PRICE)) {
        errorBox.style.display = "block";
        errorBox.textContent = "Koin kamu tidak cukup untuk membuka playlist ini.";
        return;
      }

      if (typeof window.spendCoins === "function") {
        window.spendCoins(PLAYLIST_PRICE);
      }

      sessionStore.set({
        playlistId: playlistMeta.id,
        unlocked: true
      });

      closePlaylistPaymentModal();
      await window.openPlaylistReader(playlistMeta.id, 0, 0);
    });
  }

  function openPlaylistExitModal() {
    closePlaylistExitModal();

    const overlay = document.createElement("div");
    overlay.className = "playlist-exit-overlay";
    overlay.id = "playlistExitOverlay";

    overlay.innerHTML = `
      <div class="playlist-exit-modal">
        <h3>Keluar dari Playlist</h3>
        <p>
          Apakah yakin anda keluar sebelum habis membaca playlist anda?
          Anda akan dikenakan <strong>${formatCoinValue(PLAYLIST_PRICE)} koin</strong> lagi saat membukanya kembali.
        </p>

        <div class="playlist-modal-actions">
          <button class="playlist-action-btn primary" type="button" id="playlistExitYesBtn">Ya</button>
          <button class="playlist-action-btn secondary" type="button" id="playlistExitNoBtn">Tidak</button>
        </div>
      </div>
    `;

    overlay.addEventListener("click", (event) => {
      if (event.target === overlay) {
        closePlaylistExitModal();
      }
    });

    document.body.appendChild(overlay);

    overlay.querySelector("#playlistExitNoBtn").addEventListener("click", closePlaylistExitModal);
    overlay.querySelector("#playlistExitYesBtn").addEventListener("click", () => {
      sessionStore.clear();
      closePlaylistExitModal();

      if (typeof closeBookRoute === "function") {
        closeBookRoute();
      } else {
        location.reload();
      }
    });
  }

 function buildPlaylistListCard(item) {
  const imageUrl = cleanPlaylistImageUrl(item.coverImageUrl);

  return `
    <button
      class="playlist-list-card"
      type="button"
      onclick="window.handlePlaylistClick && window.handlePlaylistClick('${encodeURIComponent(item.id)}')"
    >
      <div class="playlist-list-cover">
        ${
          imageUrl
            ? `
              <img
                src="${escapePlaylistHtml(imageUrl)}"
                alt="${escapePlaylistHtml(item.title)}"
                loading="lazy"
                onerror="this.style.display='none'; this.nextElementSibling.style.display='flex';"
              >
              <div class="books-cover-placeholder playlist-cover-fallback" style="display:none;">📖</div>
            `
            : `<div class="books-cover-placeholder playlist-cover-fallback">📖</div>`
        }
      </div>

      <div class="playlist-list-content">
        <h3>${escapePlaylistHtml(item.title)}</h3>
        <p>${escapePlaylistHtml(item.description || "Playlist baca full per episode.")}</p>

        <div class="playlist-list-meta">
          <span class="playlist-list-badge">Playlist baca full</span>
          <span class="playlist-list-badge">${escapePlaylistHtml(String(item.totalEpisodes || 0))} Episode</span>
        </div>
      </div>
    </button>
  `;
}

  function buildPlaylistRecommendationCard(item) {
  const imageUrl = item.coverImageUrl || "";
  const episodeIndex = Number(item.episodeIndex || 0);
  const episodeNumber = Number(item.episodeNumber || episodeIndex + 1);

  return `
    <button
      class="reader-recommendation-item playlist-episode-card"
      type="button"
      onclick="window.goToPlaylistEpisode && window.goToPlaylistEpisode(${episodeIndex})"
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
        position:relative;
      ">
        ${
          imageUrl
            ? `
              <img
                src="${escapePlaylistHtml(imageUrl)}"
                alt="${escapePlaylistHtml(item.title || "Episode")}"
                loading="lazy"
                onerror="this.style.display='none'; this.nextElementSibling.style.display='flex';"
                style="width:100%;height:100%;object-fit:cover;object-position:center;display:block;"
              >
              <div style="width:100%;height:100%;display:none;align-items:center;justify-content:center;font-size:32px;">📚</div>
            `
            : `<div style="width:100%;height:100%;display:flex;align-items:center;justify-content:center;font-size:32px;">📚</div>`
        }
      </div>

      <div style="padding:12px;">
        <div style="
          display:inline-flex;
          align-items:center;
          padding:5px 9px;
          margin-bottom:8px;
          border-radius:999px;
          background:#dcfce7;
          color:#166534;
          font-size:11px;
          font-weight:800;
        ">
          Episode ${episodeNumber}
        </div>

        <div style="
          font-size:14px;
          font-weight:700;
          color:#111827;
          line-height:1.5;
          margin-bottom:6px;
          display:-webkit-box;
          -webkit-line-clamp:2;
          -webkit-box-orient:vertical;
          overflow:hidden;
        ">
          ${escapePlaylistHtml(item.title || `Episode ${episodeNumber}`)}
        </div>

        <div style="
          font-size:12px;
          line-height:1.6;
          color:#6b7280;
          display:-webkit-box;
          -webkit-line-clamp:3;
          -webkit-box-orient:vertical;
          overflow:hidden;
          text-overflow:ellipsis;
        ">
          ${escapePlaylistHtml(item.description || `Episode ${episodeNumber}`)}
        </div>
      </div>
    </button>
  `;
}

  async function openPlaylistPage(categoryKeyEncoded) {
    const categoryKey = decodeURIComponent(categoryKeyEncoded);
    const categoryTitle = categoryTitleMap[categoryKey] || "Playlist";

    try {
      renderPlaylistLoading("Memuat playlist...");
      const items = await fetchPlaylistsByCategory(categoryKey);

      if (typeof showRouteLayer === "function") {
        showRouteLayer();
      }

      const layer = getRouteLayer();
      if (!layer) return;

      layer.innerHTML = `
        <section class="book-fullscreen-page books-page-view">
          <div class="book-fullscreen-header">
            <button class="book-back-btn" type="button" onclick="renderBooksPage('${escapePlaylistHtml(categoryKey)}')">← Kembali</button>
            <div class="book-fullscreen-title">Playlist</div>
          </div>

          <div class="book-fullscreen-body">
            <div class="books-page-intro">
              <div class="refresh-section-head">
                <div>
                  <h2>Playlist ${escapePlaylistHtml(categoryTitle)}</h2>
                  <p>Pilih playlist yang ingin kamu baca.</p>
                </div>
              </div>
            </div>

            ${
              items.length
                ? `<div class="playlist-list-wrap">${items.map(buildPlaylistListCard).join("")}</div>`
                : `<div class="playlist-empty-state">Belum ada playlist untuk kategori ini.</div>`
            }
          </div>
        </section>
      `;
    } catch (error) {
      console.error(error);
      renderPlaylistError(error.message || "Gagal memuat playlist.");
    }
  }

  async function handlePlaylistClick(playlistIdEncoded) {
  const playlistId = decodeURIComponent(playlistIdEncoded);

  try {
    if (typeof window.isPremiumActive === "function" && window.isPremiumActive()) {
      sessionStore.set({
        playlistId,
        unlocked: true
      });
      await window.openPlaylistReader(playlistId, 0, 0);
      return;
    }

    const current = sessionStore.get();
    if (current && current.playlistId === playlistId && current.unlocked) {
      await window.openPlaylistReader(playlistId, 0, 0);
      return;
    }

    const meta = await fetchPlaylistMeta(playlistId);
    openPlaylistPaymentModal(meta);
  } catch (error) {
    console.error(error);
    renderPlaylistError(error.message || "Gagal membuka playlist.");
  }
}

  function flattenPlaylistPages(meta, episodes) {
    const flattened = [];

    episodes.forEach((episode, episodeIndex) => {
      const pages = Array.isArray(episode.pages) && episode.pages.length
        ? episode.pages
        : [{ content: episode.summaryText || episode.description || "" }];

      pages.forEach((page, pageIndex) => {
        const content =
          page && (page.content || page.text || page.body || "")
            ? (page.content || page.text || page.body || "")
            : "";

        flattened.push({
          episodeId: episode.id,
          episodeIndex,
          episodeNumber: Number(episode.episodeNumber || episodeIndex + 1),
          episodeTitle: episode.title || `Episode ${episodeIndex + 1}`,
          pageIndexInEpisode: pageIndex,
          content,
          referenceLink:
            (page && (page.referenceLink || page.reference || page.references)) ||
            episode.referenceLink ||
            episode.references ||
            meta.referenceLink ||
            "",
          coverImageUrl:
            episode.homeImageUrl ||
            episode.coverImageUrl ||
            meta.coverImageUrl ||
            "",
          heroDescription:
            meta.description ||
            episode.listDescription ||
            episode.description ||
            "",
          status: meta.status || "Kajian"
        });
      });
    });

    return flattened;
  }

 function renderPlaylistPageContent(pageIndex) {
  if (!currentPlaylistDetail) return "";

  const selectedPage = currentPlaylistPages[pageIndex] || {};
  const isFirstPage = pageIndex === 0;

  let heroHtml = "";

  if (isFirstPage) {
    heroHtml = `
      <h1 class="reader-full-title" style="
        margin:0 0 14px;
        font-size:32px;
        line-height:1.25;
        font-weight:800;
        color:#111827;
      ">${escapePlaylistHtml(currentPlaylistDetail.title || "Tanpa Judul")}</h1>

      ${
        selectedPage.coverImageUrl
          ? `
            <div class="reader-book-cover" style="
              width:100%;
              margin-bottom:20px;
              border-radius:24px;
              overflow:hidden;
              background:#e5e7eb;
            ">
              <img
                src="${escapePlaylistHtml(selectedPage.coverImageUrl)}"
                alt="${escapePlaylistHtml(currentPlaylistDetail.title || "Cover Playlist")}"
                style="
                  width:100%;
                  height:240px;
                  display:block;
                  object-fit:cover;
                  object-position:center;
                  border:0;
                "
              >
            </div>
          `
          : ``
      }
    `;
  }

  return `
    ${heroHtml}
    <div class="reader-page-text-block">
      ${buildParagraphs(selectedPage.content || "")}
    </div>
  `;
}
    

function normalizePlaylistReferences(source) {
  const rawRefs = Array.isArray(source?.references) ? source.references : [];
  const rawLinks = Array.isArray(source?.referenceLinks) ? source.referenceLinks : [];
  const singleRef = String(source?.referenceLink || "").trim();

  const objectRefs = rawRefs
    .map((item, index) => {
      if (typeof item === "string") {
        const url = item.trim();
        if (!url) return null;
        return {
          name: "Referensi " + (index + 1),
          url
        };
      }

      const url = String(item?.url || item?.link || "").trim();
      const name = String(item?.name || item?.title || url || "").trim();

      if (!url) return null;

      return {
        name: name || ("Referensi " + (index + 1)),
        url
      };
    })
    .filter(Boolean);

  const linkRefs = rawLinks
    .map((url, index) => {
      const cleanUrl = String(url || "").trim();
      if (!cleanUrl) return null;
      return {
        name: "Referensi " + (index + 1),
        url: cleanUrl
      };
    })
    .filter(Boolean);

  const merged = [...objectRefs, ...linkRefs];

  if (!merged.length && singleRef) {
    merged.push({
      name: "Referensi 1",
      url: singleRef
    });
  }

  const seen = new Set();
  return merged.filter((item) => {
    if (seen.has(item.url)) return false;
    seen.add(item.url);
    return true;
  });
}


 function renderPlaylistReferenceBox() {
  const selectedPage = currentPlaylistPages[currentPlaylistPageIndex] || {};
  const refs = normalizePlaylistReferences(selectedPage);

  return `
    <div class="reader-reference-box" style="
      margin-top:18px;
      padding:16px;
      border-radius:18px;
      background:#f8fafc;
      border:1px solid #e5e7eb;
    ">
      <div style="
        font-size:16px;
        font-weight:700;
        color:#111827;
        margin-bottom:10px;
      ">Klik Referensi</div>

      <div style="
        font-size:14px;
        line-height:1.8;
        color:#374151;
        word-break:break-word;
        display:flex;
        flex-direction:column;
        gap:10px;
      ">
        ${
          refs.length
            ? refs.map((item) => `
                <a
                  href="${escapePlaylistHtml(item.url)}"
                  rel="noopener noreferrer"
                  target="_blank"
                  style="color:#1d4ed8;font-weight:600;text-decoration:none;"
                >${escapePlaylistHtml(item.name || item.url)}</a>
              `).join("")
            : `<span>-</span>`
        }
      </div>
    </div>
  `;
}

 function renderPlaylistRecommendationBox(categoryKey, playlistId) {
  return `
    <div class="reader-recommendation-box playlist-order-box" style="
      margin-top:18px;
      padding:16px;
      border-radius:18px;
      background:#f8fafc;
      border:1px solid #e5e7eb;
    ">
      <div class="refresh-section-head">
        <div style="
          font-size:16px;
          font-weight:700;
          color:#111827;
        ">Urutan Playlist</div>

        <button
          type="button"
          class="refresh-icon-btn"
          onclick="window.refreshPlaylistRecommendations && window.refreshPlaylistRecommendations('${encodeURIComponent(categoryKey)}','${encodeURIComponent(playlistId)}')"
          aria-label="Refresh urutan playlist"
          title="Refresh urutan playlist"
        >
          ↻
        </button>
      </div>

      ${
        currentPlaylistRecommendations.length
          ? `
            <div class="playlist-order-scroll">
              <div id="readerRecommendationTrack" class="playlist-order-track">
                ${currentPlaylistRecommendations.map(buildPlaylistRecommendationCard).join("")}
              </div>
            </div>
          `
          : `
            <div style="
              font-size:14px;
              line-height:1.7;
              color:#6b7280;
            ">
              Belum ada episode dalam urutan playlist ini.
            </div>
          `
      }
    </div>
  `;
}

  async function refreshPlaylistRecommendations(categoryKeyEncoded, playlistIdEncoded) {
    try {
      const categoryKey = decodeURIComponent(categoryKeyEncoded);
      const playlistId = decodeURIComponent(playlistIdEncoded);

      currentPlaylistRecommendations = await fetchPlaylistRecommendations(categoryKey, playlistId);

      const mount = document.getElementById("playlistRecommendationMount");
      if (mount) {
        mount.innerHTML = renderPlaylistRecommendationBox(categoryKey, playlistId);
      }

      initPlaylistRecommendationSlider();
    } catch (error) {
      console.error(error);
    }
  }

  async function openPlaylistReader(playlistId, episodeIndex = 0, pageIndex = 0) {
    try {
      renderPlaylistLoading("Memuat isi playlist...");

      const meta = await fetchPlaylistMeta(playlistId);
      const episodes = await fetchPlaylistEpisodes(playlistId);

      if (!episodes.length) {
        renderPlaylistError("Playlist ini belum memiliki episode.");
        return;
      }

      currentPlaylistDetail = meta;
      currentPlaylistPages = flattenPlaylistPages(meta, episodes);

      if (!currentPlaylistPages.length) {
        renderPlaylistError("Playlist ini belum memiliki halaman bacaan.");
        return;
      }

     currentPlaylistRecommendations = buildPlaylistEpisodeOrder(episodes);

      const initialIndex = Math.max(
        0,
        Math.min(Number(pageIndex || 0), currentPlaylistPages.length - 1)
      );
      currentPlaylistPageIndex = initialIndex;

      if (typeof showRouteLayer === "function") {
        showRouteLayer();
      }

      const layer = getRouteLayer();
      if (!layer) return;

      stopPlaylistRecommendationSlider();

      layer.innerHTML = `
        <section class="book-fullscreen-page reader-page-view">
          <div class="book-fullscreen-header">
            <button class="book-back-btn" type="button" onclick="window.exitPlaylistReader && window.exitPlaylistReader()">← Kembali</button>
            <div class="book-fullscreen-title">${escapePlaylistHtml(meta.title || "Playlist")}</div>
          </div>

          <div class="reader-scroll-area">
            <div class="reader-full-body">
              <div class="reader-book-meta" style="
                display:flex;
                gap:10px;
                flex-wrap:wrap;
                margin-bottom:14px;
              ">
                <span style="
                  display:inline-flex;
                  align-items:center;
                  padding:10px 16px;
                  border-radius:999px;
                  background:#dbeafe;
                  color:#3730a3;
                  font-size:15px;
                  font-weight:700;
                ">${escapePlaylistHtml(meta.status || "Kajian")}</span>

                <span style="
                  display:inline-flex;
                  align-items:center;
                  padding:10px 16px;
                  border-radius:999px;
                  background:#ede9fe;
                  color:#5b21b6;
                  font-size:15px;
                  font-weight:700;
                ">Baca Semua</span>
              </div>

              <div class="reader-book-content" style="overflow-x:hidden;">
                <div id="playlistReaderPageContent" style="overflow-x:hidden;">
                  ${renderPlaylistPageContent(initialIndex)}
                </div>
              </div>

              <div class="reader-page-switcher" style="
                display:flex;
                align-items:center;
                justify-content:center;
                gap:12px;
                margin:28px 0 18px;
                flex-wrap:nowrap;
              ">
                <button type="button" onclick="window.goPrevPlaylistPage()" style="
                  width:42px;
                  height:42px;
                  border:none;
                  border-radius:12px;
                  background:#e5e7eb;
                  color:#111827;
                  font-size:20px;
                  cursor:pointer;
                  flex:0 0 auto;
                ">&lt;</button>

                <div id="playlistReaderPageLabel" style="
                  min-width:170px;
                  text-align:center;
                  padding:10px 16px;
                  border-radius:12px;
                  background:#f3f4f6;
                  color:#111827;
                  font-size:15px;
                  font-weight:600;
                ">
                  Halaman ${initialIndex + 1} dari ${currentPlaylistPages.length}
                </div>

                <button type="button" onclick="window.goNextPlaylistPage()" style="
                  width:42px;
                  height:42px;
                  border:none;
                  border-radius:12px;
                  background:#e5e7eb;
                  color:#111827;
                  font-size:20px;
                  cursor:pointer;
                  flex:0 0 auto;
                ">&gt;</button>
              </div>

                          <div id="playlistNextEpisodeMount" class="playlist-next-episode-mount">
                ${renderNextEpisodeButton()}
              </div>

              <div id="playlistReferenceMount">
                ${renderPlaylistReferenceBox()}
              </div>

              <div id="playlistRecommendationMount">
                ${renderPlaylistRecommendationBox(meta.category, playlistId)}
              </div>
            </div>
          </div>
        </section>
      `;

      scrollPlaylistReaderToTop("auto");

    setTimeout(() => {
  scrollPlaylistReaderToTop("auto");
}, 120);
    } catch (error) {
      console.error(error);
      renderPlaylistError(error.message || "Gagal membuka reader playlist.");
    }
  }

function getNextEpisodeInfo() {
  const currentPage = currentPlaylistPages[currentPlaylistPageIndex];
  if (!currentPage) return null;

  const currentEpisodeIndex = Number(currentPage.episodeIndex || 0);
  const nextPage = currentPlaylistPages[currentPlaylistPageIndex + 1];

  if (!nextPage) return null;

  const nextEpisodeIndex = Number(nextPage.episodeIndex || 0);

  if (nextEpisodeIndex <= currentEpisodeIndex) {
    return null;
  }

  return {
    episodeIndex: nextEpisodeIndex,
    episodeNumber: Number(nextPage.episodeNumber || nextEpisodeIndex + 1),
    pageIndex: currentPlaylistPageIndex + 1
  };
}

function renderNextEpisodeButton() {
  const nextEpisode = getNextEpisodeInfo();

  if (!nextEpisode) {
    return "";
  }

  return `
    <button
      type="button"
      class="playlist-next-episode-btn"
      onclick="window.goToPlaylistEpisode && window.goToPlaylistEpisode(${nextEpisode.episodeIndex})"
    >
      Lanjut Episode ke-${nextEpisode.episodeNumber}
    </button>
  `;
}

function updateNextEpisodeButton() {
  const mount = document.getElementById("playlistNextEpisodeMount");
  if (!mount) return;

  mount.innerHTML = renderNextEpisodeButton();
}

function goToPlaylistEpisode(episodeIndex) {
  const targetIndex = currentPlaylistPages.findIndex((page) => {
    return Number(page.episodeIndex || 0) === Number(episodeIndex || 0);
  });

  if (targetIndex < 0) return;

  showPlaylistPage(targetIndex);
}

function showPlaylistPage(pageIndex) {
  if (!Array.isArray(currentPlaylistPages) || !currentPlaylistPages.length) return;
  if (pageIndex < 0 || pageIndex >= currentPlaylistPages.length) return;

  currentPlaylistPageIndex = pageIndex;

  const contentTarget = document.getElementById("playlistReaderPageContent");
  const labelTarget = document.getElementById("playlistReaderPageLabel");
  const referenceMount = document.getElementById("playlistReferenceMount");

  if (contentTarget) {
    contentTarget.innerHTML = renderPlaylistPageContent(pageIndex);
  }

  if (labelTarget) {
    labelTarget.textContent = `Halaman ${pageIndex + 1} dari ${currentPlaylistPages.length}`;
  }

  if (referenceMount) {
    referenceMount.innerHTML = renderPlaylistReferenceBox();
  }

  updateNextEpisodeButton();
  scrollPlaylistReaderToTop("smooth");
}

  function goPrevPlaylistPage() {
    if (!currentPlaylistPages.length) return;
    const nextIndex = currentPlaylistPageIndex - 1;
    if (nextIndex < 0) return;
    showPlaylistPage(nextIndex);
  }

  function goNextPlaylistPage() {
    if (!currentPlaylistPages.length) return;
    const nextIndex = currentPlaylistPageIndex + 1;
    if (nextIndex >= currentPlaylistPages.length) return;
    showPlaylistPage(nextIndex);
  }

  function exitPlaylistReader() {
  const premiumActive =
    typeof window.isPremiumActive === "function" &&
    window.isPremiumActive();

  if (premiumActive) {
    sessionStore.clear();

    if (typeof closeBookRoute === "function") {
      closeBookRoute();
    } else {
      location.reload();
    }

    return;
  }

  openPlaylistExitModal();
}

  window.openPlaylistPage = openPlaylistPage;
  window.handlePlaylistClick = handlePlaylistClick;
  window.openPlaylistReader = openPlaylistReader;
  window.showPlaylistPage = showPlaylistPage;
  window.goPrevPlaylistPage = goPrevPlaylistPage;
window.goNextPlaylistPage = goNextPlaylistPage;
window.goToPlaylistEpisode = goToPlaylistEpisode;
window.refreshPlaylistRecommendations = refreshPlaylistRecommendations;
window.exitPlaylistReader = exitPlaylistReader;
})();