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
      a: 'Tidak perlu. Cukup ketik username Anda (misalnya <code>hexaclub404</code>), sistem otomatis menambahkan <code>@gmail.com</code>. Untuk akun Nakes (<code>@neura.ns.id</code>) atau Admin (<code>@neura.dr.id</code>), ketik email lengkapnya.',
      detail: '<p><strong>Cara Kerja Pengisian Otomatis:</strong></p><ul><li>Saat Anda mengetik username tanpa simbol <code>@</code> pada kolom Email di form Login atau Register, sistem otomatis melengkapinya menjadi <code>username@gmail.com</code>.</li><li>Jika Anda mengetik email lengkap (mis. <code>nama@gmail.com</code>, <code>dokter@neura.ns.id</code>, atau <code>admin@neura.dr.id</code>), sistem mempertahankan domain yang Anda ketik.</li></ul><p><strong>Tips:</strong> Pastikan tidak ada spasi di awal/akhir username agar tidak gagal validasi.</p>'
    },
    {
      cat: 'akun',
      catLabel: 'Akun & Login',
      q: 'Bisakah saya menekan tombol Enter untuk langsung submit form?',
      a: 'Ya. Saat semua input pada form <strong>Login</strong> atau tiap langkah <strong>Register</strong> (Nama & Email → Password → Confirm Password) sudah terisi, menekan <code>Enter</code> otomatis melanjutkan atau mengirim form.',
      detail: '<p><strong>Dukungan Shortcut Keyboard:</strong></p><ul><li><strong>Login:</strong> Tekan <code>Enter</code> di kolom Email atau Password saat keduanya terisi untuk langsung masuk.</li><li><strong>Register Langkah 1:</strong> Tekan <code>Enter</code> saat Nama dan Email terisi untuk lanjut ke Password.</li><li><strong>Register Langkah 2 &amp; 3:</strong> Tekan <code>Enter</code> setelah mengisi Password / Confirm Password untuk langsung mendaftar.</li></ul>'
    },
    {
      cat: 'akun',
      catLabel: 'Akun & Login',
      q: 'Apa saja syarat kata sandi saat mendaftar?',
      a: 'Minimal <strong>6 karakter</strong>, mengandung <strong>huruf kapital</strong>, <strong>angka</strong>, dan <strong>simbol</strong>. Jika lupa sandi, gunakan tab <strong>Forgot</strong> pada card autentikasi.',
      detail: '<p><strong>Kriteria Keamanan Kata Sandi:</strong></p><ul><li>Minimal 6 karakter.</li><li>Minimal 1 huruf kapital (<code>A-Z</code>), 1 angka (<code>0-9</code>), dan 1 simbol (mis. <code>!@#$%</code>).</li></ul><p>Jika lupa kata sandi, buka tab <strong>Forgot</strong>, masukkan email Anda, lalu ikuti tautan reset yang dikirim ke Gmail.</p>'
    },
    {
      cat: 'verifikasi',
      catLabel: 'Verifikasi Email',
      q: 'Email verifikasi belum masuk ke kotak masuk Gmail saya, bagaimana solusinya?',
      a: 'Periksa folder <strong>Spam</strong> atau <strong>Promosi</strong> di Gmail. Jika belum ada setelah 1–2 menit, klik tombol <strong>Kirim Ulang</strong> pada card Verify Email (jeda pengiriman ulang 60 detik).',
      detail: '<p><strong>Langkah Pemecahan Masalah Email Verifikasi:</strong></p><ol><li>Buka Gmail dan periksa folder <strong>Spam</strong>, <strong>Promosi</strong>, atau tab <strong>Semua Email</strong>.</li><li>Pastikan alamat email yang Anda daftarkan tidak salah ketik.</li><li>Klik tombol <strong>Kirim Ulang</strong> pada card Verify Email; tombol akan menampilkan status <code>✓ Terkirim (60s)</code>.</li><li>Setelah klik <strong>Confirm Email</strong> di Gmail, kembali ke aplikasi dan klik <strong>Sudah Verifikasi →</strong>.</li></ol>'
    },
    {
      cat: 'verifikasi',
      catLabel: 'Verifikasi Email',
      q: 'Mengapa muncul pesan "Tautan Tidak Valid" saat saya klik Confirm Email di Gmail?',
      a: 'Tautan verifikasi hanya berlaku sekali dan memiliki batas waktu. Klik <strong>Kirim Ulang Email Verifikasi</strong> di halaman tersebut atau kembali ke halaman masuk untuk meminta tautan baru.',
      detail: '<p><strong>Mengapa Tautan Menjadi Tidak Valid?</strong></p><ul><li>Tautan verifikasi sudah pernah diklik sebelumnya (sekali pakai).</li><li>Anda membuka tautan dari email verifikasi yang lama setelah meminta kirim ulang.</li><li>Batas waktu aktivasi tautan telah berakhir.</li></ul><p><strong>Solusi:</strong> Klik tombol <strong>Kirim Ulang Email Verifikasi</strong> atau login ulang agar sistem mengirim tautan terbaru ke Gmail Anda.</p>'
    },
    {
      cat: 'verifikasi',
      catLabel: 'Verifikasi Email',
      q: 'Mengapa saya tidak bisa masuk ke Profile atau Workspace Klinis setelah daftar?',
      a: 'Email yang belum terverifikasi otomatis diarahkan ke card <strong>Verify Email</strong>. Setelah mengklik tautan konfirmasi di Gmail, klik <strong>Sudah Verifikasi →</strong>.',
      detail: '<p><strong>Proteksi Akses Akun:</strong></p><p>Untuk melindungi data medis pasien, akun yang belum memverifikasi email tidak diizinkan membuka Profile maupun Workspace Klinis (<code>/app</code>). Selesaikan verifikasi via Gmail terlebih dahulu.</p>'
    },
    {
      cat: 'keamanan',
      catLabel: 'Keamanan & Sesi',
      q: 'Mengapa login saya diblokir sementara setelah beberapa kali salah kata sandi?',
      a: 'Setelah <strong>5 kali</strong> percobaan login gagal berturut-turut, akses dikunci sementara selama <strong>5 menit</strong> untuk keamanan. Gunakan tab <strong>Forgot</strong> untuk mereset kata sandi.',
      detail: '<p><strong>Rate Limiting &amp; Lockout:</strong></p><p>Sistem membatasi maksimal 5 percobaan gagal untuk mencegah penyalahgunaan akun. Tunggu 5 menit hingga kunci terbuka otomatis, atau reset kata sandi melalui tab <strong>Forgot</strong>.</p>'
    },
    {
      cat: 'keamanan',
      catLabel: 'Keamanan & Sesi',
      q: 'Bagaimana pengelolaan sesi dan cara mengganti akun?',
      a: 'Sesi server yang sudah melewati masa berlaku dibersihkan secara otomatis. Untuk berganti akun secara aman, buka card Profile lalu klik <strong>Ganti Akun / Keluar</strong>.',
      detail: '<p><strong>Keamanan Sesi Klinis:</strong></p><p>File sesi kadaluarsa dibersihkan otomatis oleh server. Gunakan tombol <strong>Ganti Akun / Keluar</strong> agar token lokal dan sesi server terhapus bersih sebelum masuk dengan akun lain.</p>'
    },
    {
      cat: 'klinis',
      catLabel: 'Klinis & Biomarker',
      q: 'Apa itu Workspace Klinis dan 32 Biomarker Alzheimer?',
      a: 'Workspace Klinis (<code>/app</code>) memungkinkan Anda mengisi 32 parameter biomarker dan data klinis untuk dianalisis oleh model AI Neura guna skrining risiko Alzheimer lebih awal.',
      detail: '<p><strong>Tentang 32 Biomarker Klinis:</strong></p><p>Workspace Klinis memproses 32 fitur klinis, demografis, gaya hidup, dan skor kognitif (seperti MMSE) menggunakan model XGBoost tervalidasi untuk memberikan estimasi risiko dini.</p>'
    },
    {
      cat: 'klinis',
      catLabel: 'Klinis & Biomarker',
      q: 'Apakah hasil analisis AI menggantikan diagnosis dokter?',
      a: 'Tidak. Hasil analisis Neura AI berfungsi sebagai skrining awal dan pendukung keputusan klinis. Konsultasikan hasil Anda dengan tenaga medis resmi.',
      detail: '<p><strong>Disclaimer Medis:</strong></p><p>Hasil skrining Neura AI bersifat informatif sebagai pendukung keputusan awal. Selalu konsultasikan hasil dan tindak lanjut medis dengan dokter atau tenaga kesehatan melalui Portal Nakes.</p>'
    },
    {
      cat: 'nakes',
      catLabel: 'Nakes & Admin',
      q: 'Bagaimana cara login untuk Tenaga Kesehatan (Nakes) dan Admin?',
      a: 'Nakes menggunakan email <code>@neura.ns.id</code> untuk Portal Nakes (<code>/nakes</code>). Admin menggunakan email <code>@neura.dr.id</code> dengan verifikasi <strong>OTP 2FA</strong> sebelum masuk ke Portal Admin (<code>/admin</code>).',
      detail: '<p><strong>Akses Khusus Nakes &amp; Admin:</strong></p><ul><li><strong>Nakes:</strong> Masuk dengan akun <code>@neura.ns.id</code> untuk mengakses pipeline klinis 6-langkah.</li><li><strong>Admin:</strong> Masuk dengan akun <code>@neura.dr.id</code> dan masukkan kode OTP 2FA yang dikirim ke email admin.</li></ul>'
    },
    {
      cat: 'teknis',
      catLabel: 'Teknis',
      q: 'Tampilan terasa tertinggal atau sesi lama masih muncul, apa yang harus dilakukan?',
      a: 'Lakukan <em>hard refresh</em> dengan <code>Ctrl + F5</code> (Windows) atau <code>Cmd + Shift + R</code> (Mac). Jika kendala berlanjut, hubungi <a href="mailto:support@neura.ai" style="color:#D97757;text-decoration:underline;">support@neura.ai</a>.',
      detail: '<p><strong>Pemecahan Masalah Cache Browser:</strong></p><p>Tekan <code>Ctrl + F5</code> (Windows) atau <code>Cmd + Shift + R</code> (Mac) untuk memuat ulang aset CSS/JS terbaru. Jika masih bermasalah, hubungi tim dukungan di <a href="mailto:support@neura.ai" style="color:#D97757;text-decoration:underline;">support@neura.ai</a>.</p>'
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
    '  width: 100%; max-width: 680px; max-height: 84vh;',
    '  background: #FFFFFF; color: #1F1E1C; border-radius: 14px;',
    '  border: 1px solid rgba(31,30,28,0.12);',
    '  box-shadow: 0 20px 50px rgba(0,0,0,0.16);',
    '  display: flex; flex-direction: column; overflow: hidden;',
    '  font-family: inherit;',
    '  transform: translateY(10px) scale(0.985);',
    '  transition: transform 0.24s cubic-bezier(0.22, 1, 0.36, 1);',
    '}',
    '#neura-faq-modal-backdrop.is-open #neura-faq-modal { transform: translateY(0) scale(1); }',
    '.nfaq-header {',
    '  display: flex; align-items: center; justify-content: space-between; gap: 12px;',
    '  padding: 14px 18px; border-bottom: 1px solid rgba(31,30,28,0.08);',
    '  background: #FFFFFF;',
    '}',
    '.nfaq-title { margin: 0; font-size: 14.5px; font-weight: 600; color: #1F1E1C; letter-spacing: -0.01em; }',
    '.nfaq-close {',
    '  width: 28px; height: 28px; border-radius: 8px; border: 1px solid rgba(31,30,28,0.1);',
    '  background: transparent; color: #6B655E; font-size: 15px; cursor: pointer;',
    '  display: inline-flex; align-items: center; justify-content: center;',
    '}',
    '.nfaq-close:hover { background: #F5F4F1; color: #1F1E1C; }',
    '.nfaq-controls { padding: 10px 18px; background: #FFFFFF; border-bottom: 1px solid rgba(31,30,28,0.07); display: flex; gap: 8px; align-items: center; }',
    '.nfaq-search {',
    '  flex: 1; min-width: 0; box-sizing: border-box; padding: 7px 12px; border-radius: 8px;',
    '  border: 1px solid rgba(31,30,28,0.12); font-size: 13px; outline: none; background: #FAF9F7; color: #1F1E1C;',
    '}',
    '.nfaq-search:focus { border-color: rgba(31,30,28,0.3); background: #FFFFFF; }',
    '.nfaq-filter-wrap { position: relative; flex-shrink: 0; }',
    '.nfaq-filter-btn {',
    '  display: inline-flex; align-items: center; gap: 6px; padding: 7px 12px;',
    '  border-radius: 8px; border: 1px solid rgba(31,30,28,0.12);',
    '  background: #FAF9F7; color: #1F1E1C; font-size: 12.5px; font-weight: 500;',
    '  cursor: pointer; white-space: nowrap; transition: background 0.15s ease;',
    '}',
    '.nfaq-filter-btn:hover { background: #F0EFEA; }',
    '.nfaq-filter-menu {',
    '  position: absolute; top: calc(100% + 6px); right: 0; min-width: 185px;',
    '  background: #FFFFFF; border: 1px solid rgba(31,30,28,0.12); border-radius: 10px;',
    '  box-shadow: 0 10px 28px rgba(0,0,0,0.1); padding: 4px; z-index: 20;',
    '  display: none; flex-direction: column; gap: 1px;',
    '}',
    '.nfaq-filter-menu.is-open { display: flex; }',
    '.nfaq-filter-opt {',
    '  width: 100%; text-align: left; background: transparent; border: none;',
    '  padding: 7px 10px; border-radius: 7px; font-size: 12.5px; font-weight: 500;',
    '  color: #3D3935; cursor: pointer; display: flex; align-items: center; justify-content: space-between;',
    '}',
    '.nfaq-filter-opt:hover { background: #F5F4F1; }',
    '.nfaq-filter-opt.is-active { background: #F0EFEA; color: #1F1E1C; font-weight: 600; }',
    'html.nfaq-lock, body.nfaq-lock { overflow: hidden !important; height: 100% !important; }',
    '.nfaq-body { flex: 1; min-height: 0; padding: 6px 18px 16px; overflow-y: auto; -webkit-overflow-scrolling: touch; overscroll-behavior: contain; display: flex; flex-direction: column; }',
    '.nfaq-item { background: transparent; border: none; border-bottom: 1px solid rgba(31,30,28,0.07); border-radius: 0; flex-shrink: 0; }',
    '.nfaq-item:last-child { border-bottom: none; }',
    '.nfaq-q {',
    '  width: 100%; text-align: left; background: transparent; border: none; padding: 12px 4px;',
    '  display: flex; align-items: center; justify-content: space-between; gap: 10px;',
    '  cursor: pointer; font-size: 13.5px; font-weight: 500; line-height: 1.45; color: #1F1E1C;',
    '}',
    '.nfaq-q:hover { color: #D97757; }',
    '.nfaq-pill {',
    '  font-size: 11px; font-weight: 500; padding: 2px 7px; border-radius: 5px;',
    '  background: #F4F3EF; color: #6B655E; margin-right: 8px; white-space: nowrap;',
    '}',
    '.nfaq-a {',
    '  display: none; padding: 0 4px 12px; font-size: 13px; line-height: 1.6; color: #6B655E;',
    '}',
    '.nfaq-item.is-open .nfaq-a { display: block; }',
    '.nfaq-more-btn {',
    '  display: inline-flex; align-items: center; gap: 5px; margin-top: 12px; margin-bottom: 4px;',
    '  padding: 6px 12px; border-radius: 6px; border: 1px solid rgba(31,30,28,0.12);',
    '  background: #FAF9F7; color: #1F1E1C; font-size: 12px; font-weight: 500; cursor: pointer;',
    '}',
    '.nfaq-more-btn:hover { background: #F0EFEA; }',
    '#nfaq-detail-view { display: none; flex-direction: column; flex: 1; min-height: 0; overflow-y: auto; padding: 18px 32px 24px; }',
    '#nfaq-detail-view.is-active { display: flex; }',
    '.nfaq-back-btn {',
    '  align-self: flex-start; display: inline-flex; align-items: center; gap: 6px;',
    '  padding: 5px 10px; border-radius: 6px; border: 1px solid rgba(31,30,28,0.12);',
    '  background: #FAF9F7; color: #1F1E1C; font-size: 12px; font-weight: 500; cursor: pointer; margin-bottom: 14px;',
    '}',
    '.nfaq-back-btn:hover { background: #F0EFEA; }',
    '.nfaq-detail-card { background: transparent; border: none; border-radius: 0; padding: 2px 0; }',
    '.nfaq-detail-title { margin: 8px 0 14px; font-size: 16.5px; font-weight: 600; color: #1F1E1C; line-height: 1.4; letter-spacing: -0.01em; }',
    '.nfaq-detail-content { font-size: 14px; line-height: 1.7; color: #4A4640; }',
    '.nfaq-detail-content p { margin: 0 0 12px; }',
    '.nfaq-detail-content p strong:only-child { display: block; margin-top: 16px; font-size: 14px; font-weight: 600; color: #1F1E1C; }',
    '.nfaq-detail-content ul, .nfaq-detail-content ol { padding-left: 20px; margin: 6px 0 14px; }',
    '.nfaq-detail-content li { margin-bottom: 6px; line-height: 1.65; }',
    '.nfaq-detail-content code { background: #F4F3EF; padding: 2px 6px; border-radius: 4px; font-size: 12.5px; color: #1F1E1C; }',
    '.nfaq-related-wrap { margin-top: 18px; padding-top: 14px; border-top: 1px solid rgba(31,30,28,0.08); }',
    '.nfaq-related-title { font-size: 11.5px; font-weight: 600; color: #8A837A; text-transform: uppercase; letter-spacing: 0.05em; margin: 0 0 6px; }'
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
    '  <div id="nfaq-detail-view" data-lenis-prevent></div>' +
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

  var controlsEl = backdrop.querySelector('.nfaq-controls');
  var detailEl = document.getElementById('nfaq-detail-view');

  function showDetailSlide(item) {
    controlsEl.style.display = 'none';
    bodyEl.style.display = 'none';
    detailEl.classList.add('is-active');

    var related = FAQ_ITEMS.filter(function (other) {
      return other.cat === item.cat && other.q !== item.q;
    });

    detailEl.innerHTML =
      '<button type="button" class="nfaq-back-btn" id="nfaq-back-btn">&larr; Kembali ke Daftar FAQ</button>' +
      '<div class="nfaq-detail-card">' +
      '  <span class="nfaq-pill">' + item.catLabel + '</span>' +
      '  <h4 class="nfaq-detail-title">' + item.q + '</h4>' +
      '  <div class="nfaq-detail-content">' + (item.detail || item.a) + '</div>' +
      '</div>' +
      (related.length ? '<div class="nfaq-related-wrap"><h5 class="nfaq-related-title">FAQ Terkait</h5><div id="nfaq-related-list" style="display:flex;flex-direction:column;gap:8px;"></div></div>' : '');

    document.getElementById('nfaq-back-btn').addEventListener('click', function () {
      detailEl.classList.remove('is-active');
      controlsEl.style.display = 'flex';
      bodyEl.style.display = 'flex';
    });

    var relList = document.getElementById('nfaq-related-list');
    if (relList) {
      related.forEach(function (relItem) {
        var rBtn = document.createElement('button');
        rBtn.type = 'button';
        rBtn.className = 'nfaq-item';
        rBtn.style.cssText = 'text-align:left;padding:12px 14px;cursor:pointer;font-size:13px;font-weight:600;color:#1F1E1C;display:flex;justify-content:space-between;align-items:center;gap:8px;';
        rBtn.innerHTML = '<span>' + relItem.q + '</span><span style="color:#D97757;">&rarr;</span>';
        rBtn.addEventListener('click', function () {
          showDetailSlide(relItem);
          detailEl.scrollTop = 0;
        });
        relList.appendChild(rBtn);
      });
    }
  }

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
        '<div class="nfaq-a">' +
        '  <div>' + item.a + '</div>' +
        '  <button type="button" class="nfaq-more-btn">Selengkapnya &rarr;</button>' +
        '</div>';
      card.querySelector('.nfaq-q').addEventListener('click', function () {
        var open = card.classList.contains('is-open');
        bodyEl.querySelectorAll('.nfaq-item').forEach(function (el) { el.classList.remove('is-open'); });
        if (!open) card.classList.add('is-open');
      });
      card.querySelector('.nfaq-more-btn').addEventListener('click', function (e) {
        e.stopPropagation();
        showDetailSlide(item);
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
