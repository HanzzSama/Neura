(function () {
  'use strict';

  var COOLDOWN_KEY = 'neura_verify_resend_until';
  var MINIMIZED_KEY = 'neura_verify_banner_min';
  var COOLDOWN_SECONDS = 60;
  var POLL_MS = 12000;

  var state = {
    verified: true,
    email: '',
    displayName: '',
    provider: 'password',
    minimized: false,
    checking: false,
    sending: false,
    lastUnlockedToastShown: false,
    activeGateFeature: ''
  };

  var cooldownTimer = null;
  var pollTimer = null;

  function escapeHtml(str) {
    return String(str || '').replace(/[&<>"']/g, function (c) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c];
    });
  }

  function getCachedUser() {
    try {
      var raw = localStorage.getItem('neura_auth_user');
      return raw ? JSON.parse(raw) : null;
    } catch (_) {
      return null;
    }
  }

  function setCachedVerified(val) {
    try {
      var raw = localStorage.getItem('neura_auth_user');
      if (!raw) return;
      var obj = JSON.parse(raw);
      obj.emailVerified = Boolean(val);
      localStorage.setItem('neura_auth_user', JSON.stringify(obj));
    } catch (_) {}
  }

  function getCooldownRemaining() {
    try {
      var until = Number(localStorage.getItem(COOLDOWN_KEY) || 0);
      var diff = Math.ceil((until - Date.now()) / 1000);
      return diff > 0 ? diff : 0;
    } catch (_) {
      return 0;
    }
  }

  function startCooldown(seconds) {
    try {
      localStorage.setItem(COOLDOWN_KEY, String(Date.now() + (seconds || COOLDOWN_SECONDS) * 1000));
    } catch (_) {}
    tickCooldown();
  }

  function tickCooldown() {
    if (cooldownTimer) {
      clearInterval(cooldownTimer);
      cooldownTimer = null;
    }
    updateResendButtons();
    if (getCooldownRemaining() <= 0) return;
    cooldownTimer = setInterval(function () {
      updateResendButtons();
      if (getCooldownRemaining() <= 0) {
        clearInterval(cooldownTimer);
        cooldownTimer = null;
      }
    }, 1000);
  }

  function notify(msg, type) {
    if (typeof window.showToast === 'function') {
      window.showToast(msg, type || 'info');
      return;
    }
    console.log('[NeuraVerifyHub]', msg);
  }

  function readAuthStateFromEnv() {
    if (window.NeuraAuthState && typeof window.NeuraAuthState.isEmailVerified === 'boolean') {
      state.verified = window.NeuraAuthState.isEmailVerified;
      state.email = window.NeuraAuthState.email || state.email;
      state.displayName = window.NeuraAuthState.displayName || state.displayName;
      state.provider = window.NeuraAuthState.provider || state.provider;
      return;
    }
    var cached = getCachedUser();
    if (cached && cached.email) {
      state.email = cached.email;
      state.displayName = cached.name || cached.email.split('@')[0];
      state.provider = cached.authProvider || 'password';
      state.verified = state.provider !== 'password' ? true : cached.emailVerified === true;
    } else {
      state.verified = true;
    }
  }

  function isSpecialRole() {
    try {
      var role = localStorage.getItem('neura_user_role') || '';
      if (role === 'Admin' || role === 'Nakes') return true;
      if (localStorage.getItem('neura_admin_authenticated') === 'true') return true;
      if (localStorage.getItem('neura_nakes_session')) return true;
    } catch (_) {}
    return false;
  }

  function isVerified() {
    if (isSpecialRole()) return true;
    return Boolean(state.verified);
  }

  function applyDocumentFlags() {
    var ok = isVerified();
    document.documentElement.classList.toggle('neura-email-unverified', !ok);
    document.documentElement.classList.toggle('neura-email-verified', ok);
  }

  function ensureBannerMounted() {
    var wrap = document.getElementById('vh-composer-banner-wrap');
    if (wrap) return wrap;
    var inputContainer = document.querySelector('.floating-input-container');
    if (!inputContainer) return null;
    wrap = document.createElement('div');
    wrap.id = 'vh-composer-banner-wrap';
    wrap.className = 'vh-composer-banner-wrap';
    wrap.hidden = true;
    inputContainer.insertBefore(wrap, inputContainer.firstChild);
    return wrap;
  }

  function ensureModalMounted() {
    var overlay = document.getElementById('vh-gate-modal-overlay');
    if (overlay) return overlay;
    overlay = document.createElement('div');
    overlay.id = 'vh-gate-modal-overlay';
    overlay.className = 'vh-modal-overlay';
    overlay.hidden = true;
    overlay.innerHTML =
      '<div class="vh-modal" role="dialog" aria-modal="true" aria-labelledby="vh-modal-title">' +
        '<div class="vh-modal-icon">' +
          '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' +
            '<rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect>' +
            '<path d="M7 11V7a5 5 0 0 1 10 0v4"></path>' +
          '</svg>' +
        '</div>' +
        '<h3 id="vh-modal-title">Verifikasi Email untuk Membuka Fitur Ini</h3>' +
        '<p id="vh-modal-desc">Fitur ini memerlukan akun email terverifikasi agar data kesehatan Anda tetap aman dan tersinkronisasi.</p>' +
        '<ul class="vh-modal-list">' +
          '<li>Skrining &amp; prediksi 32 biomarker Alzheimer</li>' +
          '<li>Generate &amp; ekspor dokumen konsultasi</li>' +
          '<li>Sinkronisasi riwayat &amp; perlindungan akun penuh</li>' +
        '</ul>' +
        '<div class="vh-modal-actions">' +
          '<button type="button" class="vh-btn vh-btn-ghost" data-vh-action="close-modal">Nanti Saja</button>' +
          '<button type="button" class="vh-btn vh-btn-ghost" data-vh-action="check">Cek Status</button>' +
          '<button type="button" class="vh-btn vh-btn-primary" data-vh-action="resend">Kirim Ulang Link</button>' +
        '</div>' +
      '</div>';
    overlay.addEventListener('click', function (e) {
      if (e.target === overlay) closeGateModal();
    });
    document.body.appendChild(overlay);
    return overlay;
  }

  function renderBanner() {
    var wrap = ensureBannerMounted();
    if (!wrap) return;
    if (isVerified() || !state.email) {
      wrap.hidden = true;
      wrap.innerHTML = '';
      return;
    }
    wrap.hidden = false;
    if (state.minimized) {
      wrap.innerHTML =
        '<button type="button" class="vh-pill-btn" data-vh-action="expand-banner" title="Tampilkan info verifikasi email">' +
          '<span class="vh-pill-dot"></span>' +
          '<span>Verifikasi Email</span>' +
        '</button>';
      return;
    }
    var rem = getCooldownRemaining();
    var resendLabel = state.sending ? 'Mengirim...' : (rem > 0 ? 'Kirim Ulang (' + rem + 'd)' : 'Kirim Ulang');
    var checkLabel = state.checking ? 'Memeriksa...' : 'Cek Status';
    wrap.innerHTML =
      '<div class="vh-banner" role="status" aria-live="polite">' +
        '<div class="vh-banner-left">' +
          '<span class="vh-banner-icon">' +
            '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">' +
              '<rect x="2" y="4" width="20" height="16" rx="2"></rect>' +
              '<path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"></path>' +
            '</svg>' +
          '</span>' +
          '<div class="vh-banner-text">' +
            '<strong>Email belum diverifikasi</strong> ' +
            '<span>(' + escapeHtml(state.email) + ') — fitur prediksi &amp; dokumen dikunci.</span>' +
          '</div>' +
        '</div>' +
        '<div class="vh-banner-actions">' +
          '<button type="button" class="vh-btn vh-btn-primary" data-vh-action="resend"' + (state.sending || rem > 0 ? ' disabled' : '') + '>' + resendLabel + '</button>' +
          '<button type="button" class="vh-btn vh-btn-ghost" data-vh-action="check"' + (state.checking ? ' disabled' : '') + '>' + checkLabel + '</button>' +
          '<button type="button" class="vh-icon-close" data-vh-action="minimize-banner" aria-label="Sembunyikan banner sementara" title="Perkecil">' +
            '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><line x1="5" y1="12" x2="19" y2="12"/></svg>' +
          '</button>' +
        '</div>' +
      '</div>';
  }

  function renderSidebarBadge() {
    var roleEl = document.getElementById('sidebar-user-role');
    if (!roleEl) return;
    var existing = document.getElementById('vh-sidebar-verify-badge');
    if (!existing) {
      existing = document.createElement('span');
      existing.id = 'vh-sidebar-verify-badge';
      roleEl.parentNode.appendChild(existing);
    }
    if (!state.email) {
      existing.style.display = 'none';
      return;
    }
    existing.style.display = 'inline-flex';
    if (isVerified()) {
      existing.className = 'vh-sidebar-badge is-verified';
      existing.textContent = 'Terverifikasi';
    } else {
      existing.className = 'vh-sidebar-badge is-unverified';
      existing.textContent = 'Belum Verifikasi';
    }
  }

  function renderProfileCard() {
    var subpanel = document.getElementById('subpanel-profile');
    if (!subpanel) return;
    var section = subpanel.querySelector('.settings-section') || subpanel;
    var card = document.getElementById('vh-profile-verify-card');
    if (!card) {
      card = document.createElement('div');
      card.id = 'vh-profile-verify-card';
      section.appendChild(card);
    }
    if (!state.email) {
      card.style.display = 'none';
      return;
    }
    card.style.display = 'flex';
    var ok = isVerified();
    var rem = getCooldownRemaining();
    var resendLabel = state.sending ? 'Mengirim...' : (rem > 0 ? 'Kirim Ulang (' + rem + 'd)' : 'Kirim Ulang Link');
    var checkLabel = state.checking ? 'Memeriksa...' : 'Saya Sudah Verifikasi';

    card.className = 'vh-profile-card ' + (ok ? 'is-verified' : 'is-unverified');
    if (ok) {
      card.innerHTML =
        '<div class="vh-profile-card-head">' +
          '<div class="vh-profile-card-title">Status Verifikasi Email</div>' +
          '<span class="vh-status-chip is-verified">Terverifikasi</span>' +
        '</div>' +
        '<p class="vh-profile-card-desc">Email <strong>' + escapeHtml(state.email) + '</strong> sudah aktif. Seluruh fitur skrining 32 biomarker dan dokumen konsultasi siap digunakan.</p>' +
        '<div class="vh-checklist">' +
          '<span class="vh-check-item is-done">&#10003; Daftar Akun</span>' +
          '<span class="vh-check-item is-done">&#10003; Verifikasi Email</span>' +
          '<span class="vh-check-item is-done">&#10003; Semua Fitur Terbuka</span>' +
        '</div>';
    } else {
      card.innerHTML =
        '<div class="vh-profile-card-head">' +
          '<div class="vh-profile-card-title">Status Verifikasi Email</div>' +
          '<span class="vh-status-chip is-unverified">Belum Terverifikasi</span>' +
        '</div>' +
        '<p class="vh-profile-card-desc">Verifikasi <strong>' + escapeHtml(state.email) + '</strong> untuk membuka fitur prediksi XGBoost, generate dokumen, dan sinkronisasi penuh.</p>' +
        '<div class="vh-checklist">' +
          '<span class="vh-check-item is-done">&#10003; Daftar Akun</span>' +
          '<span class="vh-check-item">&#9675; Verifikasi Email</span>' +
          '<span class="vh-check-item">&#9675; Semua Fitur Terbuka</span>' +
        '</div>' +
        '<div class="vh-profile-card-actions">' +
          '<button type="button" class="vh-btn vh-btn-primary" data-vh-action="resend"' + (state.sending || rem > 0 ? ' disabled' : '') + '>' + resendLabel + '</button>' +
          '<button type="button" class="vh-btn vh-btn-ghost" data-vh-action="check"' + (state.checking ? ' disabled' : '') + '>' + checkLabel + '</button>' +
        '</div>';
    }
  }

  function updateResendButtons() {
    var rem = getCooldownRemaining();
    document.querySelectorAll('[data-vh-action="resend"]').forEach(function (btn) {
      btn.disabled = Boolean(state.sending || rem > 0);
      var isProfileOrModal = Boolean(btn.closest('.vh-profile-card, .vh-modal'));
      if (state.sending) {
        btn.textContent = 'Mengirim...';
      } else if (rem > 0) {
        btn.textContent = (isProfileOrModal ? 'Kirim Ulang Link (' : 'Kirim Ulang (') + rem + 'd)';
      } else {
        btn.textContent = isProfileOrModal ? 'Kirim Ulang Link' : 'Kirim Ulang';
      }
    });
    document.querySelectorAll('[data-vh-action="check"]').forEach(function (btn) {
      btn.disabled = Boolean(state.checking);
      if (state.checking) {
        btn.textContent = 'Memeriksa...';
      } else {
        btn.textContent = btn.closest('.vh-profile-card') ? 'Saya Sudah Verifikasi' : 'Cek Status';
      }
    });
  }

  function renderAll() {
    applyDocumentFlags();
    renderBanner();
    renderSidebarBadge();
    renderProfileCard();
    updateResendButtons();
  }

  function openGateModal(featureLabel) {
    state.activeGateFeature = featureLabel || 'Fitur ini';
    var overlay = ensureModalMounted();
    var titleEl = document.getElementById('vh-modal-title');
    var descEl = document.getElementById('vh-modal-desc');
    if (titleEl) titleEl.textContent = 'Verifikasi Email untuk Membuka Fitur';
    if (descEl) {
      descEl.innerHTML = '<strong>' + escapeHtml(state.activeGateFeature) + '</strong> memerlukan verifikasi email <strong>' + escapeHtml(state.email || 'Anda') + '</strong> terlebih dahulu. Anda tetap bebas menjelajahi Dashboard.';
    }
    overlay.hidden = false;
    updateResendButtons();
  }

  function closeGateModal() {
    var overlay = document.getElementById('vh-gate-modal-overlay');
    if (overlay) overlay.hidden = true;
  }

  function requireVerified(featureLabel, onAllowed) {
    if (isVerified()) {
      if (typeof onAllowed === 'function') onAllowed();
      return true;
    }
    openGateModal(featureLabel);
    return false;
  }

  function buildLockedChatCardHtml(featureLabel) {
    var label = escapeHtml(featureLabel || 'Fitur analisis ini');
    var email = escapeHtml(state.email || 'email Anda');
    return (
      '<div class="vh-chat-card">' +
        '<div class="vh-chat-card-title">' +
          '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">' +
            '<rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect>' +
            '<path d="M7 11V7a5 5 0 0 1 10 0v4"></path>' +
          '</svg>' +
          '<span>Email Belum Diverifikasi</span>' +
        '</div>' +
        '<p class="vh-chat-card-desc"><strong>' + label + '</strong> masih terkunci sampai Anda memverifikasi <strong>' + email + '</strong>. Silakan klik tautan verifikasi di kotak masuk (atau folder Spam/Promosi), lalu tekan <em>Cek Status</em>.</p>' +
        '<div class="vh-chat-card-actions">' +
          '<button type="button" class="vh-btn vh-btn-primary" data-vh-action="resend">Kirim Ulang Link</button>' +
          '<button type="button" class="vh-btn vh-btn-ghost" data-vh-action="check">Cek Status</button>' +
        '</div>' +
      '</div>'
    );
  }

  function sendVerification() {
    if (state.sending || !state.email) return;
    if (getCooldownRemaining() > 0) {
      notify('Tunggu ' + getCooldownRemaining() + ' detik sebelum mengirim ulang email.', 'info');
      return;
    }
    state.sending = true;
    updateResendButtons();

    var tokenPromise = Promise.resolve('');
    try {
      if (window.NeuraFirebase && typeof window.NeuraFirebase.getAuth === 'function') {
        var fa = window.NeuraFirebase.getAuth();
        if (fa && fa.currentUser && typeof fa.currentUser.getIdToken === 'function') {
          tokenPromise = fa.currentUser.getIdToken(false).catch(function () { return ''; });
        }
      }
    } catch (_) {}

    tokenPromise.then(function (idToken) {
      return fetch('/api/auth/send-verification', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: state.email,
          displayName: state.displayName || state.email.split('@')[0],
          idToken: idToken || '',
          baseUrl: window.location.origin
        })
      });
    })
      .then(function (r) { return r.json().then(function (d) { return { ok: r.ok, d: d }; }); })
      .then(function (res) {
        state.sending = false;
        if (res.ok && res.d && res.d.success) {
          startCooldown(COOLDOWN_SECONDS);
          notify('Tautan verifikasi baru dikirim ke ' + state.email + '. Cek Inbox atau Spam.', 'success');
        } else {
          notify((res.d && res.d.error) || 'Gagal mengirim email verifikasi.', 'error');
        }
        updateResendButtons();
      })
      .catch(function () {
        state.sending = false;
        notify('Gagal terhubung ke server untuk mengirim email verifikasi.', 'error');
        updateResendButtons();
      });
  }

  function checkStatus(manual) {
    if (state.checking || !state.email) return Promise.resolve(state.verified);
    state.checking = true;
    if (manual) updateResendButtons();

    var fbPromise = Promise.resolve(false);
    try {
      if (window.NeuraFirebase && typeof window.NeuraFirebase.getAuth === 'function') {
        var fa = window.NeuraFirebase.getAuth();
        if (fa && fa.currentUser) {
          fbPromise = fa.currentUser.reload().then(function () {
            return Boolean(fa.currentUser && fa.currentUser.emailVerified);
          }).catch(function () { return false; });
        }
      }
    } catch (_) {}

    return fbPromise.then(function (fbOk) {
      if (fbOk) return true;
      return fetch('/api/auth/check-verified?email=' + encodeURIComponent(state.email))
        .then(function (r) { return r.json(); })
        .then(function (v) { return Boolean(v && v.verified); })
        .catch(function () { return false; });
    }).then(function (ok) {
      state.checking = false;
      var wasUnverified = !state.verified;
      if (ok) {
        state.verified = true;
        setCachedVerified(true);
        if (window.NeuraAuthState) window.NeuraAuthState.isEmailVerified = true;
        stopPolling();
        closeGateModal();
        renderAll();
        if (wasUnverified && !state.lastUnlockedToastShown) {
          state.lastUnlockedToastShown = true;
          notify('Email terverifikasi! Semua fitur Neura AI kini terbuka.', 'success');
        }
      } else {
        renderAll();
        if (manual) {
          notify('Email belum terverifikasi. Klik tautan di inbox Gmail lalu coba lagi.', 'info');
        }
      }
      return ok;
    });
  }

  function startPolling() {
    stopPolling();
    if (isVerified() || !state.email) return;
    pollTimer = setInterval(function () {
      if (document.hidden || isVerified()) return;
      checkStatus(false);
    }, POLL_MS);
  }

  function stopPolling() {
    if (pollTimer) {
      clearInterval(pollTimer);
      pollTimer = null;
    }
  }

  function bindEvents() {
    document.addEventListener('click', function (e) {
      var btn = e.target.closest('[data-vh-action]');
      if (!btn) return;
      var action = btn.getAttribute('data-vh-action');
      if (action === 'resend') {
        e.preventDefault();
        sendVerification();
      } else if (action === 'check') {
        e.preventDefault();
        checkStatus(true);
      } else if (action === 'minimize-banner') {
        state.minimized = true;
        try { localStorage.setItem(MINIMIZED_KEY, '1'); } catch (_) {}
        renderBanner();
      } else if (action === 'expand-banner') {
        state.minimized = false;
        try { localStorage.removeItem(MINIMIZED_KEY); } catch (_) {}
        renderBanner();
      } else if (action === 'close-modal') {
        closeGateModal();
      }
    });

    window.addEventListener('neura:auth-state', function () {
      readAuthStateFromEnv();
      renderAll();
      if (!isVerified()) {
        startPolling();
        showArrivalReminderOnce();
      } else {
        stopPolling();
      }
    });

    document.addEventListener('visibilitychange', function () {
      if (!document.hidden && !isVerified() && state.email) {
        checkStatus(false);
      }
    });

    window.addEventListener('focus', function () {
      if (!isVerified() && state.email) {
        checkStatus(false);
      }
    });
  }

  function showArrivalReminderOnce() {
    try {
      if (sessionStorage.getItem('neura_just_registered_unverified') === '1') {
        sessionStorage.removeItem('neura_just_registered_unverified');
        setTimeout(function () {
          notify('Selamat datang! Kami telah mengirim tautan verifikasi ke ' + state.email + '.', 'info');
        }, 500);
      } else if (sessionStorage.getItem('neura_just_entered_unverified') === '1') {
        sessionStorage.removeItem('neura_just_entered_unverified');
        setTimeout(function () {
          notify('Email Anda belum terverifikasi — beberapa fitur dikunci hingga aktif.', 'info');
        }, 500);
      }
    } catch (_) {}
  }

  function init() {
    try { state.minimized = localStorage.getItem(MINIMIZED_KEY) === '1'; } catch (_) {}
    readAuthStateFromEnv();
    bindEvents();
    renderAll();
    tickCooldown();
    if (!isVerified() && state.email) {
      startPolling();
      showArrivalReminderOnce();
    }
  }

  window.NeuraVerifyHub = {
    init: init,
    isVerified: isVerified,
    requireVerified: requireVerified,
    openGateModal: openGateModal,
    closeGateModal: closeGateModal,
    resendEmail: sendVerification,
    checkStatus: checkStatus,
    buildLockedChatCardHtml: buildLockedChatCardHtml,
    refresh: renderAll
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
