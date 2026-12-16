/* =========================================================
   Neura AI — Global Google Translate Library Bridge
   Applies full-page translation (ID, EN, ZH, JA) across all pages
   without any manual translation dataset or visible Google UI.
   ========================================================= */
(function () {
  if (window.NeuraTranslate) return;

  const GT_MAP = { ID: 'id', EN: 'en', ZH: 'zh-CN', JA: 'ja' };

  // Inject CSS to hide all Google Translate banners/tooltips + theme-aware language dropdown
  const style = document.createElement('style');
  style.textContent =
    '.goog-te-banner-frame.skiptranslate, iframe.skiptranslate, .VIpgJd-ZVi9od-ORHb-OEVmcd, ' +
    '.goog-te-gadget-icon, #goog-gt-tt, .goog-te-balloon-frame, .goog-te-spinner-pos { ' +
    'display: none !important; visibility: hidden !important; height: 0 !important; } ' +
    'html, body { top: 0 !important; } ' +
    '#lang-dropdown-menu, #app-lang-dropdown-menu { ' +
    'background: #FFFFFF !important; border-color: #DCD6C8 !important; color: #1F1E1D !important; } ' +
    '[data-theme="dark"] #lang-dropdown-menu, [data-theme="dark"] #app-lang-dropdown-menu { ' +
    'background: #282622 !important; border-color: #44413B !important; color: #EDEBE6 !important; ' +
    'box-shadow: 0 12px 32px rgba(0,0,0,0.45) !important; } ' +
    '#lang-dropdown-menu button, #app-lang-dropdown-menu button { ' +
    'color: inherit !important; transition: background 150ms ease, color 150ms ease !important; } ' +
    '#lang-dropdown-menu button:hover, #app-lang-dropdown-menu button:hover { ' +
    'background: rgba(168, 75, 47, 0.10) !important; color: #A84B2F !important; } ' +
    '[data-theme="dark"] #lang-dropdown-menu button:hover, [data-theme="dark"] #app-lang-dropdown-menu button:hover { ' +
    'background: rgba(232, 144, 111, 0.14) !important; color: #E8906F !important; }';
  document.head.appendChild(style);

  // Inject hidden container
  function ensureContainer() {
    if (!document.getElementById('google_translate_element') && document.body) {
      const div = document.createElement('div');
      div.id = 'google_translate_element';
      div.style.display = 'none';
      document.body.appendChild(div);
    }
  }

  window.googleTranslateElementInit = function () {
    ensureContainer();
    if (window.google && window.google.translate) {
      new window.google.translate.TranslateElement({
        pageLanguage: 'id',
        includedLanguages: 'id,en,zh-CN,ja',
        autoDisplay: false
      }, 'google_translate_element');
    }
  };

  function setLanguage(lang) {
    const upper = String(lang || 'ID').toUpperCase();
    const code = GT_MAP[upper] ? upper : 'ID';
    try {
      localStorage.setItem('neura_lang', code.toLowerCase());
    } catch (e) {}

    if (code === 'ID') {
      document.cookie = 'googtrans=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/';
      document.documentElement.lang = 'id';
      if (
        document.documentElement.classList.contains('translated-ltr') ||
        document.documentElement.classList.contains('translated-rtl')
      ) {
        window.location.reload();
      }
      return 'ID';
    }

    const gtTarget = GT_MAP[code];
    document.cookie = 'googtrans=/id/' + gtTarget + '; path=/';
    const gtSelect = document.querySelector('.goog-te-combo');
    if (gtSelect) {
      gtSelect.value = gtTarget;
      gtSelect.dispatchEvent(new Event('change'));
    }
    document.documentElement.lang = code.toLowerCase();
    return code;
  }

  window.NeuraTranslate = { setLanguage: setLanguage };

  function init() {
    ensureContainer();
    if (!document.querySelector('script[src*="translate_a/element.js"]')) {
      const s = document.createElement('script');
      s.src = 'https://translate.google.com/translate_a/element.js?cb=googleTranslateElementInit';
      s.async = true;
      document.body.appendChild(s);
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
