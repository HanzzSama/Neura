/**
 * public/js/help-fab.js
 * Floating Help / FAQ Button & Modal Popup FAQ Lengkap untuk semua halaman Neura AI.
 */
(function () {
  'use strict';

  if (document.getElementById('neura-help-fab')) return;

  var FAQ_ITEMS = [
    {
      cat: 'akun',
      catLabel: 'Akun & Login',
      q: 'Apakah saya harus mengetik @gmail.com secara manual saat Login atau Register?',
      a: 'Tidak perlu. Cukup ketik username Anda (misalnya <code>hexaclub404</code>), sistem otomatis menambahkan <code>@gmail.com</code>. Untuk akun Nakes (<code>@neura.ns.id</code>) atau Admin (<code>@neura.dr.id</code>), ketik email lengkapnya.'
    },
    {
      cat: 'akun',
      catLabel: 'Akun & Login',
      q: 'Bisakah saya menekan tombol Enter untuk langsung submit form?',
      a: 'Ya. Saat semua input pada form <strong>Login</strong> atau tiap langkah <strong>Register</strong> (Nama & Email → Password → Confirm Password) sudah terisi, menekan <code>Enter</code> otomatis melanjutkan atau mengirim form.'
    },
    {
      cat: 'akun',
      catLabel: 'Akun & Login',
      q: 'Apa saja syarat kata sandi saat mendaftar?',
      a: 'Minimal <strong>6 karakter</strong>, mengandung <strong>huruf kapital</strong>, <strong>angka</strong>, dan <strong>simbol</strong>. Jika lupa sandi, gunakan tab <strong>Forgot</strong> pada card autentikasi.'
    },
    {
      cat: 'verifikasi',
      catLabel: 'Verifikasi Email',
      q: 'Email verifikasi belum masuk ke kotak masuk Gmail saya, bagaimana solusinya?',
      a: 'Periksa folder <strong>Spam</strong> atau <strong>Promosi</strong> di Gmail. Jika belum ada setelah 1–2 menit, klik tombol <strong>Kirim Ulang</strong> pada card Verify Email (jeda pengiriman ulang 60 detik).'
    },
    {
      cat: 'verifikasi',
      catLabel: 'Verifikasi Email',
      q: 'Mengapa muncul pesan "Tautan Tidak Valid" saat saya klik Confirm Email di Gmail?',
      a: 'Tautan verifikasi hanya berlaku sekali dan memiliki batas waktu. Klik <strong>Kirim Ulang Email Verifikasi</strong> di halaman tersebut atau kembali ke halaman masuk untuk meminta tautan baru.'
    },
    {
      cat: 'verifikasi',
      catLabel: 'Verifikasi Email',
      q: 'Mengapa saya tidak bisa masuk ke Profile atau Workspace Klinis setelah daftar?',
      a: 'Email yang belum terverifikasi otomatis diarahkan ke card <strong>Verify Email</strong>. Setelah mengklik tautan konfirmasi di Gmail, klik <strong>Sudah Verifikasi →</strong>.'
    },
    {
      cat: 'keamanan',
      catLabel: 'Keamanan & Sesi',
      q: 'Mengapa login saya diblokir sementara setelah beberapa kali salah kata sandi?',
      a: 'Setelah <strong>5 kali</strong> percobaan login gagal berturut-turut, akses dikunci sementara selama <strong>5 menit</strong> untuk keamanan. Gunakan tab <strong>Forgot</strong> untuk mereset kata sandi.'
    },
    {
      cat: 'keamanan',
      catLabel: 'Keamanan & Sesi',
      q: 'Bagaimana pengelolaan sesi dan cara mengganti akun?',
      a: 'Sesi server yang sudah melewati masa berlaku dibersihkan secara otomatis. Untuk berganti akun secara aman, buka card Profile lalu klik <strong>Ganti Akun / Keluar</strong>.'
    },
    {
      cat: 'klinis',
      catLabel: 'Klinis & Biomarker',
      q: 'Apa itu Workspace Klinis dan 32 Biomarker Alzheimer?',
      a: 'Workspace Klinis (<code>/app</code>) memungkinkan Anda mengisi 32 parameter biomarker dan data klinis untuk dianalisis oleh model AI Neura guna skrining risiko Alzheimer lebih awal.'
    },
    {
      cat: 'klinis',
      catLabel: 'Klinis & Biomarker',
      q: 'Apakah hasil analisis AI menggantikan diagnosis dokter?',
      a: 'Tidak. Hasil analisis Neura AI berfungsi sebagai skrining awal dan pendukung keputusan klinis. Konsultasikan hasil Anda dengan tenaga medis resmi.'
    },
    {
      cat: 'nakes',
      catLabel: 'Nakes & Admin',
      q: 'Bagaimana cara login untuk Tenaga Kesehatan (Nakes) dan Admin?',
      a: 'Nakes menggunakan email <code>@neura.ns.id</code> untuk Portal Nakes (<code>/nakes</code>). Admin menggunakan email <code>@neura.dr.id</code> dengan verifikasi <strong>OTP 2FA</strong> sebelum masuk ke Portal Admin (<code>/admin</code>).'
    },
    {
      cat: 'teknis',
      catLabel: 'Teknis',
      q: 'Tampilan terasa tertinggal atau sesi lama masih muncul, apa yang harus dilakukan?',
      a: 'Lakukan <em>hard refresh</em> dengan <code>Ctrl + F5</code> (Windows) atau <code>Cmd + Shift + R</code> (Mac). Jika kendala berlanjut, hubungi <a href="mailto:support@neura.ai" style="color:#D97757;text-decoration:underline;">support@neura.ai</a>.'
    }
  ];

  var CATEGORIES = [
    { id: 'all', label: 'Semua' },
    { id: 'akun', label: 'Akun & Login' },
    { id: 'verifikasi', label: 'Verifikasi Email' },
    { id: 'keamanan', label: 'Keamanan & Sesi' },
    { id: 'klinis', label: 'Klinis & Biomarker' },
    { id: 'nakes', label: 'Nakes & Admin' },
    { id: 'teknis', label: 'Teknis' }
  ];

  var style = document.createElement('style');
  style.textContent = [
    '#neura-help-fab {',
    '  position: fixed; right: 20px; bottom: 20px; z-index: 9990;',
    '  display: inline-flex; align-items: center; gap: 7px;',
    '  padding: 10px 14px; border-radius: 999px;',
    '  background: #1F1E1C; color: #FFFFFF;',
    '  border: 1px solid rgba(255,255,255,0.14);',
    '  box-shadow: 0 8px 24px rgba(0,0,0,0.18);',
    '  font-family: inherit; font-size: 13px; font-weight: 600;',
    '  cursor: pointer; transition: transform 0.2s ease, background 0.2s ease;',
    '}',
    '#neura-help-fab:hover { background: #D97757; transform: translateY(-2px); }',
    '@media (max-width: 768px) {',
    '  #neura-help-fab { right: 14px; bottom: 16px; padding: 9px 12px; font-size: 12px; }',
    '  body.has-chat-composer #neura-help-fab { bottom: 92px; }',
    '}',
    '#neura-faq-modal-backdrop {',
    '  position: fixed; inset: 0; z-index: 10050;',
    '  background: rgba(18, 17, 15, 0.6); backdrop-filter: blur(6px);',
    '  display: flex; align-items: center; justify-content: center; padding: 16px;',
    '  opacity: 0; visibility: hidden; pointer-events: none;',
    '  transition: opacity 0.26s ease, visibility 0.26s ease;',
    '}',
    '#neura-faq-modal-backdrop.is-open { opacity: 1; visibility: visible; pointer-events: auto; }',
    '#neura-faq-modal {',
    '  width: 100%; max-width: 720px; max-height: 85vh;',
    '  background: #FAF8F5; color: #1F1E1C; border-radius: 20px;',
    '  border: 1px solid rgba(31,30,28,0.12);',
    '  box-shadow: 0 24px 60px rgba(0,0,0,0.28);',
    '  display: flex; flex-direction: column; overflow: hidden;',
    '  font-family: inherit;',
    '  transform: translateY(12px) scale(0.98);',
    '  transition: transform 0.26s cubic-bezier(0.22, 1, 0.36, 1);',
    '}',
    '#neura-faq-modal-backdrop.is-open #neura-faq-modal { transform: translateY(0) scale(1); }',
    '.nfaq-header {',
    '  display: flex; align-items: center; justify-content: space-between; gap: 12px;',
    '  padding: 18px 20px 12px; border-bottom: 1px solid rgba(31,30,28,0.08);',
    '  background: #FFFFFF;',
    '}',
    '.nfaq-title { margin: 0; font-size: 18px; font-weight: 700; color: #1F1E1C; }',
    '.nfaq-close {',
    '  width: 32px; height: 32px; border-radius: 999px; border: 1px solid rgba(31,30,28,0.12);',
    '  background: #FAF8F5; color: #1F1E1C; font-size: 16px; cursor: pointer;',
    '  display: inline-flex; align-items: center; justify-content: center;',
    '}',
    '.nfaq-controls { padding: 12px 20px; background: #FFFFFF; border-bottom: 1px solid rgba(31,30,28,0.08); display: flex; gap: 8px; align-items: center; }',
    '.nfaq-search {',
    '  flex: 1; min-width: 0; box-sizing: border-box; padding: 9px 14px; border-radius: 999px;',
    '  border: 1px solid rgba(31,30,28,0.15); font-size: 13px; outline: none; background: #FAF8F5;',
    '}',
    '.nfaq-search:focus { border-color: #D97757; background: #FFFFFF; }',
    '.nfaq-filter-wrap { position: relative; flex-shrink: 0; }',
    '.nfaq-filter-btn {',
    '  display: inline-flex; align-items: center; gap: 6px; padding: 9px 14px;',
    '  border-radius: 999px; border: 1px solid rgba(31,30,28,0.14);',
    '  background: #1F1E1C; color: #FFFFFF; font-size: 12.5px; font-weight: 600;',
    '  cursor: pointer; white-space: nowrap; transition: background 0.2s ease;',
    '}',
    '.nfaq-filter-btn:hover { background: #D97757; border-color: #D97757; }',
    '.nfaq-filter-menu {',
    '  position: absolute; top: calc(100% + 6px); right: 0; min-width: 190px;',
    '  background: #FFFFFF; border: 1px solid rgba(31,30,28,0.12); border-radius: 14px;',
    '  box-shadow: 0 12px 32px rgba(0,0,0,0.14); padding: 6px; z-index: 20;',
    '  display: none; flex-direction: column; gap: 2px;',
    '}',
    '.nfaq-filter-menu.is-open { display: flex; }',
    '.nfaq-filter-opt {',
    '  width: 100%; text-align: left; background: transparent; border: none;',
    '  padding: 8px 12px; border-radius: 10px; font-size: 12.5px; font-weight: 500;',
    '  color: #3D3935; cursor: pointer; display: flex; align-items: center; justify-content: space-between;',
    '}',
    '.nfaq-filter-opt:hover { background: #FAF8F5; }',
    '.nfaq-filter-opt.is-active { background: rgba(217,119,87,0.12); color: #C45D3E; font-weight: 600; }',
    'html.nfaq-lock, body.nfaq-lock { overflow: hidden !important; height: 100% !important; }',
    '.nfaq-body { flex: 1; min-height: 0; padding: 14px 20px 20px; overflow-y: auto; -webkit-overflow-scrolling: touch; overscroll-behavior: contain; display: flex; flex-direction: column; gap: 8px; }',
    '.nfaq-item { background: #FFFFFF; border: 1px solid rgba(31,30,28,0.1); border-radius: 12px; flex-shrink: 0; }',
    '.nfaq-q {',
    '  width: 100%; text-align: left; background: transparent; border: none; padding: 14px 16px;',
    '  display: flex; align-items: center; justify-content: space-between; gap: 10px;',
    '  cursor: pointer; font-size: 13.5px; font-weight: 600; line-height: 1.45; color: #1F1E1C;',
    '}',
    '.nfaq-pill {',
    '  font-size: 10.5px; font-weight: 600; padding: 2px 8px; border-radius: 999px;',
    '  background: rgba(217,119,87,0.12); color: #C45D3E; margin-right: 6px; white-space: nowrap;',
    '}',
    '.nfaq-a {',
    '  display: none; padding: 0 15px 13px; font-size: 13px; line-height: 1.55; color: #57524C;',
    '  border-top: 1px solid rgba(31,30,28,0.06); padding-top: 10px;',
    '}',
    '.nfaq-item.is-open .nfaq-a { display: block; }'
  ].join('\n');
  document.head.appendChild(style);

  if (document.getElementById('chat-input') || document.querySelector('.ib-model-dropdown')) {
    document.body.classList.add('has-chat-composer');
  }

  // Modal DOM
  var backdrop = document.createElement('div');
  backdrop.id = 'neura-faq-modal-backdrop';
  backdrop.innerHTML =
    '<div id="neura-faq-modal" role="dialog" aria-modal="true" aria-labelledby="nfaq-modal-title">' +
    '  <div class="nfaq-header">' +
    '    <h3 class="nfaq-title" id="nfaq-modal-title">Pusat Bantuan &amp; FAQ Neura AI</h3>' +
    '    <button type="button" class="nfaq-close" id="nfaq-close-btn" aria-label="Tutup">&times;</button>' +
    '  </div>' +
    '  <div class="nfaq-controls">' +
    '    <input type="text" class="nfaq-search" id="nfaq-search-input" placeholder="Cari kendala (mis. gmail, otp, biomarker)..." />' +
    '    <div class="nfaq-filter-wrap" id="nfaq-filter-wrap">' +
    '      <button type="button" class="nfaq-filter-btn" id="nfaq-filter-btn">' +
    '        <span id="nfaq-filter-label">Filter: Semua</span>' +
    '        <span>&#9662;</span>' +
    '      </button>' +
    '      <div class="nfaq-filter-menu" id="nfaq-filter-menu"></div>' +
    '    </div>' +
    '  </div>' +
    '  <div class="nfaq-body" id="nfaq-body" data-lenis-prevent></div>' +
    '</div>';
  document.body.appendChild(backdrop);

  var filterBtn = document.getElementById('nfaq-filter-btn');
  var filterLabel = document.getElementById('nfaq-filter-label');
  var filterMenu = document.getElementById('nfaq-filter-menu');
  var bodyEl = document.getElementById('nfaq-body');
  var searchEl = document.getElementById('nfaq-search-input');
  var activeCat = 'all';

  CATEGORIES.forEach(function (c) {
    var opt = document.createElement('button');
    opt.type = 'button';
    opt.className = 'nfaq-filter-opt' + (c.id === 'all' ? ' is-active' : '');
    opt.innerHTML = '<span>' + c.label + '</span>' + (c.id === 'all' ? '<span>&#10003;</span>' : '');
    opt.addEventListener('click', function () {
      activeCat = c.id;
      filterLabel.textContent = c.id === 'all' ? 'Filter: Semua' : c.label;
      filterMenu.querySelectorAll('.nfaq-filter-opt').forEach(function (el) {
        el.classList.remove('is-active');
        var tick = el.querySelectorAll('span')[1];
        if (tick) tick.remove();
      });
      opt.classList.add('is-active');
      var check = document.createElement('span');
      check.innerHTML = '&#10003;';
      opt.appendChild(check);
      filterMenu.classList.remove('is-open');
      renderFaqList();
    });
    filterMenu.appendChild(opt);
  });

  filterBtn.addEventListener('click', function (e) {
    e.stopPropagation();
    filterMenu.classList.toggle('is-open');
  });

  document.addEventListener('click', function (e) {
    if (!e.target.closest('#nfaq-filter-wrap')) {
      filterMenu.classList.remove('is-open');
    }
  });

  function renderFaqList() {
    var q = (searchEl.value || '').trim().toLowerCase();
    bodyEl.innerHTML = '';
    var count = 0;
    FAQ_ITEMS.forEach(function (item) {
      if (activeCat !== 'all' && item.cat !== activeCat) return;
      var plain = (item.q + ' ' + item.a + ' ' + item.catLabel).toLowerCase();
      if (q && plain.indexOf(q) === -1) return;
      count++;
      var card = document.createElement('div');
      card.className = 'nfaq-item';
      card.innerHTML =
        '<button type="button" class="nfaq-q">' +
        '  <span><span class="nfaq-pill">' + item.catLabel + '</span>' + item.q + '</span>' +
        '  <span>&#9662;</span>' +
        '</button>' +
        '<div class="nfaq-a">' + item.a + '</div>';
      card.querySelector('.nfaq-q').addEventListener('click', function () {
        var open = card.classList.contains('is-open');
        bodyEl.querySelectorAll('.nfaq-item').forEach(function (el) { el.classList.remove('is-open'); });
        if (!open) card.classList.add('is-open');
      });
      bodyEl.appendChild(card);
    });
    if (count === 0) {
      bodyEl.innerHTML = '<div style="text-align:center;padding:24px;color:#7A736A;font-size:13.5px;">Tidak ada pertanyaan yang cocok.</div>';
    }
  }

  searchEl.addEventListener('input', renderFaqList);
  renderFaqList();

  function openFaqModal() {
    backdrop.classList.add('is-open');
    document.documentElement.classList.add('nfaq-lock');
    document.body.classList.add('nfaq-lock');
    if (window.lenis && typeof window.lenis.stop === 'function') {
      window.lenis.stop();
    }
  }
  function closeFaqModal() {
    backdrop.classList.remove('is-open');
    document.documentElement.classList.remove('nfaq-lock');
    document.body.classList.remove('nfaq-lock');
    if (window.lenis && typeof window.lenis.start === 'function') {
      window.lenis.start();
    }
  }

  document.getElementById('nfaq-close-btn').addEventListener('click', closeFaqModal);
  backdrop.addEventListener('click', function (e) {
    if (e.target === backdrop) closeFaqModal();
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && backdrop.classList.contains('is-open')) closeFaqModal();
  });

  // Floating Button
  var btn = document.createElement('button');
  btn.type = 'button';
  btn.id = 'neura-help-fab';
  btn.title = 'Pusat Bantuan & FAQ';
  btn.setAttribute('aria-label', 'Bantuan dan FAQ');
  btn.innerHTML =
    '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">' +
    '<circle cx="12" cy="12" r="10"></circle>' +
    '<path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"></path>' +
    '<line x1="12" y1="17" x2="12.01" y2="17"></line>' +
    '</svg>' +
    '<span>FAQ</span>';
  btn.addEventListener('click', openFaqModal);

  document.body.appendChild(btn);
})();
