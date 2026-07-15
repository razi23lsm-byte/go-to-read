const categoryButtons = document.querySelectorAll(".book-service-item[data-category]");
const READ_COST = 5600;

let currentReadSelection = {
  categoryKey: "",
  bookId: "",
  mode: "summary"
};

let currentBookPages = [];
let currentBookPageIndex = 0;
let currentBookDetail = null;
let currentReadMode = "summary";

let recommendationInterval = null;
let currentRecommendationIndex = 0;

/* =========================================================
   ROOT LAYER
========================================================= */
let appRouteLayer = null;

function ensureRouteLayer() {
  if (appRouteLayer) return appRouteLayer;

  appRouteLayer = document.createElement("div");
  appRouteLayer.id = "bookRouteLayer";
  appRouteLayer.className = "book-route-layer";
  document.body.appendChild(appRouteLayer);

  return appRouteLayer;
}

function showRouteLayer() {
  ensureRouteLayer().classList.add("active");
  document.body.classList.add("book-route-open");
}

function hideRouteLayer() {
  stopReaderRecommendationSlider();

  const layer = ensureRouteLayer();
  layer.classList.remove("active");
  layer.innerHTML = "";
  document.body.classList.remove("book-route-open");
}

/* =========================================================
   HELPER
========================================================= */
function escapeHtml(value = "") {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function buildParagraphs(content) {
  if (Array.isArray(content)) {
    return content
      .map((item) => `<p style="margin:0 0 18px;font-size:16px;line-height:1.95;font-weight:400;color:#374151;">${escapeHtml(item)}</p>`)
      .join("");
  }

  if (typeof content === "string" && content.trim()) {
    return content
      .split(/\n\s*\n/)
      .map((item) => `<p style="margin:0 0 18px;font-size:16px;line-height:1.95;font-weight:400;color:#374151;">${escapeHtml(item.trim())}</p>`)
      .join("");
  }

  return `<p style="margin:0 0 18px;font-size:16px;line-height:1.95;font-weight:400;color:#374151;">Isi buku belum tersedia.</p>`;
}

function truncateText(text = "", maxLength = 90) {
  const value = String(text || "").replace(/\s+/g, " ").trim();
  if (!value) return "";
  if (value.length <= maxLength) return value;
  return value.slice(0, maxLength).trim() + "...";
}

function scrollReaderToTop(behavior = "auto") {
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

function renderLoading(message = "Memuat...") {
  stopReaderRecommendationSlider();

  showRouteLayer();
  ensureRouteLayer().innerHTML = `
    <section class="book-fullscreen-page">
      <div class="book-fullscreen-header">
        <button class="book-back-btn" type="button" onclick="closeBookRoute()">← Kembali</button>
        <div class="book-fullscreen-title">Loading</div>
      </div>
      <div class="book-fullscreen-body">
        <div class="book-loading-box">${escapeHtml(message)}</div>
      </div>
    </section>
  `;
}

function renderError(message = "Terjadi kesalahan.") {
  stopReaderRecommendationSlider();

  showRouteLayer();
  ensureRouteLayer().innerHTML = `
    <section class="book-fullscreen-page">
      <div class="book-fullscreen-header">
        <button class="book-back-btn" type="button" onclick="goBackOneLevel()">← Kembali</button>
        <div class="book-fullscreen-title">Error</div>
      </div>
      <div class="book-fullscreen-body">
        <div class="book-error-box">${escapeHtml(message)}</div>
      </div>
    </section>
  `;
}

function formatCategoryTitle(categoryKey = "") {
  const manualMap = {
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
  
  if (manualMap[categoryKey]) return manualMap[categoryKey];

  return categoryKey
    .replaceAll("-", " ")
    .replace(/\b\w/g, (char) => char.toUpperCase());
}

function getBookListText(book) {
  if (typeof book.listDescription === "string" && book.listDescription.trim()) {
    return truncateText(book.listDescription.trim(), 90);
  }

  if (typeof book.description === "string" && book.description.trim()) {
    return truncateText(book.description.trim(), 90);
  }

  return "Deskripsi belum tersedia.";
}

function getBookCover(book) {
  return book.homeImageUrl || "";
}

function isUserPremiumActive() {
  return typeof window.isPremiumActive === "function" && window.isPremiumActive();
}

function getPremiumBadgeHtml(book) {
  if (!book || !book.isPremium) return "";
  const badgeText = book.premiumBadgeText || "Premium";
  return `<span class="books-list-premium-badge">★ ${escapeHtml(badgeText)}</span>`;
}

function showPremiumLockPrompt() {
  if (window.BookPremiumLock && typeof window.BookPremiumLock.open === "function") {
    window.BookPremiumLock.open();
    return;
  }

  // fallback minimal (tanpa alert)
  const premiumBtn = document.getElementById("openSubscribeBtn");
  if (premiumBtn) {
    premiumBtn.click();
  }
}

function shuffleArray(items = []) {
  const cloned = [...items];

  for (let i = cloned.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [cloned[i], cloned[j]] = [cloned[j], cloned[i]];
  }

  return cloned;
}

/* =========================================================
   ROUTE
========================================================= */
function setHashRoute(route) {
  window.location.hash = route;
}

function parseHashRoute() {
  const raw = window.location.hash.replace(/^#/, "").trim();

  if (!raw) return { type: "home" };

  const parts = raw.split("/").filter(Boolean);

  if (parts[0] === "books" && parts[1]) {
    return {
      type: "books",
      category: decodeURIComponent(parts[1])
    };
  }

  if (parts[0] === "reader" && parts[1] && parts[2]) {
    return {
      type: "reader",
      category: decodeURIComponent(parts[1]),
      bookId: decodeURIComponent(parts[2]),
      mode: parts[3] ? decodeURIComponent(parts[3]) : "summary"
    };
  }

  return { type: "home" };
}

function closeBookRoute() {
  window.location.hash = "";
}

function goBackOneLevel() {
  const route = parseHashRoute();

  if (route.type === "reader") {
    setHashRoute(`books/${encodeURIComponent(route.category)}`);
    return;
  }

  closeBookRoute();
}

/* =========================================================
   FIREBASE CHECK
========================================================= */
function getDb() {
  if (!window.db) {
    throw new Error("Firebase Firestore belum siap. Periksa script Firebase di HTML.");
  }
  return window.db;
}

/* =========================================================
   FIRESTORE
========================================================= */
async function fetchBooksByCategory(categoryKey) {
  const cacheKey = "books_category_" + categoryKey;
  const cacheMaxAge = 10 * 60 * 1000; // 10 menit

  const cached = window.getCache ? window.getCache(cacheKey, cacheMaxAge) : null;
  if (cached) {
    return cached;
  }

  const db = getDb();

  const snapshot = await db
  .collection("books")
  .where("category", "==", categoryKey)
  .orderBy("createdAt", "desc")
  .get();

  const books = snapshot.docs.map((doc) => {
  const data = doc.data() || {};
  return {
    id: doc.id,
    title: data.title || "Tanpa Judul",
    category: data.category || "",
    status: data.status || "Umum",
    isPremium: data.isPremium === true,
    premiumBadgeText: data.premiumBadgeText || "Premium",
    homeImageUrl: data.homeImageUrl || "",
    globalImageUrl: data.globalImageUrl || "",
    listDescription: data.listDescription || "",
    description: data.description || "",
    summaryText: data.summaryText || "",
    content_summary: data.content_summary || "",
    referenceLink: data.referenceLink || "",
    pages: Array.isArray(data.pages) ? data.pages : [],
    createdAt: data.createdAt || null
  };
}).sort(function (a, b) {
  const aTime = a.createdAt && typeof a.createdAt.toMillis === 'function'
    ? a.createdAt.toMillis()
    : 0;
  const bTime = b.createdAt && typeof b.createdAt.toMillis === 'function'
    ? b.createdAt.toMillis()
    : 0;

  return bTime - aTime;
});

  const result = {
    category_key: categoryKey,
    category_title: formatCategoryTitle(categoryKey),
    books
  };

  if (window.saveCache) {
    window.saveCache(cacheKey, result);
  }

  return result;
}


async function fetchBookDetail(bookId) {
  const cacheKey = "book_detail_" + bookId;
  const cacheMaxAge = 30 * 60 * 1000; // 30 menit

  const cached = window.getCache ? window.getCache(cacheKey, cacheMaxAge) : null;
  if (cached) {
    return cached;
  }

  const db = getDb();
  const docRef = await db.collection("books").doc(bookId).get();

  if (!docRef.exists) {
    throw new Error("Buku tidak ditemukan.");
  }

  const data = docRef.data() || {};

  const result = {
    id: docRef.id,
    category_key: data.category || "",
    title: data.title || "Tanpa Judul",
    cover: data.homeImageUrl || "",
    globalImageUrl: data.globalImageUrl || "",
    status: data.status || "Umum",
    isPremium: data.isPremium === true,
    premiumBadgeText: data.premiumBadgeText || "Premium",
    listDescription: data.listDescription || "",
    description: data.description || "",
    summaryText: data.summaryText || "",
    content_summary: data.content_summary || "",
    referenceLink: data.referenceLink || "",
    pages: Array.isArray(data.pages) ? data.pages : []
  };

  if (window.saveCache) {
    window.saveCache(cacheKey, result);
  }

  return result;
}


async function fetchRandomRecommendations(currentBookId, categoryKey) {
  const db = getDb();

  const snapshot = await db
    .collection("books")
    .where("category", "==", categoryKey)
    .get();

  const recommendations = snapshot.docs
    .map((doc) => {
      const data = doc.data() || {};
      return {
        id: doc.id,
        title: data.title || "Tanpa Judul",
        category: data.category || categoryKey,
        status: data.status || "Umum",
        homeImageUrl: data.homeImageUrl || "",
        listDescription: data.listDescription || "",
        description: data.description || ""
      };
    })
    .filter((item) => item.id !== currentBookId);

  return shuffleArray(recommendations);
}

/* =========================================================
   HALAMAN DAFTAR BUKU
========================================================= */
function openBooksPage(categoryKey) {
  setHashRoute(`books/${encodeURIComponent(categoryKey)}`);
}

async function renderBooksPage(categoryKey) {
  try {
    renderLoading("Memuat daftar buku...");
    const data = await fetchBooksByCategory(categoryKey);

    const categoryTitle = data.category_title || "Daftar Buku";
    const books = Array.isArray(data.books) ? data.books : [];

    showRouteLayer();
    ensureRouteLayer().innerHTML = `
      <section class="book-fullscreen-page books-page-view">
        <div class="book-fullscreen-header">
          <button class="book-back-btn" type="button" onclick="closeBookRoute()">← Kembali</button>
          <div class="book-fullscreen-title">${escapeHtml(categoryTitle)}</div>
        </div>

        <div class="book-fullscreen-body">
         
    <div class="books-page-intro">
  <div class="refresh-section-head">
    <div>
      <h2>${escapeHtml(categoryTitle)}</h2>
      <p>Pilih judul buku yang ingin kamu baca.</p>
    </div>

    <button
      type="button"
      class="refresh-icon-btn"
      onclick="window.BookRefreshController && window.BookRefreshController.refreshBookList('${encodeURIComponent(categoryKey)}')"
      aria-label="Refresh daftar buku"
      title="Refresh daftar buku"
    >
      ↻
    </button>
  </div>
</div>

<div class="playlist-entry-wrap">
  <button
    class="playlist-entry-card"
    type="button"
    onclick="window.openPlaylistPage && window.openPlaylistPage('${encodeURIComponent(categoryKey)}')"
  >
    <div class="playlist-entry-icon">📖</div>
    <div class="playlist-entry-text">
      <div class="playlist-entry-title">Playlist</div>
      <div class="playlist-entry-subtitle">Baca full per episode</div>
    </div>
  </button>
</div>

          <div class="books-list-wrap">
    
            ${
              books.length
                ? books.map((book) => `
                    <button
                      class="books-list-item"
                      type="button"
                      onclick="chooseReadMode('${encodeURIComponent(categoryKey)}','${encodeURIComponent(book.id)}')"
                    >
                      <div class="books-list-cover">
                        ${
                          getBookCover(book)
                            ? `<img src="${escapeHtml(getBookCover(book))}" alt="${escapeHtml(book.title || "Cover Buku")}">`
                            : `<div class="books-cover-placeholder">📚</div>`
                        }
                      </div>
                      <div class="books-list-content">
  <h3>${escapeHtml(book.title || "Tanpa Judul")}</h3>
  <p>${escapeHtml(getBookListText(book))}</p>
  <div class="books-list-meta-row">
    <span class="books-list-badge">${escapeHtml(book.status || "Umum")}</span>
    ${getPremiumBadgeHtml(book)}
  </div>
</div>
    
                    </button>
                  `).join("")
                : `<div class="book-empty-state">Belum ada daftar buku untuk kategori ini.</div>`
            }
          </div>
        </div>
      </section>
    `;
  } catch (error) {
    renderError(error.message || "Gagal memuat daftar buku.");
  }
}

/* =========================================================
   MODAL PILIH MODE BACA
========================================================= */
async function chooseReadMode(categoryKeyEncoded, bookIdEncoded) {
  const categoryKey = decodeURIComponent(categoryKeyEncoded);
  const bookId = decodeURIComponent(bookIdEncoded);

  try {
    const book = await fetchBookDetail(bookId);

    if (book.isPremium && !isUserPremiumActive()) {
      showPremiumLockPrompt();
      return;
    }

    currentReadSelection = {
      categoryKey,
      bookId,
      mode: "summary"
    };

    if (isUserPremiumActive()) {
      setHashRoute(
        `reader/${encodeURIComponent(categoryKey)}/${encodeURIComponent(bookId)}/full`
      );
      return;
    }

    openReadModeModal();
  } catch (error) {
    alert(error.message || "Gagal membuka pilihan mode baca.");
  }
}


function ensureReadModeModal() {
  let modal = document.getElementById("readModeModal");
  if (modal) return modal;

  modal = document.createElement("div");
  modal.id = "readModeModal";
  modal.style.cssText = `
    position: fixed;
    inset: 0;
    background: rgba(0,0,0,0.45);
    display: none;
    align-items: center;
    justify-content: center;
    z-index: 99999;
    padding: 20px;
  `;

  modal.innerHTML = `
    <div style="
      width:100%;
      max-width:420px;
      background:#ffffff;
      border-radius:24px;
      padding:22px;
      box-shadow:0 20px 50px rgba(0,0,0,0.18);
    ">
      <h3 style="margin:0 0 10px;font-size:24px;color:#111827;">Pilih Mode Baca</h3>
      <p style="margin:0 0 14px;font-size:14px;line-height:1.7;color:#4b5563;">
        Pilih mode bacaan yang ingin kamu buka.
        <br><br>
        <strong>Baca Ringkasan</strong> langsung dibuka.
        <br>
        <strong>Baca Semua</strong> akan meminta konfirmasi pembayaran <strong>5600 poin</strong>.
      </p>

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
        <div><strong>Saldo kamu:</strong> <span id="readModeCurrentCoins">0</span> poin</div>
        <div><strong>Biaya baca semua:</strong> 5600 poin</div>
      </div>

      <div style="display:grid;gap:10px;">
        <button type="button" id="chooseSummaryBtn" style="
          border:none;
          border-radius:14px;
          padding:14px 16px;
          background:#1d4ed8;
          color:white;
          font-size:15px;
          font-weight:700;
          cursor:pointer;
        ">Baca Ringkasan</button>

        <button type="button" id="chooseFullBtn" style="
          border:none;
          border-radius:14px;
          padding:14px 16px;
          background:#ea580c;
          color:white;
          font-size:15px;
          font-weight:700;
          cursor:pointer;
        ">Baca Semua</button>

        <button type="button" id="cancelReadModeBtn" style="
          border:none;
          border-radius:14px;
          padding:14px 16px;
          background:#e5e7eb;
          color:#111827;
          font-size:15px;
          font-weight:700;
          cursor:pointer;
        ">Kembali</button>
      </div>
    </div>
  `;

  document.body.appendChild(modal);

  modal.addEventListener("click", (event) => {
    if (event.target === modal) {
      closeReadModeModal();
    }
  });

  modal.querySelector("#cancelReadModeBtn").addEventListener("click", closeReadModeModal);

  modal.querySelector("#chooseSummaryBtn").addEventListener("click", () => {
    proceedReadMode("summary");
  });

  modal.querySelector("#chooseFullBtn").addEventListener("click", () => {
    confirmReadAllPayment();
  });

  return modal;
}

function openReadModeModal() {
  const modal = ensureReadModeModal();
  const coinsEl = modal.querySelector("#readModeCurrentCoins");

  if (coinsEl && typeof window.formatCoins === "function" && typeof window.getCoins === "function") {
    coinsEl.textContent = window.formatCoins(window.getCoins());
  }

  modal.style.display = "flex";
}

function closeReadModeModal() {
  const modal = ensureReadModeModal();
  modal.style.display = "none";
}

/* =========================================================
   MODAL KONFIRMASI BAYAR
========================================================= */
function ensurePaymentConfirmModal() {
  let modal = document.getElementById("paymentConfirmModal");
  if (modal) return modal;

  modal = document.createElement("div");
  modal.id = "paymentConfirmModal";
  modal.style.cssText = `
    position: fixed;
    inset: 0;
    background: rgba(0,0,0,0.5);
    display: none;
    align-items: center;
    justify-content: center;
    z-index: 100000;
    padding: 20px;
  `;

  modal.innerHTML = `
    <div style="
      width:100%;
      max-width:400px;
      background:#ffffff;
      border-radius:24px;
      padding:22px;
      box-shadow:0 20px 50px rgba(0,0,0,0.2);
    ">
      <h3 style="margin:0 0 10px;font-size:23px;color:#111827;">Konfirmasi Pembayaran</h3>
      <p style="margin:0 0 16px;font-size:15px;line-height:1.8;color:#4b5563;">
        Apakah kamu yakin ingin membayar <strong>5600 poin</strong> untuk membuka <strong>Baca Semua</strong>?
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
        <div><strong>Saldo saat ini:</strong> <span id="paymentConfirmCoins">0</span> poin</div>
      </div>

      <div id="paymentConfirmError" style="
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

      <div style="display:grid;gap:10px;">
        <button type="button" id="confirmPayYesBtn" style="
          border:none;
          border-radius:14px;
          padding:14px 16px;
          background:#16a34a;
          color:white;
          font-size:15px;
          font-weight:700;
          cursor:pointer;
        ">Ya</button>

        <button type="button" id="confirmPayNoBtn" style="
          border:none;
          border-radius:14px;
          padding:14px 16px;
          background:#e5e7eb;
          color:#111827;
          font-size:15px;
          font-weight:700;
          cursor:pointer;
        ">Tidak</button>
      </div>
    </div>
  `;

  document.body.appendChild(modal);

  modal.addEventListener("click", (event) => {
    if (event.target === modal) {
      closePaymentConfirmModal();
    }
  });

  modal.querySelector("#confirmPayNoBtn").addEventListener("click", closePaymentConfirmModal);
  modal.querySelector("#confirmPayYesBtn").addEventListener("click", proceedPaidReadAll);

  return modal;
}

function openPaymentConfirmModal() {
  const modal = ensurePaymentConfirmModal();
  const coinsEl = modal.querySelector("#paymentConfirmCoins");
  const errorBox = modal.querySelector("#paymentConfirmError");

  if (coinsEl && typeof window.formatCoins === "function" && typeof window.getCoins === "function") {
    coinsEl.textContent = window.formatCoins(window.getCoins());
  }

  if (errorBox) {
    errorBox.style.display = "none";
    errorBox.textContent = "";
  }

  modal.style.display = "flex";
}

function closePaymentConfirmModal() {
  const modal = ensurePaymentConfirmModal();
  modal.style.display = "none";
}

function confirmReadAllPayment() {
  closeReadModeModal();

  if (isUserPremiumActive()) {
    proceedReadMode("full");
    return;
  }

  openPaymentConfirmModal();
}

function proceedPaidReadAll() {
  if (typeof window.hasEnoughCoins !== "function" || typeof window.spendCoins !== "function") {
    alert("Sistem poin belum siap.");
    return;
  }

  const modal = ensurePaymentConfirmModal();
  const errorBox = modal.querySelector("#paymentConfirmError");

  if (!window.hasEnoughCoins(READ_COST)) {
    if (errorBox) {
      errorBox.style.display = "block";
      errorBox.textContent = "Poin kamu belum cukup untuk membuka Baca Semua.";
    }
    return;
  }

  const spendResult = window.spendCoins(READ_COST);

  if (!spendResult.success) {
    if (errorBox) {
      errorBox.style.display = "block";
      errorBox.textContent = "Gagal memotong poin. Silakan coba lagi.";
    }
    return;
  }

  closePaymentConfirmModal();

  setHashRoute(
    `reader/${encodeURIComponent(currentReadSelection.categoryKey)}/${encodeURIComponent(currentReadSelection.bookId)}/full`
  );
}

function proceedReadMode(mode) {
  closeReadModeModal();

  setHashRoute(
    `reader/${encodeURIComponent(currentReadSelection.categoryKey)}/${encodeURIComponent(currentReadSelection.bookId)}/${encodeURIComponent(mode)}`
  );
}

/* =========================================================
   REKOMENDASI SLIDER
========================================================= */
function stopReaderRecommendationSlider() {
  if (recommendationInterval) {
    clearInterval(recommendationInterval);
    recommendationInterval = null;
  }
  currentRecommendationIndex = 0;
}



 function initReaderRecommendationSlider() {
  stopReaderRecommendationSlider();

  const track = document.getElementById("readerRecommendationTrack");
  if (!track) return;

  currentRecommendationIndex = 0;
  track.style.transform = "none";
}

/* =========================================================
   HALAMAN READER
========================================================= */
async function renderReaderPage(categoryKey, bookId, mode = "summary") {
  try {
    renderLoading("Memuat isi buku...");

    const book = await fetchBookDetail(bookId);
    if (book.isPremium && !isUserPremiumActive()) {
  closeBookRoute();
  showPremiumLockPrompt();
  return;
}
    const recommendations = await fetchRandomRecommendations(bookId, categoryKey);

    const modeLabel = mode === "summary" ? "Ringkasan" : "Baca Semua";
    const listDescription = book.listDescription || book.description || "";
    const summaryText = book.summaryText || book.content_summary || "";
    const referenceLink = String(book.referenceLink || "").trim();
    const pages = Array.isArray(book.pages) ? book.pages : [];

currentBookDetail = book;
currentReadMode = mode;
currentBookPages = pages;
currentBookPageIndex = 0;

    let contentHtml = "";
    let pageSwitcherHtml = "";
    let referenceHtml = "";
    let recommendationHtml = "";

    if (mode === "summary") {
      contentHtml = `
        <div class="reader-book-summary" style="
          font-size:16px;
          line-height:1.95;
          color:#374151;
          font-weight:400;
          overflow-x:hidden;
        ">
          ${buildParagraphs(summaryText || "Ringkasan belum tersedia.")}
        </div>
      `;
    } else {
      if (!pages.length) {
        contentHtml = `
          <p style="margin:0 0 18px;font-size:16px;line-height:1.95;font-weight:400;color:#374151;">
            Isi lengkap buku belum tersedia.
          </p>
        `;
      } else {
        pageSwitcherHtml = `
          <div class="reader-page-switcher" style="
            display:flex;
            align-items:center;
            justify-content:center;
            gap:12px;
            margin:28px 0 18px;
            flex-wrap:nowrap;
          ">
            <button type="button" onclick="goPrevBookPage()" style="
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

            <div id="readerPageLabel" style="
              min-width:170px;
              text-align:center;
              padding:10px 16px;
              border-radius:12px;
              background:#f3f4f6;
              color:#111827;
              font-size:15px;
              font-weight:600;
            ">
              Halaman 1 dari ${pages.length}
            </div>

            <button type="button" onclick="goNextBookPage()" style="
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
        `;

        contentHtml = `
  <div id="readerPageContent" style="overflow-x:hidden;">
    ${renderBookPageContent(0)}
  </div>
`;
      }
    }

    referenceHtml = `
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
        ">
          ${
            referenceLink
                  ? `<a href="${escapeHtml(referenceLink)}" rel="noopener noreferrer" style="color:#1d4ed8;font-weight:600;text-decoration:none;">${escapeHtml(referenceLink)}</a>`
                : `<span>-</span>`
          }
        </div>
      </div>
    `;

    recommendationHtml = `
      <div class="reader-recommendation-box" style="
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
  ">Cerita Lainnya</div>

  <button
    type="button"
    class="refresh-icon-btn"
    onclick="window.BookRefreshController && window.BookRefreshController.refreshBookRecommendations('${encodeURIComponent(categoryKey)}','${encodeURIComponent(bookId)}')"
    aria-label="Refresh rekomendasi buku"
    title="Refresh rekomendasi buku"
  >
    ↻
  </button>
</div>

        ${
          recommendations.length
            ? `
                              <div class="reader-recommendation-scroll">
                <div id="readerRecommendationTrack" style="
                  display:flex;
                  gap:12px;
                  transition:none;
                  will-change:auto;
                ">
                  ${recommendations.map((item) => `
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
                            ? `<img src="${escapeHtml(item.homeImageUrl)}" alt="${escapeHtml(item.title || "Cerita")}" style="width:100%;height:100%;object-fit:cover;display:block;">`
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
                          ${escapeHtml(item.title || "Tanpa Judul")}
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
  ${escapeHtml(getBookListText(item))}
</div>
                      </div>
                    </button>
                  `).join("")}
                </div>
              </div>
            `
            : `
              <div style="
                font-size:14px;
                line-height:1.7;
                color:#6b7280;
              ">
                Belum ada rekomendasi cerita lainnya.
              </div>
            `
        }
      </div>
    `;

    stopReaderRecommendationSlider();

    showRouteLayer();
    ensureRouteLayer().innerHTML = `
      <section class="book-fullscreen-page reader-page-view">
        <div class="book-fullscreen-header">
          <button class="book-back-btn" type="button" onclick="goBackOneLevel()">← Kembali</button>
          <div class="book-fullscreen-title">${escapeHtml(book.title || "Baca Buku")}</div>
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
              ">${escapeHtml(book.status || "Umum")}</span>

              <span style="
                display:inline-flex;
                align-items:center;
                padding:10px 16px;
                border-radius:999px;
                background:#ede9fe;
                color:#5b21b6;
                font-size:15px;
                font-weight:700;
              ">${escapeHtml(modeLabel)}</span>
            </div>
    
            <div class="reader-book-content" style="overflow-x:hidden;">
              ${contentHtml}
            </div>

            ${pageSwitcherHtml}
            ${referenceHtml}
            ${recommendationHtml}
          </div>
        </div>
      </section>
    `;

    scrollReaderToTop("auto");

    setTimeout(() => {
      scrollReaderToTop("auto");
      initReaderRecommendationSlider();
    }, 120);
  } catch (error) {
    renderError(error.message || "Gagal memuat isi buku.");
  }
}

function renderBookPageContent(pageIndex) {
  if (!currentBookDetail) return "";

  const selectedPage = currentBookPages[pageIndex] || {};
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
      ">${escapeHtml(currentBookDetail.title || "Tanpa Judul")}</h1>

      ${
        currentBookDetail.cover
          ? `
            <div class="reader-book-cover" style="
              width:100%;
              margin-bottom:20px;
              border-radius:24px;
              overflow:hidden;
              background:#e5e7eb;
            ">
              <img
                src="${escapeHtml(currentBookDetail.cover)}"
                alt="${escapeHtml(currentBookDetail.title || "Cover Buku")}"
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


function showBookPage(pageIndex) {
  if (!Array.isArray(currentBookPages) || !currentBookPages.length) return;
  if (pageIndex < 0 || pageIndex >= currentBookPages.length) return;

  currentBookPageIndex = pageIndex;

  const contentTarget = document.getElementById("readerPageContent");
  const labelTarget = document.getElementById("readerPageLabel");

  if (contentTarget) {
    contentTarget.innerHTML = renderBookPageContent(pageIndex);
  }

  if (labelTarget) {
    labelTarget.textContent = `Halaman ${pageIndex + 1} dari ${currentBookPages.length}`;
  }

  scrollReaderToTop("smooth");
}

function goPrevBookPage() {
  if (!currentBookPages.length) return;
  const nextIndex = currentBookPageIndex - 1;
  if (nextIndex < 0) return;
  showBookPage(nextIndex);
}

function goNextBookPage() {
  if (!currentBookPages.length) return;
  const nextIndex = currentBookPageIndex + 1;
  if (nextIndex >= currentBookPages.length) return;
  showBookPage(nextIndex);
}

/* =========================================================
   ROUTER
========================================================= */
async function handleBookRoute() {
  const route = parseHashRoute();

  if (route.type === "home") {
    hideRouteLayer();
    return;
  }

  if (route.type === "books") {
    await renderBooksPage(route.category);
    return;
  }

  if (route.type === "reader") {
    await renderReaderPage(route.category, route.bookId, route.mode);
    return;
  }

  hideRouteLayer();
}

async function chooseReadModeFromGlobal(categoryKey, bookId) {
  try {
    const book = await fetchBookDetail(bookId);

    if (book.isPremium && !isUserPremiumActive()) {
      showPremiumLockPrompt();
      return;
    }

    currentReadSelection = {
      categoryKey,
      bookId,
      mode: "summary"
    };

    if (isUserPremiumActive()) {
      setHashRoute(
        `reader/${encodeURIComponent(categoryKey)}/${encodeURIComponent(bookId)}/full`
      );
      return;
    }

    openReadModeModal();
  } catch (error) {
    alert(error.message || "Gagal membuka pilihan mode baca.");
  }
}

/* =========================================================
   EVENT
========================================================= */
categoryButtons.forEach((button) => {
  button.addEventListener("click", () => {
    const categoryKey = button.dataset.category;
    if (!categoryKey) return;
    openBooksPage(categoryKey);
  });
});

window.addEventListener("hashchange", handleBookRoute);
document.addEventListener("DOMContentLoaded", handleBookRoute);

/* =========================================================
   GLOBAL
========================================================= */
window.closeBookRoute = closeBookRoute;
window.goBackOneLevel = goBackOneLevel;
window.chooseReadMode = chooseReadMode;
window.showBookPage = showBookPage;
window.goPrevBookPage = goPrevBookPage;
window.goNextBookPage = goNextBookPage;
window.openReadModeModal = openReadModeModal;
window.closeReadModeModal = closeReadModeModal;
window.chooseReadModeFromGlobal = chooseReadModeFromGlobal;
window.BookRefreshBridge = {
  fetchBooksByCategory,
  fetchRandomRecommendations,
  getBookListText,
  getBookCover,
  chooseReadMode,
  initReaderRecommendationSlider,
  stopReaderRecommendationSlider
};