---
name: neura-design
description: Aturan desain UI/UX Neura AI berbasis 10 heuristik Nielsen dengan pagar anti-slop. Pakai setiap kali membuat, mengubah, atau mereview halaman, komponen, warna, animasi, atau teks antarmuka Neura.
---

# Neura Design Skill

Aturan ini mengikat AI agent yang mengerjakan antarmuka Neura (`public/`). Neura menyampaikan **risiko penyakit Alzheimer** kepada orang yang mungkin sedang takut. Desain yang cantik tetapi menyesatkan dianggap gagal.

**Kata kunci tingkat aturan**

- **WAJIB** : tidak boleh dilanggar.
- **DILARANG** : hasil yang mengandungnya ditolak.
- **SEBAIKNYA** : boleh dilanggar kalau alasannya ditulis di laporan.

**Urutan prioritas saat aturan bertabrakan**

1. Kejujuran klinis dan keselamatan pengguna
2. Aksesibilitas
3. 10 heuristik Nielsen
4. Konsistensi design token
5. Ekspresi visual dan inovasi

---

## 1. Kenali penggunanya dulu

| Pengguna | Kondisi | Tugas utama | Kebutuhan desain |
|---|---|---|---|
| Pasien (sering 60+) | Cemas, penglihatan dan motorik bisa menurun, mudah lupa | Isi data, pahami hasil, tahu langkah berikutnya | Teks besar, satu tugas per layar, bahasa awam |
| Keluarga atau pendamping | Mengisikan data untuk orang lain | Melanjutkan pengisian, membagikan hasil | Draf tersimpan, ringkasan jelas |
| Nakes | Waktu terbatas | Cari kode, tinjau, validasi | Padat tetapi terbaca, pintasan |
| Admin | Teknis | Kelola data, model, riset | Tabel, log, konfirmasi aksi berisiko |

Sebelum menulis kode, agent WAJIB menjawab: **siapa** penggunanya, **apa satu tugas** layar ini, **apa yang terjadi** kalau ia salah. Kalau tidak bisa dijawab, tanyakan.

---

## 2. Tujuh kualitas desain

| Kualitas | Artinya di Neura | Tujuan | Cara mengukur | Versi slop-nya |
|---|---|---|---|---|
| **Profesional** | Akurat, rapi, klaim bisa ditelusuri | Dipercaya nakes dan pasien | Setiap angka punya sumber | Badge "Clinical Grade" tanpa bukti |
| **Ekspresif** | Karakter muncul dari tipografi dan data otak/biomarker | Mudah dikenali sebagai Neura | Screenshot tanpa logo masih terasa Neura | Gradien dan glow di mana-mana |
| **Nyaman** | Terbaca lama tanpa lelah | Lansia menyelesaikan tugas | Teks isi ≥16px, kontras ≥4.5:1 | Teks abu muda 11px |
| **Warm** | Tenang, menghormati, tidak menakut-nakuti | Mengurangi cemas | Setiap hasil berisiko disertai langkah lanjut | Emoji hati dan kalimat manis kosong |
| **Inovatif** | Cara baru memahami 32 biomarker | Hasil lebih bisa dimengerti | Pengguna bisa menyebut faktor utamanya | Maskot atau efek yang tidak membantu tugas |
| **Interaktif** | Setiap aksi mendapat balasan yang bermakna | Pengguna merasa memegang kendali | Umpan balik ≤0,1 detik | Hover melayang di semua kartu |
| **Anti-slop** | Tiap elemen punya alasan | Desain terasa dibuat untuk masalah ini | Hapus elemennya: kalau tidak ada yang hilang, buang | Template SaaS yang bisa dipakai produk apa pun |

**Elemen khas Neura (satu saja yang boleh mencolok):** *Peta 32 Biomarker*. Satu strip atau peta berisi 32 titik, dikelompokkan (demografi, gaya hidup, riwayat medis, klinis, kognitif, gejala). Titik menunjukkan terisi, kosong, atau berpengaruh pada hasil. Dipakai di formulir (progres), hasil (kontribusi faktor), dan dokumen nakes (ringkasan). Bedakan status dengan bentuk dan label, bukan warna saja. Tampilkan hanya kontribusi yang benar-benar dihitung model.

Krem hangat + terracotta + serif adalah kombinasi yang sangat sering dihasilkan AI. Warna itu tetap dipakai karena sudah menjadi identitas Neura, sehingga pembeda harus datang dari Peta Biomarker dan cara hasil dijelaskan.

---

## 3. Kejujuran klinis (di atas semua aturan visual)

- **K1. WAJIB** menyebut hasil sebagai **skrining risiko**, bukan diagnosis. DILARANG "Mulai Diagnosis Klinis"; pakai "Cek risiko Alzheimer".
- **K2. WAJIB** membedakan **akurasi model** (seberapa sering model benar pada data uji) dari **skor risiko pasien**. DILARANG menulis "skor risiko 94.4%" bila 94,4% adalah akurasi.
- **K3. WAJIB** mengambil semua metrik dari satu sumber: `storage/reports/alzheimers_xgboost_metrics.json`. DILARANG mengetik angka metrik langsung di HTML atau file terjemahan.
- **K4. DILARANG** menampilkan klaim HIPAA, GDPR, ISO 27001, AES-256, "zero-knowledge", "berjalan lokal", atau "tervalidasi klinis" tanpa bukti implementasi atau dokumen resmi yang disetujui pemilik produk.
- **K5. WAJIB** menyebut asal data evaluasi. Halaman dataset Kaggle yang tampaknya menjadi sumber CSV ini memberi tag `synthetic`. Sampai tim memastikan asalnya, DILARANG menulis "rekam medis pasien terverifikasi".
- **K6. DILARANG** data tiruan yang tampak asli (log "6/6 Completed", waktu 1.18s, status "Ready") tanpa label **Contoh** atau tanpa terhubung ke status nyata.
- **K7. WAJIB** pada setiap hasil: arti skor, keterbatasan, faktor yang berpengaruh, dan langkah berikutnya (konsultasi dokter saraf atau geriatri).
- **K8. DILARANG** hitung mundur, warna merah penuh layar, atau kata "bahaya/positif Alzheimer" pada hasil.

---

## 4. Design tokens

Agent WAJIB memakai token. DILARANG menulis nilai hex, ukuran, radius, atau durasi baru di komponen.

### 4.1 Warna

Rasio kontras dihitung dengan rumus WCAG terhadap latar yang disebut.

```css
:root {
  /* Permukaan */
  --bg:            #FAF9F5; /* warm linen */
  --bg-subtle:     #F0EEE6;
  --surface:       #FFFFFF;

  /* Teks */
  --text:          #1F1E1D; /* 15.8:1 di --bg */
  --text-2:        #63615A; /*  5.9:1 */
  --text-3:        #6F6C64; /*  5.0:1, teks terkecil yang boleh pudar */

  /* Aksen */
  --brand:         #D97757; /* HANYA dekorasi, ilustrasi, titik peta */
  --action:        #A84B2F; /* tombol dan tautan; putih di atasnya 5.7:1 */
  --action-hover:  #8F3D25; /* putih di atasnya 7.3:1 */

  /* Status */
  --success:       #2E7D32;
  --warning:       #B45309;
  --danger:        #C62828;

  /* Garis */
  --line:          #DCD6C8; /* pemisah dekoratif */
  --line-input:    #8A857A; /* batas input, 3.5:1 */
}

:root[data-theme="dark"] {
  --bg: #21201C; --bg-subtle: #191815; --surface: #282622;
  --text: #EDEBE6; --text-2: #A3A099; --text-3: #9A968D;
  --brand: #D97757;
  --action: #E8906F; --action-hover: #F0A58A; /* teks tombol: #21201C, 6.7:1 */
  --success: #66BB6A; --warning: #F59E0B; --danger: #FF6B66;
  --line: #44413B; --line-input: #8A857A;
}
```

- **W1. DILARANG** teks putih di atas `#D97757` (3,1:1) atau teks `#D97757` di atas linen (3,0:1) untuk ukuran normal.
- **W2. DILARANG** `#9B9890` untuk teks (2,7:1).
- **W3.** Status WAJIB punya ikon **dan** teks, tidak hanya warna. Teks `--success` dan `--warning` hanya di atas `--bg` atau `--surface`; di atas `--bg-subtle` kontrasnya di bawah 4,5:1.
- **W4.** Gradien hanya untuk data (skala kontinu). DILARANG sebagai hiasan latar, teks, atau tombol.

### 4.2 Tipografi

| Peran | Font | Ukuran / tinggi baris | Bobot |
|---|---|---|---|
| Display (hero) | Newsreader | clamp(2.25rem, 5vw, 4rem) / 1.1 | 500 |
| H1 | Newsreader | 2rem / 1.2 | 500 |
| H2 | Inter | 1.5rem / 1.3 | 600 |
| H3 | Inter | 1.125rem / 1.4 | 600 |
| Isi | Inter | 1rem / 1.6 | 400 |
| Isi mode pasien | Inter | 1.125rem / 1.65 | 400 |
| Label, bantuan | Inter | 0.875rem / 1.45 | 500 |
| Kode, ID dokumen | JetBrains Mono | 0.875rem / 1.45 | 500 |

- **T1.** Ukuran minimum 14px. Input minimal 16px agar iOS tidak memperbesar layar.
- **T2.** Panjang baris isi 45–75 karakter.
- **T3.** Gunakan sentence case. DILARANG label HURUF BESAR berspasi lebar sebagai hiasan.
- **T4.** Mono hanya untuk kode, ID, dan terminal admin. Bukan untuk memberi kesan "teknis".

### 4.3 Ruang, bentuk, lapisan

```css
:root {
  --space-1: 4px;  --space-2: 8px;  --space-3: 12px; --space-4: 16px;
  --space-5: 24px; --space-6: 32px; --space-7: 48px; --space-8: 64px; --space-9: 96px;

  --radius-control: 8px;    /* input, tombol kecil */
  --radius-card: 16px;      /* kartu, dialog */
  --radius-pill: 9999px;    /* CTA utama dan chip saja */

  --shadow-float: 0 12px 32px rgba(31,30,29,.10); /* hanya elemen mengambang */

  --z-sticky: 100; --z-drawer: 200; --z-dialog: 300; --z-toast: 400;
}
```

- **R1.** Kelompokkan dengan jarak dan judul dulu; kartu hanya bila isinya berdiri sendiri. DILARANG kartu di dalam kartu di dalam kartu.
- **R2.** DILARANG `backdrop-filter` pada area berisi teks panjang atau data klinis.
- **R3.** DILARANG `!important` baru. Perbaiki spesifisitas selector.
- Breakpoint: 480, 768, 1024, 1280. Rancang dari 360px. Tidak boleh ada scroll horizontal halaman.

### 4.4 Gerak

| Token | Durasi | Untuk |
|---|---|---|
| `--motion-press` | 100ms | Tekan tombol, toggle |
| `--motion-ui` | 200ms | Buka menu, tooltip, tab |
| `--motion-layout` | 300ms | Drawer, dialog |
| `--ease` | `cubic-bezier(.16,1,.3,1)` | Semua di atas |

- **M1.** Gerak hanya untuk menunjukkan apa yang berubah.
- **M2. DILARANG** animasi `infinite` kecuali indikator proses yang sedang berjalan.
- **M3. DILARANG** fade-up di setiap section, scroll-jacking, dan parallax pada teks.
- **M4. WAJIB:**

```css
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after {
    animation-duration: .01ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: .01ms !important;
    scroll-behavior: auto !important;
  }
}
```

(Ini satu-satunya pengecualian R3.) Animasi canvas di JavaScript juga WAJIB berhenti lewat `matchMedia`.

---

## 5. Sepuluh heuristik Nielsen

Dikembangkan Jakob Nielsen bersama Rolf Molich (1990), dirumuskan menjadi 10 butir oleh Nielsen (1994). Usability diukur dari lima aspek: *learnability, efficiency, memorability, errors, satisfaction*.

### H1. Visibility of system status (status sistem terlihat)

**Arti:** pengguna selalu tahu apa yang sedang terjadi, apa yang sudah dilakukan, dan langkah selanjutnya.
**Tujuan:** menghilangkan keraguan "tersimpan atau belum?" yang memicu klik ganda dan cemas.

- **H1.1 WAJIB** respons visual ≤0,1 detik setelah aksi.
- **H1.2 WAJIB** indikator bila proses >1 detik; bila >10 detik tampilkan progres, langkah saat ini, dan tombol batal.
- **H1.3 WAJIB** formulir biomarker menampilkan "12 dari 32 terisi", bagian aktif, dan status simpan draf.
- **H1.4 WAJIB** status koneksi, mikrofon (mendengarkan / memproses / berbicara), dan verifikasi nakes (menunggu / tervalidasi, oleh siapa, kapan).
- **DILARANG:** progres palsu, tahapan "Thinking Deeply" yang dianimasikan tanpa status nyata, titik hijau "Ready" yang ditulis statis.
- **Uji:** putuskan jaringan saat prediksi. Layar harus menjelaskan keadaan dalam 10 detik dan tidak berputar selamanya.

### H2. Match between system and the real world (sesuai dunia nyata)

**Arti:** bahasa, konsep, ikon, dan urutan mengikuti kebiasaan pengguna.
**Tujuan:** pengguna paham tanpa belajar istilah mesin.

- **H2.1 WAJIB** bahasa Indonesia awam lebih dulu, istilah klinis menyusul: "Tes ingatan singkat (MMSE, 0–30)".
- **H2.2 WAJIB** setiap input angka punya satuan, rentang, dan contoh (mmHg, mg/dL, kg/m²).
- **H2.3** Urutan formulir mengikuti wawancara klinis: identitas, keseharian, riwayat, pemeriksaan, ingatan dan perilaku.
- **H2.4** Ikon mengikuti benda yang dikenal, selalu dengan label.
- **DILARANG** menampilkan ke pasien: `logit z`, `XGBoost`, `epochs`, `inferensi`, nama variabel seperti `CholesterolLDL`, atau perintah `/predict`.
- **Uji:** bacakan layar ke orang non-teknis; ia dapat menjelaskan ulang dengan kata sendiri.

### H3. User control and freedom (kendali dan kebebasan)

**Arti:** selalu ada jalan keluar yang jelas dari tindakan yang tidak diinginkan.
**Tujuan:** pengguna berani mencoba karena tidak merasa terjebak.

- **H3.1 WAJIB** Kembali, Batal, dan Tutup pada setiap alur; dialog bisa ditutup dengan `Esc`.
- **H3.2 WAJIB** data tetap ada saat mundur, refresh, atau sesi habis.
- **H3.3** Utamakan **Urungkan** untuk aksi yang bisa dibalik (hapus satu percakapan).
- **H3.4 WAJIB** intro, suara, dan video bisa dilewati, dijeda, dan dimatikan. Tidak ada autoplay bersuara.
- **DILARANG:** memaksa login sebelum pengguna tahu apa yang akan diperoleh, popup yang menutup konten tanpa tombol tutup, menimpa perilaku tombol Back atau scroll bawaan.
- **Uji:** dari langkah mana pun, pengguna bisa keluar dalam maksimal 2 aksi tanpa kehilangan data.

### H4. Consistency and standards (konsisten dan sesuai standar)

**Arti:** warna, font, bentuk, ukuran, dan istilah yang sama berarti hal yang sama; ikuti konvensi platform.
**Tujuan:** beban kognitif turun karena pengguna tidak belajar ulang di tiap halaman.

- **H4.1 WAJIB** satu file token untuk welcome, app, nakes, admin, dan riset.
- **H4.2 WAJIB** satu nama per hal: "Cek risiko", "Hasil skrining", "Dokumen konsultasi", "Kode nakes".
- **H4.3 WAJIB** satu tombol utama per layar, di posisi yang sama dalam satu alur.
- **H4.4** Pakai elemen HTML asli: `button`, `a`, `label`, `dialog`, `table`.
- **DILARANG:** nomor versi atau metrik berbeda antarhalaman, `div` sebagai tombol, gaya tombol baru per section.
- **Uji:** cari metrik dan nomor versi di seluruh `public/`; hanya boleh satu nilai.

### H5. Error prevention (pencegahan kesalahan)

**Arti:** cegah masalah sejak awal; minta konfirmasi sebelum tindakan penting.
**Tujuan:** data klinis yang salah menghasilkan skor yang salah.

- **H5.1 WAJIB** `inputmode`, `min`, `max`, dan validasi saat meninggalkan kolom.
- **H5.2 WAJIB** pilihan (radio, chip) untuk nilai terbatas, bukan ketik bebas.
- **H5.3 WAJIB** layar **Periksa data** sebelum menghitung; setiap baris bisa diubah.
- **H5.4 WAJIB** konfirmasi spesifik untuk hapus riwayat, reset, validasi nakes, latih ulang model: sebutkan objek dan akibatnya. Tombol: "Hapus 12 percakapan" / "Batal".
- **H5.5 DILARANG** mengisi nilai kosong dengan angka default secara diam-diam. Tandai "Tidak tahu" dan jelaskan pengaruhnya.
- **DILARANG:** konfirmasi "Apakah Anda yakin?" tanpa konteks, atau konfirmasi untuk hal sepele.
- **Uji:** masukkan MMSE 45, tekanan darah -10, dan huruf pada kolom angka. Semuanya harus tertahan.

### H6. Recognition rather than recall (mengenali, bukan mengingat)

**Arti:** informasi dan pilihan terlihat atau mudah dipanggil.
**Tujuan:** penting untuk pengguna dengan keluhan ingatan.

- **H6.1 WAJIB** label selalu terlihat. DILARANG placeholder sebagai satu-satunya label.
- **H6.2 WAJIB** tombol untuk setiap fitur; slash command hanya jalan pintas.
- **H6.3** Tampilkan data terakhir, riwayat hasil, dan "Lanjutkan pengisian".
- **H6.4** Kode nakes bisa disalin dan dipindai; pengguna tidak perlu menghafalnya.
- **DILARANG:** menu ikon tanpa label, informasi penting hanya di hover.
- **Uji:** pengguna baru menemukan "hasil terakhir saya" tanpa bantuan dalam 10 detik.

### H7. Flexibility and efficiency of use (fleksibel dan efisien)

**Arti:** mudah bagi pengguna baru, cepat bagi pengguna lama.
**Tujuan:** satu produk melayani pasien dan nakes.

- **H7.1** Pasien: langkah demi langkah. Nakes: tampilan padat, cari kode, pintasan.
- **H7.2 WAJIB** pintasan (`Ctrl/Cmd+K`, slash command) bersifat opsional dan terdokumentasi.
- **H7.3** Sediakan ukuran teks, tema, dan bahasa; simpan pilihan.
- **H7.4** "Ubah data" dari layar hasil tanpa mengulang dari awal.
- **H7.5 WAJIB** semua fungsi dapat dipakai dengan keyboard.
- **DILARANG:** puluhan pengaturan di depan pengguna baru.

### H8. Aesthetic and minimalist design (estetis dan minimalis)

**Arti:** buang informasi yang tidak relevan atau jarang dibutuhkan.
**Tujuan:** setiap elemen tambahan bersaing dengan hasil dan tombol utama.

- **H8.1 WAJIB** setiap layar punya satu fokus yang terlihat dalam 3 detik.
- **H8.2** Maksimal satu elemen dekoratif besar per halaman.
- **H8.3** Detail teknis masuk "Lihat detail model" (disembunyikan secara default).
- **H8.4** Minimalis bukan berarti kosong atau samar: label dan bantuan tetap ada.
- **DILARANG:** metrik yang sama diulang di banner, hero, dan strip; terminal ASCII, maskot, atau widget mengambang di alur klinis.
- **Uji:** tutup satu elemen. Jika tugas tidak terganggu, hapus.

### H9. Help users recognize, diagnose, and recover from errors

**Arti:** pesan kesalahan berbahasa sederhana, menunjuk masalah dengan tepat, memberi solusi, dan terlihat jelas.
**Tujuan:** pengguna bisa pulih sendiri.

- **H9.1 WAJIB** pola: **apa yang terjadi + kenapa (jika diketahui) + cara memperbaiki**.
- **H9.2 WAJIB** pesan di dekat kolom, dihubungkan dengan `aria-describedby`, dengan ikon dan teks.
- **H9.3 WAJIB** input pengguna tetap utuh setelah gagal.
- **DILARANG:** `Error 500`, stack trace, "Oops!", "Terjadi kesalahan" tanpa solusi.

| Buruk | Baik |
|---|---|
| Input tidak valid | Skor MMSE harus 0 sampai 30. Periksa angka yang Anda masukkan. |
| Failed to fetch | Hasil belum bisa dihitung karena koneksi terputus. Data Anda tersimpan. Coba lagi. |
| Kode salah | Kode NKS tidak ditemukan. Formatnya NKS-YY-XXXX-ALZ. |

### H10. Help and documentation (bantuan dan dokumentasi)

**Arti:** sistem idealnya bisa dipakai tanpa dokumentasi, tetapi bantuan tetap tersedia.
**Tujuan:** pengguna menyelesaikan tugas saat tersendat.

- **H10.1 WAJIB** bantuan kontekstual di kolom sulit: "Apa itu MMSE?" beserta cara mendapat nilainya.
- **H10.2 WAJIB** bantuan berisi langkah konkret, singkat, dapat dicari.
- **H10.3** Jalur ke manusia (dokter atau kontak tim) selalu ada di layar hasil.
- **H10.4** Tooltip dapat dibuka lewat sentuh dan keyboard.
- **DILARANG:** tur wajib panjang; tombol FAQ mengambang yang menutupi konten.

---

## 6. Spesifikasi komponen

| Komponen | WAJIB |
|---|---|
| Tombol | Tinggi ≥44px; label kata kerja; state default, hover, focus, active, disabled, loading |
| Fokus | `:focus-visible { outline: 3px solid var(--action); outline-offset: 2px; }` dan DILARANG `outline: none` tanpa pengganti |
| Input | Label di atas, satuan, bantuan, pesan galat, tinggi ≥44px |
| Kartu hasil | Urutan: kategori dalam kata, skor dengan penjelasan, faktor utama, keterbatasan, langkah berikutnya |
| Chat | Penanda jelas pesan AI; bisa dihentikan, disalin, diulang; peringatan AI dapat salah dekat input |
| Dialog | Judul berupa pertanyaan spesifik; fokus terperangkap dan kembali ke pemicu |
| Toast | Hanya konfirmasi ringan; galat tidak boleh hilang otomatis |
| Loading | Skeleton mengikuti bentuk konten; sertakan teks status |
| Kosong | Jelaskan mengapa kosong dan satu aksi: "Belum ada hasil. Cek risiko pertama Anda." |
| Grafik | Judul, sumbu, satuan, sumber, alternatif teks |

Batas kategori risiko (rendah, sedang, tinggi) WAJIB ditetapkan tenaga medis. Agent DILARANG mengarangnya.

---

## 7. Daftar hitam AI slop

| Ciri slop | Ganti dengan |
|---|---|
| Hero: judul besar + gradien + strip statistik | Contoh Peta Biomarker yang bisa dicoba |
| Grid tiga kartu identik berikon | Susunan sesuai isi: urutan, perbandingan, atau paragraf |
| Label kecil huruf besar di atas setiap judul | Judul yang sudah jelas |
| Glassmorphism, glow, blob | Permukaan solid |
| Emoji sebagai ikon | Satu set ikon SVG dengan tebal garis sama |
| Pil "✦ AI-powered", titik status berdenyut | Hapus, atau status nyata |
| "→" ditempel di semua tombol | Label kata kerja yang jelas |
| Deret "A • B • C" dengan font mono | Kalimat atau daftar |
| "Revolusioner, mutakhir, presisi tinggi" | Apa yang dilakukan, dengan angka bersumber |
| Testimoni, logo mitra, angka pengguna karangan | Kosongkan sampai ada yang asli |
| Semua radius pill, semua bayangan sama | Token radius dan bayangan sesuai fungsi |
| Meniru tampilan produk AI lain | Identitas dari subjek Neura |

---

## 8. Suara dan teks

- Sapaan "Anda". Sopan, tenang, langsung.
- Satu gagasan per kalimat, sebaiknya ≤20 kata.
- Nama aksi tetap sepanjang alur: tombol "Simpan data", toast "Data tersimpan".
- Hasil berisiko tinggi: "Jawaban Anda menunjukkan beberapa tanda yang perlu diperiksa dokter. Ini bukan diagnosis."
- Untuk penyuntingan teks, ikuti juga `SKILL.md` (unslop) di root repo.
- Teks ID dan EN WAJIB sama maknanya.

---

## 9. Cara kerja agent

**Sebelum kode**

1. Baca halaman dan token yang sudah ada.
2. Tulis 5 baris: pengguna, tugas, heuristik yang paling terkait, rencana tata letak, elemen yang sengaja tidak dipakai.
3. Tanya bila butuh angka, klaim, atau keputusan medis. Jangan mengarang.

**Saat kode**

4. Perubahan sekecil mungkin; jangan mendesain ulang di luar permintaan.
5. Pakai token; buat semua state (normal, loading, kosong, galat, sukses).

**Setelah kode**

6. Screenshot di 390px dan 1366px, tema terang dan gelap, lalu periksa sendiri.
7. Uji keyboard saja, zoom 200%, reduced motion, dan jaringan putus.
8. Laporkan dengan format ini:

```
Perubahan   : ...
Heuristik   : H1, H5 (cara dipenuhi)
Diuji       : ... (sebutkan yang TIDAK diuji)
Pelanggaran : ID aturan, keparahan, alasan
Perlu keputusan pemilik: ...
```

### Skala keparahan (Nielsen)

| Nilai | Arti | Tindakan |
|---|---|---|
| 0 | Bukan masalah | Abaikan |
| 1 | Kosmetik | Jika sempat |
| 2 | Minor | Jadwalkan |
| 3 | Mayor | Perbaiki sebelum rilis |
| 4 | Katastrofe | Hentikan rilis |

Pelanggaran bagian 3 (kejujuran klinis) selalu bernilai 4.

### Checklist sebelum selesai

- [ ] Tugas utama layar jelas dalam 3 detik
- [ ] H1–H10 diperiksa satu per satu
- [ ] Tidak ada klaim atau angka tanpa sumber
- [ ] Akurasi model tidak tampil sebagai risiko pasien
- [ ] Kontras teks ≥4,5:1; teks besar dan komponen ≥3:1
- [ ] Teks ≥14px; target sentuh ≥44px
- [ ] Fokus keyboard terlihat; urutan tab logis
- [ ] Reduced motion berfungsi
- [ ] Tidak ada scroll horizontal di 360px
- [ ] Tidak ada ciri dari bagian 7
- [ ] Tidak ada hex, `!important`, atau animasi `infinite` baru

Satu kotak kosong berarti pekerjaan belum selesai.

---

## Lampiran: utang desain saat ini

Dari kode repo `HanzzSama/Neura`, commit `af68cb2` (12 Des 2026). Situs live tidak bisa diakses saat audit, font web tidak termuat, dan halaman app tidak sempat dirender. Hapus baris yang sudah diperbaiki.

| Keparahan | Temuan | Aturan |
|---|---|---|
| 4 | Akurasi tampil berbeda: 94.4%, 94.7%, 95.2%, 95.4% | K3, H4 |
| 4 | Precision 92.7% dan recall 91.45% di landing; file laporan: 95.71% dan 88.16% | K3 |
| 4 | Demo pipeline menulis "skor risiko 94.4%" | K2 |
| 4 | Klaim AES-256, zero-knowledge, HIPAA, GDPR, ISO 27001; implementasi enkripsi tidak ditemukan di `public/js`, `app`, `routes` | K4 |
| 4 | "Inferensi berjalan lokal tanpa jejak di server", padahal kode memanggil `POST /api/predict` | K4 |
| 3 | CTA "Mulai Diagnosis Klinis" | K1 |
| 3 | Teks putih di tombol `#D97757` (3,1:1) | W1 |
| 3 | Ukuran font CSS didominasi 10–13px, ada yang 7px | T1 |
| 3 | `prefers-reduced-motion` tidak ditemukan; banyak animasi `infinite` | M2, M4 |
| 3 | `outline: none` muncul 74 kali, `focus-visible` 10 kali | Bagian 6 |
| 2 | 467 warna hex unik; lebih dari 2.000 `!important` | H4, R3 |
| 2 | Nomor versi berbeda (v2.0.0 di README, v2.5.1 dan v1.95.0 di app) | H4 |
| 2 | Metrik diulang di banner, paragraf hero, dan strip statistik | H8 |

Data uji di file laporan: 430 kasus (272 benar negatif, 134 benar positif, 6 salah positif, 18 salah negatif). Artinya 18 dari 152 kasus Alzheimer pada data uji terlewat. Layar hasil "risiko rendah" WAJIB tetap menyarankan periksa ke dokter bila keluhan berlanjut.
