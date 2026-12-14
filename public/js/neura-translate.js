/* =========================================================
   Neura AI — Global Google Translate Library Bridge
   Applies full-page translation (ID, EN, ZH, JA) across all pages
   without any manual translation dataset or visible Google UI.
   ========================================================= */
(function () {
  if (window.NeuraTranslate) return;

  const GT_MAP = { ID: 'id', EN: 'en', ZH: 'zh-CN', JA: 'ja' };

  // Inject CSS to hide all Google Translate banners/tooltips
  const style = document.createElement('style');
  style.textContent =
    '.goog-te-banner-frame.skiptranslate, iframe.skiptranslate, .VIpgJd-ZVi9od-ORHb-OEVmcd, ' +
    '.goog-te-gadget-icon, #goog-gt-tt, .goog-te-balloon-frame, .goog-te-spinner-pos { ' +
    'display: none !important; visibility: hidden !important; height: 0 !important; } ' +
    'html, body { top: 0 !important; }';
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
