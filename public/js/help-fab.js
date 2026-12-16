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
    '  display: flex; align-items: center; justify-content: flex-end; padding: 24px;',
    '  opacity: 0; visibility: hidden; pointer-events: none;',
    '  transition: opacity 0.26s ease, visibility 0.26s ease;',
    '}',
    '#neura-faq-modal-backdrop.is-open { opacity: 1; visibility: visible; pointer-events: auto; }',
    '#neura-faq-modal {',
    '  width: 540px; max-width: calc(100vw - 48px); height: calc(100vh - 48px); max-height: 760px;',
    '  background: #FAF9F5; color: #1F1E1D; border-radius: 16px;',
    '  border: 1px solid #DCD6C8;',
    '  box-shadow: -16px 12px 48px rgba(31, 30, 29, 0.16);',
    '  display: flex; flex-direction: column; overflow: hidden;',
    '  font-family: inherit;',
    '  transform: translateX(108%);',
    '  transition: transform 320ms cubic-bezier(0.16, 1, 0.3, 1);',
    '}',
    '#neura-faq-modal-backdrop.is-open #neura-faq-modal { transform: translateX(0); }',
    '[data-theme="dark"] #neura-faq-modal { background: #21201C !important; color: #EDEBE6 !important; border-color: #44413B !important; }',
    '[data-theme="dark"] .nfaq-header { background-color: #282622 !important; border-bottom-color: #44413B !important; color: #EDEBE6 !important; }',
    '[data-theme="dark"] .nfaq-header * { color: #EDEBE6 !important; }',
    '[data-theme="dark"] .nfaq-header button, [data-theme="dark"] #neura-faq-modal .nfaq-close { background: #21201C !important; border-color: #44413B !important; color: #EDEBE6 !important; }',
    '[data-theme="dark"] .nfaq-header button:hover, [data-theme="dark"] #neura-faq-modal .nfaq-close:hover { background: #383530 !important; border-color: #E8906F !important; color: #E8906F !important; }',
    '[data-theme="dark"] .nfaq-controls, [data-theme="dark"] .nfaq-footer { background: #21201C !important; border-color: #44413B !important; color: #A3A099 !important; }',
    '[data-theme="dark"] .nfaq-search, [data-theme="dark"] .nfaq-filter-btn { background: #282622 !important; border-color: #44413B !important; color: #EDEBE6 !important; }',
    '[data-theme="dark"] .nfaq-item { border-bottom-color: #44413B !important; }',
    '[data-theme="dark"] .nfaq-q { color: #EDEBE6 !important; }',
    '[data-theme="dark"] .nfaq-a { color: #A3A099 !important; }',
    '[data-theme="dark"] #neura-faq-modal #nfaq-report-view [class*="ticket"], [data-theme="dark"] #neura-faq-modal #nfaq-report-view [class*="code"], [data-theme="dark"] #neura-faq-modal #nfaq-report-view [class*="badge"] { background: #282622 !important; background-color: #282622 !important; color: #E8906F !important; border: 1px solid #44413B !important; }',
    '[data-theme="dark"] #neura-faq-modal #nfaq-report-view [class*="opt"]:hover, [data-theme="dark"] #neura-faq-modal #nfaq-report-view [class*="opt"].is-selected, [data-theme="dark"] #neura-faq-modal #nfaq-report-view [class*="opt"].is-active, [data-theme="dark"] #neura-faq-modal #nfaq-report-view [class*="menu"] > *:hover, [data-theme="dark"] #neura-faq-modal #nfaq-report-view [class*="menu"] > *.is-selected, [data-theme="dark"] #neura-faq-modal #nfaq-report-view [class*="menu"] > *[aria-selected="true"] { background: rgba(232, 144, 111, 0.16) !important; background-color: rgba(232, 144, 111, 0.16) !important; color: #E8906F !important; }',
    '[data-theme="dark"] #neura-faq-modal #nfaq-report-view #nrep-done-btn, [data-theme="dark"] #neura-faq-modal #nfaq-report-view .nrep-btn-solid, [data-theme="dark"] #neura-faq-modal #nfaq-report-view .nrep-actions button:first-child { background: #EDEBE6 !important; background-color: #EDEBE6 !important; color: #21201C !important; border: none !important; }',
    '[data-theme="dark"] #neura-faq-modal #nfaq-report-view #nrep-done-btn *, [data-theme="dark"] #neura-faq-modal #nfaq-report-view .nrep-btn-solid *, [data-theme="dark"] #neura-faq-modal #nfaq-report-view .nrep-actions button:first-child * { color: #21201C !important; }',
    '[data-theme="dark"] #neura-faq-modal #nfaq-report-view #nrep-done-btn:hover, [data-theme="dark"] #neura-faq-modal #nfaq-report-view .nrep-actions button:first-child:hover { background: #E8906F !important; background-color: #E8906F !important; color: #21201C !important; }',
    '[data-theme="dark"] #neura-faq-modal #nfaq-report-view .nrep-actions button:last-child:not([type="submit"]) { background: transparent !important; background-color: transparent !important; border: none !important; color: #A3A099 !important; }',
    '[data-theme="dark"] #neura-faq-modal #nfaq-report-view button:not(#nrep-yes-btn):not(#nrep-done-btn):not(#nrep-done-close):not(#nrep-done-faq):not(.nrep-btn-primary):not([type="submit"]):not(#nrep-no-btn):not(.nrep-btn-no) { background: #282622 !important; background-color: #282622 !important; border-color: #44413B !important; color: #EDEBE6 !important; }',
    '[data-theme="dark"] #neura-faq-modal #nfaq-report-view .nrep-actions button:last-child:not([type="submit"]), [data-theme="dark"] #neura-faq-modal #nfaq-report-view #nrep-back-faq-btn, [data-theme="dark"] #neura-faq-modal #nfaq-report-view #nrep-done-faq { background: transparent !important; background-color: transparent !important; border: none !important; color: #A3A099 !important; }',
    '[data-theme="dark"] #neura-faq-modal #nfaq-report-view #nrep-done-close { background: #EDEBE6 !important; background-color: #EDEBE6 !important; color: #21201C !important; border: none !important; }',
    '[data-theme="dark"] #neura-faq-modal #nfaq-report-view #nrep-done-close:hover { background: #E8906F !important; background-color: #E8906F !important; color: #21201C !important; }',
    '[data-theme="dark"] #neura-faq-modal #nfaq-report-view [role="option"]:hover, [data-theme="dark"] #neura-faq-modal #nfaq-report-view [role="option"].is-selected, [data-theme="dark"] #neura-faq-modal #nfaq-report-view [role="option"][aria-selected="true"], [data-theme="dark"] #neura-faq-modal #nfaq-report-view [class*="opt"]:hover, [data-theme="dark"] #neura-faq-modal #nfaq-report-view [class*="opt"].is-selected { background: rgba(232, 144, 111, 0.18) !important; background-color: rgba(232, 144, 111, 0.18) !important; color: #E8906F !important; }',
    '[data-theme="dark"] #neura-faq-modal .nfaq-footer-bar, [data-theme="dark"] #nfaq-footer-bar { background: #282622 !important; border-top-color: #44413B !important; color: #A3A099 !important; }',
    '[data-theme="dark"] #nfaq-footer-bar span { color: #A3A099 !important; }',
    '[data-theme="dark"] .nfaq-report-trigger { background: #21201C !important; border-color: #E8906F !important; color: #E8906F !important; }',
    '[data-theme="dark"] .nfaq-cat-badge { background: rgba(255,255,255,0.08) !important; color: #D5D1C8 !important; border-color: #44413B !important; }',
    '[data-theme="dark"] #nfaq-detail-view, [data-theme="dark"] #nfaq-detail-view * { color: #EDEBE6 !important; }',
    '[data-theme="dark"] #nfaq-detail-view p, [data-theme="dark"] #nfaq-detail-view li { color: #C5C2BA !important; }',
    '[data-theme="dark"] #nfaq-report-view, [data-theme="dark"] #nfaq-report-view * { color: #EDEBE6 !important; }',
    '[data-theme="dark"] #nfaq-report-view .nrep-btn-primary, [data-theme="dark"] #nfaq-report-view #nrep-yes-btn, [data-theme="dark"] #nfaq-report-view button[type="submit"] { background: #EDEBE6 !important; color: #21201C !important; border: none !important; }',
    '[data-theme="dark"] #nfaq-report-view #nrep-no-btn, [data-theme="dark"] #nfaq-report-view .nrep-btn-no { background: transparent !important; border: none !important; color: #A3A099 !important; }',
    '[data-theme="dark"] #nfaq-report-view .nrep-btn-primary:hover, [data-theme="dark"] #nfaq-report-view #nrep-yes-btn:hover, [data-theme="dark"] #nfaq-report-view button[type="submit"]:hover { background: #E8906F !important; color: #21201C !important; }',
    '[data-theme="dark"] #nfaq-report-view #nrep-no-btn:hover, [data-theme="dark"] #nfaq-report-view .nrep-btn-no:hover { color: #EDEBE6 !important; }',
    '[data-theme="dark"] #nfaq-report-view #nrep-no-btn:hover .nrep-btn-circle-icon, [data-theme="dark"] #nfaq-report-view .nrep-btn-no:hover .nrep-btn-circle-icon, [data-theme="dark"] #nfaq-report-view .nrep-btn-circle-link:hover .nrep-btn-circle-icon, [data-theme="dark"] #nfaq-report-view #nrep-done-faq:hover .nrep-btn-circle-icon { background: rgba(232, 144, 111, 0.16) !important; border-color: #E8906F !important; color: #E8906F !important; }',
    '[data-theme="dark"] #nfaq-report-view .nrep-btn-circle-icon { border-color: #44413B !important; }',
    '[data-theme="dark"] #nfaq-report-view [class*="preview"], [data-theme="dark"] #nfaq-report-view [class*="file"], [data-theme="dark"] #nfaq-report-view [class*="menu"], [data-theme="dark"] #nfaq-report-view [class*="dropdown"] { background: #282622 !important; border-color: #44413B !important; color: #EDEBE6 !important; }',
    '[data-theme="dark"] #nfaq-report-view [class*="option"]:hover, [data-theme="dark"] #nfaq-report-view [class*="item"]:hover { background: rgba(232, 144, 111, 0.14) !important; color: #E8906F !important; }',
    '[data-theme="dark"] #nfaq-report-view [class*="back"], [data-theme="dark"] #nfaq-report-view [class*="remove"] { background: #282622 !important; border-color: #44413B !important; color: #EDEBE6 !important; }',
    '[data-theme="dark"] #neura-faq-modal [class*="cat"], [data-theme="dark"] #neura-faq-modal [class*="pill"], [data-theme="dark"] #neura-faq-modal [class*="badge"], [data-theme="dark"] #neura-faq-modal .nfaq-back-btn, [data-theme="dark"] #neura-faq-modal .nfaq-more-btn, [data-theme="dark"] #neura-faq-modal code { background: #282622 !important; color: #EDEBE6 !important; border-color: #44413B !important; }',
    '[data-theme="dark"] #nfaq-report-view input, [data-theme="dark"] #nfaq-report-view textarea, [data-theme="dark"] #nfaq-report-view select, [data-theme="dark"] #nfaq-report-view .nrep-dropzone { background: #282622 !important; color: #EDEBE6 !important; border-color: #44413B !important; }',
    '.nfaq-header {',
    '  display: flex; align-items: center; justify-content: space-between; gap: 12px;',
    '  padding: 22px 24px; border-bottom: 1px solid var(--line, #DCD6C8);',
    '  background: var(--surface, #FFFFFF);',
    '  background-image: radial-gradient(rgba(217, 119, 87, 0.12) 1px, transparent 1px);',
    '  background-size: 16px 16px;',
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
    '.nfaq-related-title { font-size: 11.5px; font-weight: 600; color: #8A837A; text-transform: uppercase; letter-spacing: 0.05em; margin: 0 0 6px; }',
    '.nfaq-detail-img-wrap { margin: 10px 0 14px; border-radius: 10px; overflow: hidden; border: 1px solid rgba(31,30,28,0.08); background: #FAF9F7; }',
    '.nfaq-detail-img { display: block; width: 100%; max-height: 210px; object-fit: cover; }',
    '.nfaq-detail-img-cap { padding: 6px 10px; font-size: 11.5px; color: #6B655E; border-top: 1px solid rgba(31,30,28,0.06); }',
    '.nfaq-footer-bar { padding: 10px 18px; border-top: 1px solid rgba(31,30,28,0.08); background: #FAF9F7; display: flex; align-items: center; justify-content: space-between; gap: 10px; }',
    '.nfaq-report-trigger { display: inline-flex; align-items: center; gap: 6px; padding: 6px 12px; border-radius: 8px; border: 1px solid rgba(217,119,87,0.35); background: #FFFFFF; color: #C45D3E; font-size: 12.5px; font-weight: 600; cursor: pointer; }',
    '.nfaq-report-trigger:hover { background: #D97757; color: #FFFFFF; border-color: #D97757; }',
    '#nfaq-report-view { display: none; flex-direction: column; flex: 1; min-height: 0; overflow-y: auto; padding: 20px 28px 24px; }',
    '#nfaq-report-view.is-active { display: flex; }',
    '.nrep-slide { display: none; flex-direction: column; gap: 14px; animation: nrepFade 0.22s ease; }',
    '.nrep-slide.is-active { display: flex; margin: auto 0; }',
    '@keyframes nrepFade { from { opacity: 0; transform: translateY(6px); } to { opacity: 1; transform: translateY(0); } }',
    '.nrep-intro-box { position: relative; text-align: left; padding: 16px 12px; max-width: 480px; }',
    '.nrep-orbit { position: absolute; right: -110px; top: 50%; transform: translateY(-50%); width: 220px; height: 220px; border-radius: 50%; border: 1px solid rgba(22,22,21,0.09); pointer-events: none; animation: nrepOrbitSpin 18s linear infinite; }',
    '@keyframes nrepOrbitSpin { from { transform: translateY(-50%) rotate(0deg); } to { transform: translateY(-50%) rotate(360deg); } }',
    '.nrep-telemetry-foot { margin-top: 24px; font-family: monospace; font-size: 10.5px; letter-spacing: 0.08em; color: #8A837A; text-transform: uppercase; }',
    '.nrep-orbit-dot { position: absolute; left: -3.5px; top: 50%; transform: translateY(-50%); width: 7px; height: 7px; border-radius: 50%; background: #161615; }',
    '.nrep-eyebrow { font-size: 11px; font-weight: 600; letter-spacing: 0.16em; text-transform: uppercase; color: #7A736A; margin: 0 0 12px; }',
    '.nrep-title { margin: 0 0 12px; font-size: 27px; font-weight: 700; line-height: 1.12; letter-spacing: -0.025em; color: #161615; }',
    '.nrep-sub { margin: 0 0 22px; font-size: 14px; color: #6B655E; max-width: 420px; line-height: 1.55; }',
    '.nrep-btn-row { display: flex; gap: 16px; align-items: center; justify-content: flex-start; flex-wrap: wrap; }',
    '.nrep-btn-circle-link { display: inline-flex; align-items: center; gap: 10px; background: transparent; border: none; padding: 0; font-size: 13.5px; font-weight: 500; color: #161615; cursor: pointer; }',
    '.nrep-btn-circle-icon { width: 34px; height: 34px; border-radius: 50%; border: 1px solid rgba(22,22,21,0.35); display: inline-flex; align-items: center; justify-content: center; font-size: 13px; transition: background 0.15s; }',
    '.nrep-btn-circle-link:hover .nrep-btn-circle-icon { background: #F0EFEA; }',
    '.nrep-btn-sec { padding: 9px 18px; border-radius: 999px; border: 1px solid rgba(31,30,28,0.14); background: #FFFFFF; color: #1F1E1C; font-size: 13px; font-weight: 500; cursor: pointer; }',
    '.nrep-btn-sec:hover { background: #F4F3EF; }',
    '.nrep-btn-pri { padding: 10px 20px; border-radius: 999px; border: none; background: #161615; color: #FFFFFF; font-size: 13.5px; font-weight: 600; cursor: pointer; }',
    '.nrep-btn-pri:hover { background: #D97757; }',
    '.nrep-btn-pri:disabled { opacity: 0.6; cursor: not-allowed; }',
    '.nrep-label { display: block; font-size: 12.5px; font-weight: 600; color: #1F1E1C; margin-bottom: 6px; }',
    '.nrep-cats { display: flex; flex-wrap: wrap; gap: 6px; }',
    '.nrep-cat-pill { padding: 6px 12px; border-radius: 999px; border: 1px solid rgba(31,30,28,0.12); background: #FAF9F7; color: #4A4640; font-size: 12px; font-weight: 500; cursor: pointer; }',
    '.nrep-cat-pill.is-active { background: #1F1E1C; color: #FFFFFF; border-color: #1F1E1C; }',
    '.nrep-dropzone { position: relative; overflow: hidden; border: 1.5px dashed rgba(31,30,28,0.22); border-radius: 12px; padding: 36px 20px; min-height: 150px; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 10px; text-align: center; background: #FAF9F7; background-image: radial-gradient(rgba(31,30,28,0.06) 1px, transparent 1px); background-size: 14px 14px; cursor: pointer; font-size: 13px; color: #6B655E; transition: border-color 0.2s, transform 0.2s, background-color 0.2s; }',
    '.nrep-dropzone::after { content: ""; position: absolute; left: 0; right: 0; top: -40%; height: 40%; background: linear-gradient(180deg, transparent, rgba(217,119,87,0.08), transparent); pointer-events: none; opacity: 0; transition: opacity 0.2s; }',
    '.nrep-dropzone:hover, .nrep-dropzone.is-dragover { border-color: #D97757; background-color: rgba(217,119,87,0.04); transform: scale(1.008); }',
    '.nrep-dropzone:hover::after, .nrep-dropzone.is-dragover::after { opacity: 1; animation: nrepScan 2s linear infinite; }',
    '@keyframes nrepScan { from { top: -40%; } to { top: 120%; } }',
    '.nrep-dropzone svg { transition: transform 0.25s ease, color 0.25s ease; }',
    '.nrep-dropzone:hover svg, .nrep-dropzone.is-dragover svg { transform: translateY(-3px) scale(1.08); color: #D97757; }',
    '.nrep-preview-wrap { display: none; position: relative; border-radius: 10px; overflow: hidden; border: 1px solid rgba(31,30,28,0.12); background: #FAF9F7; }',
    '.nrep-preview-wrap.is-visible { display: block; }',
    '.nrep-preview-img { display: block; width: 100%; max-height: 180px; object-fit: contain; background: #1F1E1C; }',
    '.nrep-preview-bar { display: flex; justify-content: space-between; align-items: center; padding: 6px 10px; font-size: 11.5px; color: #57524C; }',
    '.nrep-textarea { width: 100%; box-sizing: border-box; min-height: 96px; padding: 10px 12px; border-radius: 10px; border: 1px solid rgba(31,30,28,0.14); font-family: inherit; font-size: 13px; line-height: 1.5; resize: vertical; outline: none; }',
    '.nrep-textarea:focus { border-color: #D97757; }',
    '.nrep-ticket { display: inline-block; padding: 4px 12px; border-radius: 999px; background: #F4F3EF; color: #1F1E1C; font-family: monospace; font-size: 13px; font-weight: 600; margin-bottom: 12px; }'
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
    '  <div id="nfaq-report-view" data-lenis-prevent></div>' +
    '  <div class="nfaq-footer-bar" id="nfaq-footer-bar">' +
    '    <span style="font-size:12px;color:#6B655E;">Masalah belum terselesaikan?</span>' +
    '    <button type="button" class="nfaq-report-trigger" id="nfaq-open-report-btn">Laporkan Masalah &rarr;</button>' +
    '  </div>' +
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
  var reportEl = document.getElementById('nfaq-report-view');
  var footerBarEl = document.getElementById('nfaq-footer-bar');

  function getIssueImage(cat) {
    if (cat === 'verifikasi' || cat === 'akun') return { src: '/assets/mobile-card-security.jpg', cap: 'Ilustrasi alur keamanan & verifikasi akun Neura AI' };
    if (cat === 'klinis') return { src: '/assets/mobile-card-pipeline.jpg', cap: 'Ilustrasi pipeline analisis 32 biomarker klinis' };
    return null;
  }

  function showDetailSlide(item) {
    controlsEl.style.display = 'none';
    bodyEl.style.display = 'none';
    reportEl.classList.remove('is-active');
    footerBarEl.style.display = 'flex';
    detailEl.classList.add('is-active');

    var related = FAQ_ITEMS.filter(function (other) {
      return other.cat === item.cat && other.q !== item.q;
    });
    var imgInfo = getIssueImage(item.cat);
    var imgHtml = imgInfo
      ? '<div class="nfaq-detail-img-wrap"><img class="nfaq-detail-img" src="' + imgInfo.src + '" alt="' + item.catLabel + '" /><div class="nfaq-detail-img-cap">' + imgInfo.cap + '</div></div>'
      : '';

    detailEl.innerHTML =
      '<button type="button" class="nfaq-back-btn" id="nfaq-back-btn">&larr; Kembali ke Daftar FAQ</button>' +
      '<div class="nfaq-detail-card">' +
      '  <span class="nfaq-pill">' + item.catLabel + '</span>' +
      '  <h4 class="nfaq-detail-title">' + item.q + '</h4>' +
      imgHtml +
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

  function openReportFlow() {
    controlsEl.style.display = 'none';
    bodyEl.style.display = 'none';
    detailEl.classList.remove('is-active');
    footerBarEl.style.display = 'none';
    reportEl.classList.add('is-active');

    var selectedCat = 'Akun, Login & Register';
    var screenshotBase64 = '';
    var reportCats = ['Akun, Login & Register', 'Verifikasi Email & Tautan', 'Tampilan / Responsif UI', 'Konsultasi & 32 Biomarker', 'Lainnya'];

    reportEl.innerHTML =
      '<div class="nrep-slide is-active" id="nrep-slide-1" style="position:relative;overflow:hidden;">' +
      '  <div class="nrep-orbit"><span class="nrep-orbit-dot"></span></div>' +
      '  <div class="nrep-intro-box">' +
      '    <p class="nrep-eyebrow">DIAGNOSTIC REPORT</p>' +
      '    <h4 class="nrep-title">Apakah kamu ingin melaporkan masalah yang kamu alami?</h4>' +
      '    <p class="nrep-sub">Laporan Anda membantu tim kami memperbaiki kendala teknis dan meningkatkan kenyamanan Neura AI.</p>' +
      '    <div class="nrep-btn-row">' +
      '      <button type="button" class="nrep-btn-pri" id="nrep-yes-btn">Iya, Laporkan &rarr;</button>' +
      '      <button type="button" class="nrep-btn-circle-link" id="nrep-no-btn"><span class="nrep-btn-circle-icon">&times;</span><span>Tidak</span></button>' +
      '    </div>' +
      '    <div class="nrep-telemetry-foot">SYS.READY &bull; DIAGNOSTIC CHANNEL &bull; 01/03</div>' +
      '  </div>' +
      '</div>' +
      '<div class="nrep-slide" id="nrep-slide-2">' +
      '  <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:2px;">' +
      '    <span class="nrep-eyebrow" style="margin:0;">DIAGNOSTIC PAYLOAD</span>' +
      '    <span style="font-family:monospace;font-size:10.5px;color:#8A837A;">STEP 02/03</span>' +
      '  </div>' +
      '  <div>' +
      '    <span class="nrep-label">01 / Lampiran Gambar (Opsional)</span>' +
      '    <input type="file" id="nrep-file-input" accept="image/png,image/jpeg,image/webp" style="display:none;" />' +
      '    <div class="nrep-dropzone" id="nrep-dropzone"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg><span>Klik untuk memilih gambar atau seret file ke sini (maks. 5 MB)</span></div>' +
      '    <div class="nrep-preview-wrap" id="nrep-preview-wrap">' +
      '      <img class="nrep-preview-img" id="nrep-preview-img" alt="Preview" />' +
      '      <div class="nrep-preview-bar"><span id="nrep-preview-name"></span><button type="button" class="nrep-btn-sec" id="nrep-remove-img" style="padding:2px 8px;font-size:11px;">&times; Hapus</button></div>' +
      '    </div>' +
      '  </div>' +
      '  <div><span class="nrep-label">02 / Kategori Permasalahan</span><div class="nfaq-filter-wrap" id="nrep-cat-wrap" style="width:100%;"><button type="button" class="nfaq-filter-btn" id="nrep-cat-btn" style="width:100%;justify-content:space-between;"><span id="nrep-cat-label">Akun, Login &amp; Register</span><span>&#9662;</span></button><div class="nfaq-filter-menu" id="nrep-cat-menu" style="width:100%;left:0;right:auto;"></div></div></div>' +
      '  <div>' +
      '    <span class="nrep-label">03 / Deskripsi Permasalahan (Detail)</span>' +
      '    <textarea class="nrep-textarea" id="nrep-desc" placeholder="Jelaskan kronologi atau kendala yang Anda alami (minimal 10 karakter)..."></textarea>' +
      '  </div>' +
      '  <div id="nrep-err" style="display:none;color:#C62828;font-size:12.5px;"></div>' +
      '  <div class="nrep-btn-row" style="justify-content:space-between;">' +
      '    <button type="button" class="nrep-btn-sec" id="nrep-back1-btn">&larr; Kembali</button>' +
      '    <button type="button" class="nrep-btn-pri" id="nrep-submit-btn">Kirim Laporan &rarr;</button>' +
      '  </div>' +
      '</div>' +
      '<div class="nrep-slide" id="nrep-slide-3" style="position:relative;overflow:hidden;">' +
      '  <div class="nrep-orbit"><span class="nrep-orbit-dot" style="background:#2E7D32;"></span></div>' +
      '  <div class="nrep-intro-box">' +
      '    <p class="nrep-eyebrow" style="color:#2E7D32;">REPORT LOGGED</p>' +
      '    <h4 class="nrep-title">Terima kasih sudah melaporkan.</h4>' +
      '    <div class="nrep-ticket" id="nrep-ticket-id">#NR-</div>' +
      '    <p class="nrep-sub">Laporan Anda telah kami terima dan akan segera ditinjau oleh tim teknis Neura AI.</p>' +
      '    <div class="nrep-btn-row">' +
      '      <button type="button" class="nrep-btn-pri" id="nrep-done-close">Selesai</button>' +
      '      <button type="button" class="nrep-btn-circle-link" id="nrep-done-faq"><span class="nrep-btn-circle-icon">&larr;</span><span>Kembali ke FAQ</span></button>' +
      '    </div>' +
      '    <div class="nrep-telemetry-foot">LOG.COMMITTED &bull; DIAGNOSTIC CHANNEL &bull; 03/03</div>' +
      '  </div>' +
      '</div>';

    function showRepSlide(n) {
      reportEl.querySelectorAll('.nrep-slide').forEach(function (s) { s.classList.remove('is-active'); });
      document.getElementById('nrep-slide-' + n).classList.add('is-active');
    }

    function exitReportToFaq() {
      reportEl.classList.remove('is-active');
      controlsEl.style.display = 'flex';
      bodyEl.style.display = 'flex';
      footerBarEl.style.display = 'flex';
    }

    document.getElementById('nrep-no-btn').addEventListener('click', exitReportToFaq);
    document.getElementById('nrep-yes-btn').addEventListener('click', function () { showRepSlide(2); });
    document.getElementById('nrep-back1-btn').addEventListener('click', function () { showRepSlide(1); });
    document.getElementById('nrep-done-faq').addEventListener('click', exitReportToFaq);
    document.getElementById('nrep-done-close').addEventListener('click', function () { exitReportToFaq(); closeFaqModal(); });

    var repCatBtn = document.getElementById('nrep-cat-btn');
    var repCatLabel = document.getElementById('nrep-cat-label');
    var repCatMenu = document.getElementById('nrep-cat-menu');
    reportCats.forEach(function (cName, idx) {
      var p = document.createElement('button');
      p.type = 'button';
      p.className = 'nfaq-filter-opt' + (idx === 0 ? ' is-active' : '');
      p.innerHTML = '<span>' + cName + '</span>' + (idx === 0 ? '<span>&#10003;</span>' : '');
      p.addEventListener('click', function () {
        selectedCat = cName;
        repCatLabel.textContent = cName;
        repCatMenu.querySelectorAll('.nfaq-filter-opt').forEach(function (x) {
          x.classList.remove('is-active');
          var t = x.querySelectorAll('span')[1];
          if (t) t.remove();
        });
        p.classList.add('is-active');
        var chk = document.createElement('span');
        chk.innerHTML = '&#10003;';
        p.appendChild(chk);
        repCatMenu.classList.remove('is-open');
      });
      repCatMenu.appendChild(p);
    });
    repCatBtn.addEventListener('click', function (e) {
      e.stopPropagation();
      repCatMenu.classList.toggle('is-open');
    });
    document.addEventListener('click', function (e) {
      if (!e.target.closest('#nrep-cat-wrap')) repCatMenu.classList.remove('is-open');
    });

    var fileInput = document.getElementById('nrep-file-input');
    var dropzone = document.getElementById('nrep-dropzone');
    var previewWrap = document.getElementById('nrep-preview-wrap');
    var previewImg = document.getElementById('nrep-preview-img');
    var previewName = document.getElementById('nrep-preview-name');

    function handleFile(file) {
      if (!file || !file.type.startsWith('image/')) return;
      var reader = new FileReader();
      reader.onload = function (ev) {
        screenshotBase64 = ev.target.result || '';
        previewImg.src = screenshotBase64;
        previewName.textContent = file.name + ' (' + Math.round(file.size / 1024) + ' KB)';
        dropzone.style.display = 'none';
        previewWrap.classList.add('is-visible');
      };
      reader.readAsDataURL(file);
    }

    dropzone.addEventListener('click', function () { fileInput.click(); });
    dropzone.addEventListener('dragover', function (e) { e.preventDefault(); dropzone.classList.add('is-dragover'); });
    dropzone.addEventListener('dragleave', function () { dropzone.classList.remove('is-dragover'); });
    dropzone.addEventListener('drop', function (e) { e.preventDefault(); dropzone.classList.remove('is-dragover'); if (e.dataTransfer.files[0]) handleFile(e.dataTransfer.files[0]); });
    fileInput.addEventListener('change', function () { if (fileInput.files[0]) handleFile(fileInput.files[0]); });
    document.getElementById('nrep-remove-img').addEventListener('click', function () {
      screenshotBase64 = '';
      fileInput.value = '';
      previewWrap.classList.remove('is-visible');
      dropzone.style.display = 'block';
    });

    var submitBtn = document.getElementById('nrep-submit-btn');
    var errEl = document.getElementById('nrep-err');
    submitBtn.addEventListener('click', function () {
      var desc = (document.getElementById('nrep-desc').value || '').trim();
      errEl.style.display = 'none';
      if (desc.length < 10) {
        errEl.textContent = 'Harap isi deskripsi permasalahan minimal 10 karakter.';
        errEl.style.display = 'block';
        return;
      }
      submitBtn.disabled = true;
      submitBtn.textContent = 'Mengirim...';
      fetch('/api/support/report', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          category: selectedCat,
          description: desc,
          page_url: window.location.href,
          screenshot: screenshotBase64
        })
      })
        .then(function (r) { return r.json(); })
        .then(function (res) {
          submitBtn.disabled = false;
          submitBtn.innerHTML = 'Kirim Laporan &rarr;';
          if (res && res.success) {
            document.getElementById('nrep-ticket-id').textContent = '#' + res.ticket_id;
            showRepSlide(3);
          } else {
            errEl.textContent = (res && res.error) || 'Gagal mengirim laporan.';
            errEl.style.display = 'block';
          }
        })
        .catch(function () {
          submitBtn.disabled = false;
          submitBtn.innerHTML = 'Kirim Laporan &rarr;';
          errEl.textContent = 'Terjadi kesalahan jaringan. Coba lagi.';
          errEl.style.display = 'block';
        });
    });
  }

  document.getElementById('nfaq-open-report-btn').addEventListener('click', openReportFlow);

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

  fetch('/api/support/faq-custom')
    .then(function (r) { return r.json(); })
    .then(function (data) {
      if (data && Array.isArray(data.items) && data.items.length) {
        data.items.forEach(function (it) { FAQ_ITEMS.unshift(it); });
        renderFaqList();
      }
    })
    .catch(function () { });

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
