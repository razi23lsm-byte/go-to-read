document.addEventListener('DOMContentLoaded', function () {
  injectSettingsUI();

  const settingsModal = document.getElementById('settingsModal');
  const openSettingsBtn = document.getElementById('openSettingsBtn');
  const closeSettingsBtn = document.getElementById('closeSettingsBtn');

  function injectSettingsUI() {
    if (document.getElementById('settingsModal')) return;

    const html = `
      <div id="settingsModal" aria-hidden="true">
        <div class="settings-sheet" role="dialog" aria-modal="true" aria-labelledby="settingsTitle">
          <div class="drag-line"></div>

          <div class="settings-header">
            <div>
              <h3 id="settingsTitle">Pengaturan</h3>
              <p>Informasi aplikasi dan halaman kebijakan.</p>
            </div>
            <button class="icon-close-btn" id="closeSettingsBtn" type="button" aria-label="Tutup pengaturan">×</button>
          </div>

          <div class="settings-list-block" id="settingsListBlock">
  <a class="policy-link-item" href="legal-pages/privacy-policy.html?back=settings">
    <span>🛡️</span>
    <div>
      <strong>Kebijakan Privasi</strong>
      <small>Halaman informasi privasi aplikasi.</small>
    </div>
  </a>

  <a class="policy-link-item" href="legal-pages/terms.html?back=settings">
    <span>📄</span>
    <div>
      <strong>Syarat & Ketentuan</strong>
      <small>Aturan penggunaan aplikasi dan langganan premium.</small>
    </div>
  </a>

  <a class="policy-link-item" href="legal-pages/about.html?back=settings">
    <span>ℹ️</span>
    <div>
      <strong>About</strong>
      <small>Informasi singkat tentang aplikasi Go To Read.</small>
    </div>
  </a>
</div>
    
    
        </div>
      </div>
    `;

    document.body.insertAdjacentHTML('beforeend', html);
  }

  function openSettings() {
    const modal = document.getElementById('settingsModal');
    if (!modal) return;
    modal.classList.add('open');
    modal.setAttribute('aria-hidden', 'false');
    document.body.classList.add('settings-open');
  }

  function closeSettings() {
    const modal = document.getElementById('settingsModal');
    if (!modal) return;
    modal.classList.remove('open');
    modal.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('settings-open');
  }

  if (openSettingsBtn) {
    openSettingsBtn.addEventListener('click', openSettings);
  }

  document.addEventListener('click', function (event) {
    if (event.target && event.target.id === 'closeSettingsBtn') {
      closeSettings();
      return;
    }

    const modal = document.getElementById('settingsModal');
    if (event.target === modal) {
      closeSettings();
    }
  });

  document.addEventListener('keydown', function (event) {
    if (event.key === 'Escape') {
      closeSettings();
    }
  });
});