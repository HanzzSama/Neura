# Neura AI — Alzheimer's Early Screening & Clinical Intelligence

Platform skrining dini risiko penyakit Alzheimer berbasis **XGBoost Classifier (32 biomarker klinis)**, **Local GGUF LLM**, dan **Neura CLI SDK** dengan antarmuka web multi-peran (*User/Pasien*, *Nakes*, dan *Admin*).

> **Catatan Kejujuran Klinis:** Neura AI adalah alat bantu **skrining risiko awal**, bukan pengganti diagnosis medis resmi. Setiap hasil skrining harus dikonsultasikan dengan dokter spesialis saraf atau geriatri.

### Pratinjau Antarmuka

| Halaman Welcome (`/welcome`) | Workspace Dashboard & Chat (`/chat`) |
| :---: | :---: |
| ![Neura Welcome](public/assets/neura-welcome-thumb.jpg) | ![Neura Dashboard](public/assets/neura-dashboard-thumb.jpg) |

---

## Daftar Isi

1. [Deskripsi Aplikasi & Latar Belakang](#1-deskripsi-aplikasi--latar-belakang)
2. [Kebutuhan Sistem (Library, Tools, & Software)](#2-kebutuhan-sistem-library-tools--software)
3. [Tutorial Lengkap (Dari Awal Hingga Akhir)](#3-tutorial-lengkap-dari-awal-hingga-akhir)
4. [Lokasi Inti Project (Core Project Map)](#4-lokasi-inti-project-core-project-map)
5. [Style & Desain Antarmuka](#5-style--desain-antarmuka)
6. [Entity Relationship Diagram (ERD)](#6-entity-relationship-diagram-erd)
7. [User-Flow Sistem](#7-user-flow-sistem)
8. [Tahapan Machine Learning (End-to-End + Lokasi File & Baris Kode)](#8-tahapan-machine-learning-end-to-end--lokasi-file--baris-kode)
9. [Deskripsi Dataset, Keseimbangan Kelas, & Akurasi Model](#9-deskripsi-dataset-keseimbangan-kelas--akurasi-model)
10. [Kebutuhan Fungsional & Non-Fungsional](#10-kebutuhan-fungsional--non-fungsional)
11. [Stakeholder & Matriks Hak Akses](#11-stakeholder--matriks-hak-akses)
12. [Pengujian & Perintah Manajemen (`nterli.py`)](#12-pengujian--perintah-manajemen-nterlipy)

---

## 1. Deskripsi Aplikasi & Latar Belakang

Penyakit Alzheimer berkembang secara bertahap dan sering kali baru dikenali pada tahap lanjut. **Neura AI** dirancang untuk membantu masyarakat, pendamping pasien, dan tenaga kesehatan melakukan **skrining risiko awal** secara terstruktur, cepat, dan mudah dipahami.

### Arsitektur Hybrid
- **Web App Multi-Peran (Flask + Vanilla JS/CSS):**
  - Portal **User / Pasien** (`/welcome`, `/app` / `/chat`) dengan formulir **Fullscreen Intake Canvas** 16 langkah, percakapan AI, skrining risiko (`/predict`), dan penerbitan lembar rujukan (`/dokumen`).
  - Portal **Tenaga Kesehatan / Nakes** (`/nakes`, `/nakes/register`, `/nakes/code-res`, `/welcome/nakes/qr-code`) untuk memeriksa kode rujukan `NKS-YY-XXXX-ALZ`, menelaah 32 biomarker, dan mencatat validasi klinis.
  - Portal **Administrator** (`/admin`, `/riset`, `/struktur`) untuk mengelola dataset, memantau model & sistem, mengelola laporan pengguna (dengan pagination), mengelola artikel riset, dan menjelajahi struktur proyek.
- **Mesin Inferensi Machine Learning (XGBoost):**
  - Memproses **32 biomarker klinis** dari profil pasien atau sampel dataset.
  - Menampilkan output dalam bahasa awam (**Terindikasi Risiko Alzheimer** / **Tidak Terindikasi Alzheimer**) dan **Tingkat Risiko** (**Risiko Tinggi** / **Risiko Rendah**), tanpa membebani pasien dengan angka probabilitas teknis.
- **Local GGUF LLM & Mode Dataset Chat:**
  - Mendukung percakapan lokal berbasis dataset klinis (`chat_dataset.json`) sebagai mode default yang ringan, serta model GGUF lokal (`llama-3.2-1b-instruct-q4_k_m.gguf` dan `gemma-2-2b-it-q4_k_m.gguf`) dengan batasan domain khusus Alzheimer.
- **Neura CLI SDK (Zero-Auth Terminal Chat):**
  - Dapat dijalankan langsung dari **PowerShell** (`.\neura`) atau **CMD** (`neura`) tanpa autentikasi web, lengkap dengan antarmuka terminal bergaya OpenCode, pemilih mode `/model [1|2|3]`, dan input `/predict` bertahap.

---

## 2. Kebutuhan Sistem (Library, Tools, & Software)

### 2.1 Software & Runtime
| Software / Tool | Fungsi | Keterangan |
| :--- | :--- | :--- |
| **Python 3.10+** | Runtime backend Flask, ML pipeline, & CLI SDK | Direkomendasikan menggunakan virtual environment (`venv/`) |
| **MySQL / MariaDB** | Database relasional (`neura_db`) | Default Laragon / XAMPP di `127.0.0.1:3306` |
| **Browser Modern** | Antarmuka web responsif (360px – Desktop) | Chrome, Edge, atau Firefox versi terbaru |
| **PowerShell / CMD** | Menjalankan server (`nterli.py`) & Neura CLI SDK | Bawaan Windows |
| **Git** *(opsional)* | Version control | Untuk kolaborasi dan riwayat perubahan |
| **RapidMiner** *(opsional)* | Eksplorasi & pemodelan awal (`.rmp`) | Referensi konfigurasi parameter XGBoost |

### 2.2 Python Libraries (`requirements.txt`)
| Kategori | Package | Fungsi Utama |
| :--- | :--- | :--- |
| **Web Server & Framework** | `flask>=3.0.0`, `flask-cors>=4.0.0`, `flask-session>=0.8.0` | Routing web/API, CORS terkonfigurasi, sesi sisi server |
| **Machine Learning & Data** | `xgboost>=2.0.0`, `scikit-learn>=1.3.0`, `imbalanced-learn>=0.12.0`, `joblib>=1.3.0`, `pandas>=2.0.0`, `numpy>=1.24.0`, `tensorflow>=2.13.0`, `matplotlib>=3.7.0` | Pemodelan XGBoost, split stratified, cross-validation, penanganan ketidakseimbangan kelas, serialisasi model, dan visualisasi |
| **Database & Security** | `pymysql>=1.1.0`, `cryptography>=41.0.0` | Koneksi MySQL dan dukungan kriptografi |
| **Config & Utilities** | `python-dotenv>=1.0.0`, `PyYAML>=6.0`, `rich>=13.0.0`, `requests>=2.31.0` | Loader `.env`, config YAML, tampilan terminal `nterli.py`, dan HTTP client |
| **Voice AI & WebRTC** *(opsional)* | `livekit>=1.1.20`, `livekit-api>=1.2.2`, `livekit-agents>=1.8.8`, `livekit-plugins-silero>=1.8.8`, `livekit-plugins-deepgram>=1.8.8`, `livekit-plugins-openai>=1.8.8` | Fitur konsultasi suara real-time |
| **Local LLM** *(opsional)* | `llama-cpp-python>=0.3.0` | Inferensi model GGUF lokal (`storage/modelsLLM/*.gguf`) via CPU/GPU |

### 2.3 Tools Pengembangan (`requirements-dev.txt`)
- **Testing:** `pytest>=7.4.0`, `pytest-cov>=4.1.0` (serta `unittest` bawaan lewat `python nterli.py test`).
- **Code Quality:** `black>=23.0.0`, `flake8>=6.0.0`, `isort>=5.12.0`, `mypy>=1.5.0`.
- **Notebook & Profiling:** `jupyter>=1.0.0`, `ipykernel>=6.25.0`, `tensorboard>=2.13.0`, `memory-profiler>=0.61.0`.

### 2.4 Layanan Eksternal (Opsional)
- **Firebase Auth & Firestore:** Autentikasi akun web dan sinkronisasi data konsultasi.
- **SMTP Gmail (App Password):** Pengiriman kode OTP 2FA & verifikasi email (`smtp.gmail.com:465`).
- **LiveKit Cloud / Deepgram / OpenAI:** Pipeline suara (STT/TTS) untuk konsultasi suara.

---

## 3. Tutorial Lengkap (Dari Awal Hingga Akhir)

### Langkah 1: Siapkan Direktori & Virtual Environment
Buka PowerShell di folder proyek:
```powershell
cd D:\JupyterHanzz\Neura
python -m venv venv
.\venv\Scripts\Activate.ps1
```

### Langkah 2: Instalasi Dependensi
```powershell
pip install -r requirements.txt
```
*(Opsional)* Untuk pengujian & pengembangan:
```powershell
pip install -r requirements-dev.txt
```
*(Opsional)* Untuk menjalankan model GGUF lokal penuh:
```powershell
pip install llama-cpp-python
```

### Langkah 3: Konfigurasi Environment (`.env`)
Pastikan file `.env` di root proyek sudah terisi sesuai lingkungan lokal Anda (6 blok konfigurasi):
```env
# [1] Application
APP_NAME="Neura AI"
APP_ENV=production
APP_DEBUG=false
NEURA_ENV=production

# [2] Security & Session
FLASK_SECRET_KEY=<generate_dengan_secrets.token_hex(32)>
SESSION_COOKIE_SECURE=true
SESSION_COOKIE_HTTPONLY=true
SESSION_COOKIE_SAMESITE=Strict
ALLOWED_ORIGINS=https://neura.ai,https://app.neura.ai,http://localhost:3000

# [3] Database (MySQL / MariaDB)
DB_CONNECTION=mysql
DB_HOST=127.0.0.1
DB_PORT=3306
DB_DATABASE=neura_db
DB_USERNAME=root
DB_PASSWORD=

# [4] Firebase Auth & Admin SDK
FIREBASE_API_KEY=...
FIREBASE_AUTH_DOMAIN=...
FIREBASE_PROJECT_ID=...
FIREBASE_SERVICE_ACCOUNT_PATH=neura-f20b9-firebase-adminsdk-fbsvc-79dcb657de.json

# [5] SMTP Mail (2FA OTP & Verification)
SMTP_HOST=smtp.gmail.com
SMTP_PORT=465
SMTP_EMAIL=...
SMTP_PASSWORD=...
SENDER_NAME=Neura AI

# [6] Voice & Speech (Optional)
LIVEKIT_URL=...
LIVEKIT_API_KEY=...
LIVEKIT_API_SECRET=...
OPENAI_API_KEY=...
DEEPGRAM_API_KEY=...
CARTESIA_API_KEY=
```
> Pastikan tidak pernah meng-commit `.env` atau file service account Firebase ke repository publik.

### Langkah 4: Jalankan MySQL & Migrasi Database
Nyalakan layanan MySQL (Laragon / XAMPP), lalu jalankan migrasi skema 8 tabel inti:
```powershell
python nterli.py migrate
```
*(Opsional)* Cek status database, checkpoint model, dan file GGUF lokal:
```powershell
python nterli.py status
```

### Langkah 5: Jalankan Web Server
```powershell
python nterli.py serve
```
Akses portal melalui browser (default `http://localhost:5000`):
- Landing Page: `http://localhost:5000/welcome`
- Workspace Chat & Skrining Pasien: `http://localhost:5000/chat` (alias `/app`)
- Portal Nakes Hub: `http://localhost:5000/nakes`
- Portal Admin Hub: `http://localhost:5000/admin`
- Studio Riset: `http://localhost:5000/riset`
- Penjelajah Struktur Proyek: `http://localhost:5000/struktur`

### Langkah 6: Alur Penggunaan di Web App
1. **Sebagai User / Pasien:**
   - Buka `/chat` lalu jalankan `/profile` (atau `ubah data diri`).
   - Popup **Fullscreen Intake Canvas** 16 langkah akan terbuka: gunakan tombol `A–D` / `1–8` untuk opsi, `U` untuk opsi *"Saya belum pernah..."*, `Enter` untuk lanjut, dan `Esc` untuk menyimpan draf & keluar.
   - Pada langkah 16 (**Periksa Data**), tinjau **Peta 32 Biomarker** lalu klik **Simpan & Cek Risiko**.
   - Jalankan `/predict` untuk melihat hasil skrining ulang atau `/dokumen` untuk membuat **Kode Rujukan Nakes (`NKS-YY-XXXX-ALZ`)**.
   - Gunakan `/intro` untuk pengenalan Neura AI dan `/help` untuk daftar perintah.
2. **Sebagai Nakes:**
   - Buka `/nakes` atau gunakan `/periksa <KODE_NKS>` di chat untuk meninjau 32 biomarker pasien dan melakukan validasi klinis.
3. **Sebagai Admin:**
   - Buka `/admin` untuk melihat section **Dataset** (paling atas), memantau laporan masalah pengguna (dengan pagination 5 item/halaman dan modal detail bertema gelap), serta mengelola ekosistem platform.

### Langkah 7: Menjalankan Neura CLI SDK (Zero-Auth Terminal)
```powershell
.\neura          # PowerShell
neura            # CMD
```
Mode langsung (*one-shot*):
```powershell
.\neura /status
.\neura /eval
.\neura /data_summary
.\neura "Apa gejala awal Alzheimer?"
```
Perintah interaktif di dalam terminal `neura>`:
- `/model [1|2|3]` — Lihat dan ganti mode:
  - `[1]` **Neura Chat Dataset (Default)** — Ringan, berbasis `chat_dataset.json`.
  - `[2]` **Llama 3.2 1B (GGUF LLM)** — Generatif lokal dengan batasan topik Alzheimer.
  - `[3]` **Gemma 2 2B (GGUF LLM)** — Penalaran klinis lokal dengan batasan topik Alzheimer.
- `/predict` — Input interaktif nilai pasien (`umur>`, `tinggi badan (cm)>`, `berat badan (kg)>`, dll.) dan otomatis menghitung BMI.
- `/status`, `/eval`, `/data_summary`, `/history`, `/reset`, `/info`, `/clear`, `/help`, `/exit`.

> Launcher `neura.ps1` dan `neura.cmd` otomatis memakai `venv\Scripts\python.exe` bila tersedia.

---

## 4. Lokasi Inti Project (Core Project Map)

### 4.1 Pohon Direktori Ringkas
```text
Neura/
├── app/
│   ├── Http/
│   │   ├── Controllers/
│   │   │   ├── Admin/          # Auth, ML, Nakes, Research, Database controllers
│   │   │   ├── Nakes/          # Auth & Consultation controllers
│   │   │   ├── Shared/         # Firebase, Status, Notification, Scaffold, Support
│   │   │   └── User/           # Chat, Consultation, LiveKit, Predict, Profile, Session
│   │   └── Middleware/         # SessionMiddleware.py
│   ├── Models/                 # User, UserProfile, Nakes, Consultation, ResearchDispatch, dll.
│   └── Services/
│       ├── Console/            # ServerBannerService.py
│       ├── Database/           # DatabaseManager, SessionDatabaseService, UserSyncService
│       ├── LLM/                # GGUFBridgeService.py, ChatManagerService.py
│       ├── Logger/             # LoggerService.py
│       ├── Mail/               # EmailVerificationService.py
│       ├── ML/                 # connectionDataset.py, splitter.py, XGBoostProcess.py
│       ├── Notification/       # EmailService.py, NotificationService.py
│       ├── Security/           # AuthAttemptLimiter.py, InputSanitizer.py
│       └── Voice/              # LiveKitVoiceService.py
├── bootstrap/                  # app.py (Flask factory, CORS, session, background checks)
├── config/                     # app.py, database.py, ml.py, admin.py, *.yaml, scaffold_registry.json
├── database/
│   ├── datasets/alzheimer/     # alzheimers_disease_data.csv
│   └── migrations/schema.sql   # Skema MySQL terpadu (8 tabel inti)
├── docs/
│   ├── implementations/        # Dokumentasi tahapan ML & implementasi
│   ├── skills/                 # SKILL.md (unslop), SKILL-VDN.md (desain UI/UX)
│   └── others/                 # SECURITY.md, TEMPLATE_DATA_DIRI.md
├── neura_cli/                  # __init__.py, __main__.py, cli.py, sdk.py, renderer.py
├── public/
│   ├── admin/                  # admin.html, riset.html, struktur.html
│   ├── nakes/                  # nakes.html, nakes-code-res.html, nakes-qr.html, nakes-register.html
│   ├── user/                   # index.html, welcome.html, neurapet.html, verify-email.html
│   ├── pages/                  # data-security.html, maintenance.html, privacy-policy.html, terms-of-service.html
│   ├── component/              # Slot komponen UI reusable
│   ├── layout/                 # Slot template layout
│   ├── css/                    # tokens.css, style.css, profile-fullscreen.css, admin-hub.css, nakes-hub.css, dll.
│   └── js/                     # Modul JS per peran (app-user-*, app-nakes-*, app-admin-*, admin-hub.js, nakes-hub.js, dll.)
├── routes/                     # __init__.py, web.py, api.py, admin.py
├── storage/
│   ├── app/                    # consultations_records.json, nakes_invite_tokens.json, notifications.json, reports/
│   ├── checkpoints/            # xgboost_alzheimers.json, NeuralNetwork.keras
│   ├── framework/sessions/     # File sesi Flask server-side
│   ├── logs/                   # Log aplikasi
│   ├── modelML/                # model_alzheimers_xgb.joblib
│   ├── modelsLLM/              # gemma-2-2b-it-q4_k_m.gguf (1.6 GB), llama-3.2-1b-instruct-q4_k_m.gguf (770 MB)
│   └── reports/                # alzheimers_xgboost_metrics.json, alzheimers_feature_importance.png, NeuralNetwork_eval.json
├── tests/
│   ├── Feature/                # AuthSyncTest.py, ConsultationTest.py, DatabaseV2Test.py, PredictionTest.py
│   └── Unit/                   # XGBoostInferenceTest.py
├── neura.cmd & neura.ps1       # Launcher Neura CLI SDK (Windows)
├── nterli.py & server.py       # Manajemen server, migrasi, training, & testing
├── .env                        # Konfigurasi environment (6 blok terstruktur)
├── requirements.txt            # Dependensi produksi
└── requirements-dev.txt        # Dependensi pengembangan
```

### 4.2 Tabel Pemetaan Modul Inti
| Domain | Lokasi File / Direktori Utama | Tanggung Jawab |
| :--- | :--- | :--- |
| **Machine Learning (Core)** | `app/Services/ML/connectionDataset.py`, `splitter.py`, `XGBoostProcess.py` | Load CSV, drop kolom non-fitur, stratified split 90:10 & 10-Fold CV, grid search, evaluasi, prediksi, dan adapter `AlzheimersPredictor` |
| **Konfigurasi & Artefak ML** | `config/ml.py`, `storage/checkpoints/xgboost_alzheimers.json`, `storage/reports/alzheimers_xgboost_metrics.json`, `storage/modelML/model_alzheimers_xgb.joblib` | Path model aktif, daftar 32 fitur, metrik evaluasi |
| **Local LLM** | `app/Services/LLM/GGUFBridgeService.py`, `ChatManagerService.py`, `storage/modelsLLM/*.gguf` | Pemindaian & pemuatan model GGUF, system prompt, constraint topik Alzheimer, manajemen respons |
| **View HTML — User** | `public/user/index.html`, `welcome.html`, `neurapet.html`, `verify-email.html` | Portal landing, workspace chat & skrining, verifikasi email |
| **View HTML — Nakes** | `public/nakes/nakes.html`, `nakes-register.html`, `nakes-qr.html`, `nakes-code-res.html` | Nakes Hub, pendaftaran nakes, undangan QR, lookup kode |
| **View HTML — Admin** | `public/admin/admin.html`, `riset.html`, `struktur.html` | Admin Hub, Studio Riset, Explorer struktur proyek |
| **View HTML — Pages** | `public/pages/privacy-policy.html`, `terms-of-service.html`, `data-security.html`, `maintenance.html` | Halaman kebijakan & halaman pemeliharaan |
| **CSS & Design System** | `public/css/tokens.css`, `profile-fullscreen.css`, `style.css`, `admin-hub.css`, `nakes-hub.css`, `responsive-app.css` | Token warna terang/gelap, tipografi, layout responsif, fullscreen intake |
| **Frontend JS** | `public/js/app-chat.js`, `app-auth.js`, `app-user-profile.js`, `app-user-predict.js`, `app-user-consultation.js`, `admin-hub.js`, `nakes-hub.js` | Interaksi chat, manajemen role, popup fullscreen 16 langkah, kartu prediksi/dokumen |
| **Routing & API** | `routes/web.py`, `routes/api.py`, `routes/admin.py` | Mapping URL HTML, guard maintenance, explorer file, blueprint REST API |
| **Bootstrap & Sistem** | `bootstrap/app.py`, `nterli.py`, `server.py`, `app/Services/Console/ServerBannerService.py` | Factory Flask, CORS, Flask-Session, pembersihan sesi kadaluarsa, pre-warm background |
| **Middleware & Keamanan** | `app/Http/Middleware/SessionMiddleware.py`, `app/Services/Security/AuthAttemptLimiter.py`, `InputSanitizer.py`, `app/Services/Mail/EmailVerificationService.py` | Decorators sesi (`require_admin_session`), rate limit login/OTP, sanitasi input, verifikasi email |
| **Controller** | `app/Http/Controllers/User/*`, `Nakes/*`, `Admin/*`, `Shared/*` | Logika endpoint per peran (Flask Blueprints) |
| **Models** | `app/Models/*.py` | Representasi entitas `User`, `UserProfile`, `Nakes`, `Consultation`, `PredictionRecord`, `ResearchDispatch` |
| **Database & Schema** | `config/database.py`, `database/migrations/schema.sql`, `app/Services/Database/*.py` | Koneksi MySQL, 8 tabel inti, sinkronisasi user & sesi |
| **CLI SDK** | `neura_cli/cli.py`, `sdk.py`, `renderer.py`, `neura.ps1`, `neura.cmd` | Chat terminal tanpa autentikasi, switcher `/model`, input `/predict` interaktif |

---

## 5. Style & Desain Antarmuka

Antarmuka Neura mengacu pada pedoman desain di [SKILL-VDN.md](docs/skills/SKILL-VDN.md) (berbasis 10 heuristik Nielsen & pagar anti-slop), [SKILL.md](docs/skills/SKILL.md), dan token terpusat di [tokens.css](public/css/tokens.css).

### 5.1 Design Tokens Warna (`public/css/tokens.css`)
| Token | Mode Terang (`:root`) | Mode Gelap (`[data-theme="dark"]`) | Kegunaan |
| :--- | :--- | :--- | :--- |
| `--bg` | `#FAF9F5` (Warm Linen) | `#21201C` | Latar belakang utama & kanvas fullscreen |
| `--bg-subtle` | `#F0EEE6` | `#191815` | Latar strip progres, kotak kode NKS, akordion |
| `--surface` | `#FFFFFF` | `#282622` | Permukaan kartu, opsi pilihan, modal |
| `--text` | `#1F1E1D` | `#EDEBE6` | Teks utama (kontras tinggi) |
| `--text-2` | `#63615A` | `#A3A099` | Teks pendukung & label sekunder |
| `--text-3` | `#6F6C64` | `#9A968D` | Petunjuk halus |
| `--brand` | `#D97757` | `#D97757` | Aksen dekoratif & titik Peta Biomarker |
| `--action` | `#A84B2F` | `#E8906F` | Tombol utama, tautan, border aktif |
| `--action-hover` | `#8F3D25` | `#F0A58A` | State hover tombol utama |
| `--success` | `#2E7D32` | `#66BB6A` | Status selesai / risiko rendah |
| `--warning` | `#B45309` | `#F59E0B` | Status belum diketahui / perlu perhatian |
| `--danger` | `#C62828` | `#FF6B66` | Galat / risiko tinggi |
| `--line` | `#DCD6C8` | `#44413B` | Garis pemisah & border kartu |
| `--line-input` | `#8A857A` | `#8A857A` | Border input agar tetap tegas |

### 5.2 Tipografi & Bentuk
- **Display / Pertanyaan Utama:** `Newsreader` (serif editorial yang tenang dan hangat).
- **Isi / UI / Label:** `Inter` (ukuran nyaman, input minimal `16px`).
- **Kode / ID Dokumen / Terminal:** `JetBrains Mono` (khusus kode `NKS-YY-XXXX-ALZ`, `DOC-...`, dan CLI).
- **Radius Token:** `--radius-control: 8px`, `--radius-card: 16px`, `--radius-pill: 9999px`.
- **Spacing Token:** Skala `4px` hingga `96px` (`--space-1` sampai `--space-9`).

### 5.3 Elemen Khas & Aksesibilitas
- **Fullscreen Intake Canvas (`profile-fullscreen.css`):** Popup terisolasi `100vw × 100vh` dengan 16 segmen progres klikabel, opsi bertumpuk vertikal (`A`, `B`, `C`, ...), custom number stepper terpisah (`−`/`+`), custom dropdown **Negara Asal**, akordion **Petunjuk & info klinis**, dan opsi jujur **"Saya belum pernah..."** (`U`).
- **Peta 32 Biomarker:** Matriks titik 6 klaster (*Demografi, Fisik, Gaya Hidup, Riwayat Medis, Vital & Lab, Kognitif & Gejala*) yang membedakan status **terisi**, **belum diketahui**, dan **kosong**.
- **Gerak & Kontras:** Durasi token `100ms / 200ms / 300ms` dengan `cubic-bezier(0.16, 1, 0.3, 1)`, mendukung `@media (prefers-reduced-motion: reduce)`, target sentuh `>= 44px`, dan fokus keyboard `:focus-visible`.

---

## 6. Entity Relationship Diagram (ERD)

Skema database MySQL (`neura_db`) di [database/migrations/schema.sql](database/migrations/schema.sql) telah diringkas dari 22 tabel lama menjadi **8 tabel inti**.

```mermaid
erDiagram
    users ||--o{ auth_sessions : "memiliki sesi/OTP"
    users ||--o| patient_profiles : "memiliki profil & 32 biomarker"
    users ||--o{ consultations : "sebagai pasien"
    users ||--o{ consultations : "sebagai nakes validator"
    users ||--o{ medical_documents : "memiliki dokumen"
    users ||--o{ system_notifications : "menerima notifikasi"
    users ||--o{ audit_logs : "melakukan aksi (actor_uid)"

    users {
        bigint id PK
        varchar uid UK
        varchar email UK
        varchar name
        varchar full_name
        varchar phone
        text photo_url
        text avatar_url
        enum role "User | Nakes | Admin"
        varchar password_hash
        varchar oauth_provider
        varchar oauth_subject
        varchar nakes_str_number
        varchar nakes_institution
        tinyint is_verified
        json profile_meta
        timestamp created_at
        timestamp updated_at
    }

    auth_sessions {
        bigint id PK
        bigint user_id FK
        varchar session_token UK
        varchar otp_code
        timestamp otp_expires_at
        varchar ip_address
        varchar user_agent
        timestamp expires_at
        timestamp created_at
    }

    patient_profiles {
        bigint id PK
        bigint user_id FK "UK"
        varchar full_name
        int age
        tinyint gender
        decimal bmi
        decimal mmse
        decimal functional_assessment
        decimal adl
        json biomarkers_json
        timestamp updated_at
    }

    consultations {
        bigint id PK
        varchar nakes_code UK
        bigint patient_user_id FK
        bigint nakes_user_id FK
        json messages_json
        enum validation_status "pending | validated | rejected"
        text validation_notes
        timestamp validated_at
        timestamp created_at
    }

    medical_documents {
        bigint id PK
        varchar doc_code UK
        bigint user_id FK
        varchar title
        json content_json
        varchar attachment_path
        timestamp created_at
    }

    research_articles {
        bigint id PK
        varchar slug UK
        varchar title
        text summary
        longtext content
        enum status "draft | published"
        json dispatch_meta
        timestamp published_at
        timestamp created_at
    }

    system_notifications {
        bigint id PK
        bigint user_id FK
        varchar category
        varchar title
        text message
        tinyint is_read
        timestamp created_at
    }

    audit_logs {
        bigint id PK
        varchar actor_uid FK
        varchar action
        varchar target
        json details_json
        timestamp created_at
    }
```

> Catatan: Foreign key eksplisit (`ON DELETE CASCADE`) diterapkan pada `auth_sessions.user_id` dan `patient_profiles.user_id` menuju `users.id`; relasi lainnya (`consultations`, `medical_documents`, `system_notifications`, `audit_logs`) diindeks secara logis di skema untuk fleksibilitas sinkronisasi.

---

## 7. User-Flow Sistem

```mermaid
flowchart TD
    Start(["Pengguna Mengakses Neura"]) --> Mode{"Pilih Jalur Akses"}

    Mode -->|"Web App"| Welcome["Halaman /welcome"]
    Welcome --> Auth["Login / Registrasi / Verifikasi Email"]
    Auth --> Role{"Peran Pengguna"}

    Role -->|"User / Pasien"| Chat["Workspace /chat"]
    Chat --> Intake["Popup Fullscreen Data Diri (16 Langkah)"]
    Intake --> Review["Periksa Data & Peta 32 Biomarker"]
    Review --> Predict["POST /api/predict (XGBoost 32 Biomarker)"]
    Predict --> Result["Hasil Skrining (Bahasa Awam + Tingkat Risiko)"]
    Result --> Doc["Perintah /dokumen → Kode NKS-YY-XXXX-ALZ"]
    Doc --> ChatAI["Konsultasi AI (Dataset / GGUF LLM)"]

    Role -->|"Nakes"| NakesHub["Portal /nakes (Nakes Hub)"]
    Doc -. "Serahkan Kode NKS" .-> Lookup["Lookup Kode /periksa NKS-..."]
    NakesHub --> Lookup
    Lookup --> Validate["Telaah 32 Biomarker & Validasi Klinis"]

    Role -->|"Admin"| AdminHub["Portal /admin (Admin Hub)"]
    AdminHub --> AdminTasks["Section Dataset, Laporan User (Pagination), Riset (/riset), Explorer (/struktur)"]

    Mode -->|"Terminal (Zero-Auth)"| CLI["Jalankan .\\neura / neura"]
    CLI --> CLIMode["Mode Default: Dataset Chat Lokal"]
    CLIMode --> CLICmd{"Perintah CLI"}
    CLICmd -->|"/model 1, 2, 3"| SwitchLLM["Ganti Dataset / Llama 3.2 1B / Gemma 2 2B"]
    CLICmd -->|"/predict"| CLIPredict["Input Interaktif Pasien → XGBoostProcess"]
    CLICmd -->|"/status / /eval / /data_summary"| CLIInfo["Inspeksi Model & Dataset"]
```

---

## 8. Tahapan Machine Learning (End-to-End + Lokasi File & Baris Kode)

Berikut adalah alur lengkap pipeline Machine Learning dari konfigurasi hingga inferensi prediksi beserta **direktori, nama file, dan nomor baris** aktual di codebase:

### Tahap 1 — Konfigurasi Path, Model, & 32 Fitur
- **File:** `config/ml.py`
- **Baris `11–20`:** Definisi direktori (`STORAGE_DIR`, `CHECKPOINTS_DIR`, `REPORTS_DIR`, `MODELS_LLM_DIR`, `DATASETS_DIR`), file model aktif (`XGBOOST_MODEL_FILE = CHECKPOINTS_DIR / "xgboost_alzheimers.json"`), file metrik (`XGBOOST_METRICS_FILE`), dan dataset (`ALZHEIMER_DATASET_CSV`).
- **Baris `23–33`:** Daftar resmi `FEATURE_NAMES` (32 biomarker klinis).
- **Baris `35`:** `LABEL_MAPPING = {0: "No Alzheimer's", 1: "Alzheimer's Disease"}`.

### Tahap 2 — Koneksi & Pembersihan Dataset
- **File:** `app/Services/ML/connectionDataset.py`
- **Baris `13–14`:** Penetapan kolom yang dibuang (`DROP_COLUMNS = ["PatientID", "DoctorInCharge"]`) dan kolom target (`TARGET_COLUMN = "Diagnosis"`).
- **Baris `20–25`:** `ConnectionDataset.load_raw()` memvalidasi keberadaan file CSV dan membacanya via `pd.read_csv`.
- **Baris `27–40`:** `ConnectionDataset.load_features_and_target()` menghapus kolom non-fitur, memverifikasi keberadaan kolom `Diagnosis`, lalu mengembalikan `(X, y, feature_names)`.

### Tahap 3 — Pembagian Data (90% Training / 10% Testing & 10-Fold CV)
- **File:** `app/Services/ML/splitter.py`
- **Baris `15–24`:** `DatasetSplitter.split_train_test()` membagi data menggunakan `train_test_split(X, y, test_size=0.10, stratify=y, random_state=2001)` agar proporsi kelas `Diagnosis` `0` dan `1` tetap seimbang di kedua subset.
- **Baris `26–28`:** `DatasetSplitter.get_kfold()` membangun `StratifiedKFold(n_splits=10, shuffle=True, random_state=2001)` untuk validasi silang.

### Tahap 4 — Pelatihan, Grid Search, & Evaluasi XGBoost
- **File:** `app/Services/ML/XGBoostProcess.py`
- **Baris `31–49`:** `XGBoostProcess._build_model()` membangun `xgb.XGBClassifier` (`n_estimators=25`, `booster="gbtree"`, `tree_method="hist"`, `device="cpu"`, `eval_metric="logloss"`).
- **Baris `51–95`:** `XGBoostProcess.train()` memuat `(X, y)` dari `ConnectionDataset`, menjalankan **10-Fold Stratified CV** dengan grid search `learning_rate` (`0.10`–`0.20`, 11 langkah) × `max_depth` (`4`, `5`) = **22 kombinasi**, memilih parameter terbaik berdasarkan akurasi CV tertinggi (tie-breaker: ROC-AUC CV), lalu melatih model final pada split **90% train / 10% test** (baris `83`), menyimpan model ke `storage/checkpoints/xgboost_alzheimers.json` (baris `89–90`), dan menulis metrik ke `storage/reports/alzheimers_xgboost_metrics.json` (baris `93–94`).
- **Baris `97–123`:** `XGBoostProcess.evaluate()` menghitung metrik `accuracy`, `precision`, `recall`, `f1`, `roc_auc`, dan `confusion_matrix`.

### Tahap 5 — Inferensi Prediksi & Pemetaan Profil Pasien
- **File:** `app/Services/ML/XGBoostProcess.py`
  - **Baris `125–152`:** `XGBoostProcess.predict()` memuat model dari `XGBOOST_MODEL_FILE` (mendukung fallback JSON jika `.joblib` tidak kompatibel), menjalankan `predict_proba`, dan menghasilkan `diagnosis` (`0`/`1`), `is_positive`, serta nilai internal.
  - **Baris `155–183`:** Adapter `AlzheimersPredictor` (dipanggil controller via `predict_patient()` / `predict()`) menerjemahkan hasil ke label bahasa awam (*Terindikasi Risiko Alzheimer* / *Tidak Terindikasi Alzheimer*) dan tingkat risiko (*Risiko Tinggi* / *Risiko Rendah*).
- **File:** `app/Http/Controllers/User/user_predict.py`
  - **Baris `26–94`:** `map_user_profile_to_features()` mengonversi input profil pasien (camelCase/snake_case, termasuk kalkulasi BMI dari tinggi/berat badan) menjadi dictionary 32 fitur dataset.
  - **Baris `97–185`:** Endpoint `POST/GET /api/predict` (`api_predict()`) memanggil `AlzheimersPredictor().predict_patient()`, menyusun `key_markers`, dan mengembalikan JSON respons bersih **tanpa field probabilitas**.

> **Ringkasan Alur:** `config/ml.py` → `connectionDataset.py` → `splitter.py` → `XGBoostProcess.py` (`train` / `evaluate` / `predict`) → `user_predict.py` (`/api/predict`) → `public/js/app-user-predict.js` (atau `neura_cli/sdk.py` di terminal).

---

## 9. Deskripsi Dataset, Keseimbangan Kelas, & Akurasi Model

### 9.1 Sumber & Struktur Dataset
- **Sumber:** [Alzheimer's Disease Prediction — Kaggle](https://www.kaggle.com/code/adhamtarek147/alzheimer-s-disease-prediction#-Alzheimer's-Analysis-and-Prediction-)
- **Lokasi File:** `database/datasets/alzheimer/alzheimers_disease_data.csv`
- **Dimensi:** **2.149 baris** × **35 kolom** (32 fitur biomarker + kolom target `Diagnosis` + 2 kolom non-fitur yang dibuang: `PatientID` dan `DoctorInCharge`).

### 9.2 Keseimbangan Kelas & Pembagian Dataset
Dataset bersifat **imbalanced moderat** (rasio negatif terhadap positif sekitar **1,83 : 1**):

| Subset | Jumlah Baris | `Diagnosis = 0` (Negatif) | `Diagnosis = 1` (Positif) | Keterangan |
| :--- | ---: | ---: | ---: | :--- |
| **Dataset Original (100%)** | **2.149** | 1.389 (64,63%) | 760 (35,37%) | Sumber CSV utuh |
| **Training (90%)** | **1.934** | 1.250 (64,63%) | 684 (35,37%) | Split aktif di `splitter.py` (`random_state=2001`) |
| **Testing (10%)** | **215** | 139 (64,65%) | 76 (35,35%) | Holdout aktif di `splitter.py` |
| **Training (80%)** | 1.719 | 1.111 (64,63%) | 608 (35,37%) | Acuan laporan evaluasi tersimpan saat ini |
| **Testing (20%)** | 430 | 278 (64,65%) | 152 (35,35%) | Holdout pada laporan JSON tersimpan |

### 9.3 Hasil Evaluasi Model Tersimpan (`storage/reports/alzheimers_xgboost_metrics.json`)
| Parameter / Metrik | Nilai |
| :--- | :--- |
| **Algoritma** | `XGBoost Classifier (model.rmp Aligned)` |
| **Hyperparameter Terbaik** | `n_estimators = 25`, `max_depth = 4`, `learning_rate = 0.16`, `scale_pos_weight = 1.8276` |
| **10-Fold CV Accuracy** | **95,25%** (`0.9525`) |
| **10-Fold CV ROC-AUC** | **94,98%** (`0.9498`) |
| **Test Accuracy (Holdout 430 data)** | **94,42%** (`0.9442`) |
| **Test Precision** | **94,44%** (`0.9444`) |
| **Test Recall** | **89,47%** (`0.8947`) |
| **Test F1-Score** | **91,89%** (`0.9189`) |
| **Test ROC-AUC** | **92,83%** (`0.9283`) |
| **Confusion Matrix `[[TN, FP], [FN, TP]]`** | `[[270, 8], [16, 136]]` |

- Dari 430 kasus uji pada laporan tersimpan: **270** benar negatif, **136** benar positif, **8** salah positif, dan **16** salah negatif (kasus terlewat). Oleh karena itu, hasil *"risiko rendah"* tetap disertai anjuran untuk berkonsultasi dengan dokter bila keluhan berlanjut.
- > *Catatan:* Setelah menjalankan ulang `python nterli.py train:xgboost` menggunakan split 90:10 terbaru, angka di `storage/reports/alzheimers_xgboost_metrics.json` akan diperbarui otomatis.

---

## 10. Kebutuhan Fungsional & Non-Fungsional

### 10.1 Kebutuhan Fungsional (FR)
1. **Manajemen Profil & Fullscreen Intake:** Pengguna dapat mengisi, menyimpan draf otomatis, meninjau **Peta 32 Biomarker**, dan mengubah 32 parameter klinis melalui popup layar penuh 16 langkah dengan shortcut keyboard (`A–D`, `1–8`, `U`, `Enter`, `Esc`).
2. **Skrining Risiko Alzheimer (`/predict`):** Sistem memetakan profil pasien ke 32 fitur dan mengembalikan hasil skrining serta tingkat risiko dalam bahasa awam tanpa menampilkan probabilitas mentah.
3. **Konsultasi AI Berbasis Dataset & GGUF LLM:** Pengguna dapat berkonsultasi seputar Alzheimer menggunakan mode dataset ringan atau GGUF LLM lokal (`Llama 3.2 1B` / `Gemma 2 2B`) dengan constraint ketat khusus topik Alzheimer.
4. **Penerbitan Dokumen & Kode Rujukan (`/dokumen`):** Sistem menerbitkan kartu lembar hasil skrining lengkap dengan kode unik `NKS-YY-XXXX-ALZ` yang dapat disalin dan dicetak.
5. **Inspeksi & Validasi Nakes (`/nakes`):** Nakes dapat mencari kode rujukan pasien, meninjau biomarker, dan mencatat status validasi klinis (`pending` / `validated` / `rejected`).
6. **Administrasi Sistem (`/admin`):** Admin dapat memantau dataset (posisi paling atas), menangani laporan masalah pengguna (dengan pagination 5 item/halaman), mengelola riset (`/riset`), dan menelusuri struktur proyek (`/struktur`).
7. **Neura CLI SDK:** Pengguna dapat menjalankan chat AI, mengganti model (`/model 1|2|3`), mengecek status/metrik, dan melakukan `/predict` langsung dari PowerShell/CMD tanpa autentikasi.

### 10.2 Kebutuhan Non-Fungsional (NFR)
1. **Keamanan:** Proteksi sesi Flask server-side (`HttpOnly`, `SameSite=Strict`), OTP 2FA email untuk admin, pembatasan percobaan login (`AuthAttemptLimiter`), sanitasi input (`InputSanitizer`), dan pemblokiran file sensitif (`.env`, `secret`, `key`, `token`) pada endpoint `/api/file-content`.
2. **Kejujuran & Etika Klinis:** Hasil selalu diberi label skrining awal (bukan diagnosis), menyertakan keterbatasan model, dan membedakan metrik akurasi model dari risiko pasien.
3. **Aksesibilitas & Kenyamanan:** Kontras warna memenuhi token `tokens.css` (mode terang & gelap), target sentuh `>= 44px`, navigasi keyboard penuh, dan dukungan `prefers-reduced-motion`.
4. **Kinerja & Ringan:** Mode default chat menggunakan pencocokan dataset lokal (tanpa beban RAM GGUF), pagination daftar laporan di Admin Hub (5 laporan/halaman), dan pembersihan sesi kadaluarsa otomatis di background thread setiap 1 jam.
5. **Portabilitas & Modularitas:** Pemisahan bersih antara `connectionDataset.py`, `splitter.py`, dan `XGBoostProcess.py`, serta CLI SDK yang berjalan lintas CMD/PowerShell dengan deteksi otomatis `venv`.

---

## 11. Stakeholder & Matriks Hak Akses

| Fitur / Portal | User (Pasien / Pendamping) | Nakes (Tenaga Kesehatan) | Admin (Administrator) | Pengguna CLI SDK (Lokal) |
| :--- | :---: | :---: | :---: | :---: |
| `/welcome`, kebijakan & informasi publik | Akses | Akses | Akses | — |
| `/chat` — Percakapan AI (Dataset / LLM) | Akses | Akses | Akses | Akses (`.\neura`) |
| `/profile` — Fullscreen Data Diri (16 Langkah) | Akses | Akses pasien aktif | Akses | Input via `/predict` |
| `/predict` — Skrining Risiko 32 Biomarker | Akses | Akses pasien aktif | Akses | Akses |
| `/dokumen` — Cetak & Kode Rujukan `NKS-...` | Akses (milik sendiri) | Lihat dossier pasien | Akses | — |
| `/periksa <KODE>` — Validasi Kode NKS | Dibatasi | Akses penuh | Akses penuh | — |
| `/nakes` — Nakes Hub & Validasi Klinis | Ditolak | Akses penuh | Akses penuh | — |
| `/admin` — Admin Hub, Dataset & Laporan User | Ditolak | Ditolak | Akses penuh | Read-only (`/status`, `/eval`, `/data_summary`) |
| `/riset` — Studio Riset & Artikel | Ditolak | Ditolak | Akses penuh | — |
| `/struktur` — Explorer Struktur Proyek | Ditolak | Ditolak | Akses penuh | — |
| Training ulang model (`nterli.py train`) | Ditolak | Ditolak | Akses penuh (lokal) | — |

---

## 12. Pengujian & Perintah Manajemen (`nterli.py`)

```powershell
python nterli.py serve            # Jalankan web server (default port 5000)
python nterli.py serve --no-browser --quiet
python nterli.py migrate          # Jalankan migrasi skema MySQL (8 tabel inti)
python nterli.py db:seed          # Seed data awal database (alias: seed)
python nterli.py train:xgboost    # Latih ulang model XGBoost (alias: train)
python nterli.py test             # Jalankan automated test suite (tests/Unit & tests/Feature)
python nterli.py status           # Cek status MySQL, checkpoint XGBoost, & model GGUF
```
