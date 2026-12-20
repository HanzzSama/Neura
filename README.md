# Neura AI — Alzheimer's Early Screening & Clinical Intelligence

Platform skrining dini risiko penyakit Alzheimer berbasis **XGBoost Classifier (32 Biomarker Klinis)**, **Local GGUF LLM**, dan **Neura CLI SDK** dengan antarmuka web multi-peran (*User/Pasien*, *Nakes*, dan *Admin*).

---

## 1. Struktur Proyek Terbaru

```text
Neura/
├── app/
│   ├── Http/Controllers/       # Controller Web & API (User, Nakes, Admin)
│   ├── Models/                 # Model data aplikasi
│   └── Services/
│       ├── ML/                 # Pipeline ML modular (3 file inti)
│       │   ├── connectionDataset.py   # Koneksi & pembersihan dataset CSV
│       │   ├── splitter.py            # Stratified Split (90:10) & 10-Fold CV
│       │   └── XGBoostProcess.py      # Training, evaluasi, prediksi & adapter
│       ├── LLM/                # Local GGUF Bridge & Chat Manager
│       ├── Database/           # MySQL manager & sinkronisasi user
│       ├── Mail/ & Security/   # OTP 2FA, sanitasi input, rate limiter
│       └── Voice/              # Integrasi LiveKit WebRTC (opsional)
├── bootstrap/                  # Inisialisasi aplikasi Flask (create_app)
├── config/                     # Konfigurasi ML (ml.py) & Database (database.py)
├── database/
│   ├── datasets/alzheimer/     # alzheimers_disease_data.csv (2.149 baris)
│   └── migrations/schema.sql   # Skema MySQL terpadu (8 tabel inti)
├── docs/
│   ├── implementations/        # Dokumentasi tahapan ML & implementasi
│   ├── skills/                 # Aturan desain UI/UX (SKILL.md, SKILL-VDN.md)
│   └── others/                 # Keamanan & template data diri
├── neura_cli/                  # Neura CLI SDK (Zero-Auth Terminal Chat)
├── public/
│   ├── admin/                  # admin.html, riset.html, struktur.html
│   ├── nakes/                  # nakes.html, nakes-qr.html, nakes-register.html
│   ├── user/                   # index.html, welcome.html, neurapet.html, verify-email.html
│   ├── pages/                  # privacy-policy.html, terms-of-service.html, dll.
│   ├── css/                    # tokens.css, style.css, profile-fullscreen.css, dll.
│   └── js/                     # Modul JS terpisah per peran & fitur
├── routes/                     # web.py & api.py
├── storage/
│   ├── checkpoints/            # xgboost_alzheimers.json
│   ├── modelML/                # alzheimer_prediction_model.rmp
│   ├── modelsLLM/              # Model GGUF lokal (Llama 3.2 1B, Gemma 2 2B)
│   └── reports/                # alzheimers_xgboost_metrics.json
├── neura.cmd & neura.ps1       # Launcher CLI SDK Windows (CMD & PowerShell)
├── nterli.py & server.py       # CLI manajemen server & migrasi database
├── .env                        # Konfigurasi environment terstruktur
└── requirements.txt            # Dependensi Python produksi
```

---

## 2. Dataset & Pipeline Machine Learning

- **Sumber Dataset:** [Alzheimer's Disease Prediction (Kaggle)](https://www.kaggle.com/code/adhamtarek147/alzheimer-s-disease-prediction#-Alzheimer's-Analysis-and-Prediction-) — `database/datasets/alzheimer/alzheimers_disease_data.csv` (**2.149 baris**, **32 fitur biomarker**, target `Diagnosis` 0 vs 1).
- **Pembersihan (`connectionDataset.py`):** Menghapus kolom non-fitur (`PatientID`, `DoctorInCharge`) dan memisahkan fitur `X` serta target `y`.
- **Pembagian Data (`splitter.py`):**
  - **90% Data Latih** (~1.934 baris) & **10% Data Uji** (~215 baris) menggunakan `train_test_split(..., test_size=0.10, stratify=y, random_state=2001)`.
  - **10-Fold Stratified Cross-Validation** (`StratifiedKFold(n_splits=10, shuffle=True, random_state=2001)`) untuk grid search `learning_rate` dan `max_depth`.
- **Output Skrining:** Menampilkan **Hasil Prediksi** dalam bahasa awam (*Terindikasi Risiko Alzheimer* / *Tidak Terindikasi Alzheimer*) dan **Tingkat Risiko** (*Risiko Tinggi* / *Risiko Rendah*), tanpa menampilkan angka probabilitas teknis.

---

## 3. Fitur Utama Aplikasi Web

1. **Formulir Data Diri Layar Penuh (Fullscreen Canvas):**
   - Tampilan popup terisolasi (`100vw × 100vh`) dengan tema terang & gelap (`tokens.css`).
   - Progress bar 16 segmen klikabel, **Peta 32 Biomarker** (6 klaster), akordion *Petunjuk & info klinis*, serta opsi jujur *"Belum pernah cek"* pada parameter lab/kognitif.
   - Mendukung **shortcut keyboard**: `A–D` / `1–8` untuk memilih opsi, `U` untuk opsi *"Saya belum pernah..."*, `Enter` untuk lanjut antar input/langkah, dan `Esc` untuk menutup sambil menyimpan draf otomatis.
2. **Dokumen Konsultasi & Rujukan Nakes (`/dokumen`):**
   - Menerbitkan kode rujukan `NKS-YY-XXXX-ALZ` dalam kartu ringkas yang siap disalin dan dicetak.
3. **Portal Multi-Peran:**
   - **User (`/chat`):** Skrining `/predict`, `/dokumen`, `/profile`, `/intro`, `/help`.
   - **Nakes (`/nakes`):** Nakes Hub untuk inspeksi kode rujukan dan validasi klinis.
   - **Admin (`/admin`):** Admin Hub dengan section Dataset di posisi teratas, manajemen laporan masalah pengguna (dengan pagination), dan monitoring sistem.

---

## 4. Database (MySQL — 8 Tabel Inti)

Skema terpadu di `database/migrations/schema.sql`:
1. `users` (User, Nakes, Admin, OAuth)
2. `auth_sessions` (Sesi & OTP 2FA)
3. `patient_profiles` (Profil & 32 biomarker pasien)
4. `consultations` (Konsultasi & validasi klinis)
5. `medical_documents` (Dokumen medis & lampiran)
6. `research_articles` (Artikel riset & publikasi)
7. `system_notifications` (Notifikasi sistem)
8. `audit_logs` (Log aktivitas sistem)

Jalankan migrasi dengan:
```powershell
python nterli.py migrate
```

---

## 5. Menjalankan Server & Neura CLI SDK

### Menjalankan Web Server
```powershell
python nterli.py serve
```

### Menjalankan Neura CLI SDK (Zero-Auth Terminal Chat)
```powershell
.\neura          # PowerShell
neura            # CMD
```
Perintah yang tersedia di terminal CLI:
- `/model [1|2|3]` — Pilih mode: `[1]` Dataset Chat Lokal (default), `[2]` Llama 3.2 1B (GGUF), `[3]` Gemma 2 2B (GGUF) dengan constraint topik Alzheimer.
- `/predict` — Input interaktif data klinis pasien (`umur>`, `tinggi badan>`, dll.) untuk skrining XGBoost.
- `/status`, `/eval`, `/data_summary`, `/history`, `/clear`, `/help`, `/exit`.
