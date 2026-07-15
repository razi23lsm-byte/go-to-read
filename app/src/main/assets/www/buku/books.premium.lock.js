(function () {
  function ensurePremiumLockModal() {
    let modal = document.getElementById("bookPremiumLockModal");
    if (modal) return modal;

    modal = document.createElement("div");
    modal.id = "bookPremiumLockModal";
    modal.className = "book-premium-lock-modal";

    modal.innerHTML = `
      <div class="book-premium-lock-sheet">
        <div class="book-premium-lock-icon">★</div>
        <h3>Buku Premium</h3>
        <p>
          Buku ini khusus untuk pelanggan premium.
          Silakan berlangganan untuk membuka akses buku premium dan fitur khusus lainnya.
        </p>

        <div class="book-premium-lock-actions">
          <button type="button" class="book-premium-lock-secondary" id="closeBookPremiumLockBtn">
            Tutup
          </button>
          <button type="button" class="book-premium-lock-primary" id="openBookPremiumSubscribeBtn">
            Berlangganan Sekarang
          </button>
        </div>
      </div>
    `;

    document.body.appendChild(modal);

    modal.addEventListener("click", function (event) {
      if (event.target === modal) {
        modal.classList.remove("open");
      }
    });

    modal.querySelector("#closeBookPremiumLockBtn").addEventListener("click", function () {
      modal.classList.remove("open");
    });

    modal.querySelector("#openBookPremiumSubscribeBtn").addEventListener("click", function () {
      modal.classList.remove("open");

      const premiumBtn = document.getElementById("openSubscribeBtn");
      if (premiumBtn) {
        premiumBtn.click();
      }
    });

    return modal;
  }

  window.BookPremiumLock = {
    open: function () {
      const modal = ensurePremiumLockModal();
      modal.classList.add("open");
    },
    close: function () {
      const modal = ensurePremiumLockModal();
      modal.classList.remove("open");
    }
  };
})();