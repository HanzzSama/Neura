# Tahapan Machine Learning Neura AI (Line-by-Line & File-by-File)

Dokumentasi teknis lengkap alur **Machine Learning (XGBoost Classifier — 32 Biomarker Klinis)** dari tahap **Konfigurasi → Connection → Splitter → Proses (Training, Evaluasi, Prediksi) → Output (API Web, CLI, & Artefak)** lengkap dengan **lokasi file dan nomor baris kode aktual**.

---

## 1. Diagram Alur Pipeline Machine Learning

```mermaid
flowchart TD
    A["config/ml.py\nPath Dataset, Model, 32 Fitur, Label"] --> B["app/Services/ML/connectionDataset.py\nConnectionDataset.load_raw()\nload_features_and_target()"]
    B --> C["app/Services/ML/splitter.py\nDatasetSplitter.get_kfold() (10-Fold)\nsplit_train_test() (90% Train : 10% Test)"]
    C --> D["app/Services/ML/XGBoostProcess.py\n_build_model() → train() → evaluate()"]
    D --> E["Artefak Output\nstorage/checkpoints/xgboost_alzheimers.json\nstorage/reports/alzheimers_xgboost_metrics.json"]
    E --> F["XGBoostProcess.predict()\nAlzheimersPredictor.predict_patient()"]
    F --> G1["Web API Output\napp/Http/Controllers/User/user_predict.py\nPOST /api/predict"]
    F --> G2["CLI SDK Output\nneura_cli/sdk.py\nNeuraSDK.predict()"]
    D --> G3["Training CLI\nnterli.py\npython nterli.py train:xgboost"]
```

---

## 2. Daftar File Inti Pipeline ML

| Tahap | File | Lokasi Lengkap | Peran |
| :--- | :--- | :--- | :--- |
| **Konfigurasi** | `ml.py` | `config/ml.py` | Menyimpan path dataset, checkpoint model, laporan metrik, daftar 32 fitur (`FEATURE_NAMES`), dan label kelas |
| **Connection** | `connectionDataset.py` | `app/Services/ML/connectionDataset.py` | Membaca CSV dataset, membuang kolom non-fitur, dan memisahkan `X` (fitur) serta `y` (target) |
| **Splitter** | `splitter.py` | `app/Services/ML/splitter.py` | Membagi dataset secara *stratified* **90% Training / 10% Testing** dan menyiapkan **10-Fold Stratified CV** |
| **Proses** | `XGBoostProcess.py` | `app/Services/ML/XGBoostProcess.py` | Membangun model, grid search 10-Fold CV, training final, evaluasi metrik, prediksi, dan adapter `AlzheimersPredictor` |
| **Ekspor Modul** | `__init__.py` | `app/Services/ML/__init__.py` | Mengekspor `ConnectionDataset`, `DatasetSplitter`, dan `XGBoostProcess` |
| **Output Web API** | `user_predict.py` | `app/Http/Controllers/User/user_predict.py` | Memetakan input profil pasien → memanggil prediksi → mengirim JSON bersih tanpa field probabilitas |
| **Output Training CLI** | `nterli.py` | `nterli.py` | Menjalankan perintah `python nterli.py train:xgboost` |
| **Output CLI SDK** | `sdk.py` | `neura_cli/sdk.py` | Menghubungkan terminal interaktif `.\neura` ke `ConnectionDataset` & `XGBoostProcess.predict()` |
| **Dataset Asli** | `alzheimers_disease_data.csv` | `database/datasets/alzheimer/alzheimers_disease_data.csv` | 2.149 baris × 35 kolom (32 fitur + `Diagnosis` + 2 kolom dikecualikan) |

---

## 3. Tahap 0 — Konfigurasi (`config/ml.py`)

**Lokasi:** `config/ml.py` (35 baris)

| Baris | Kode / Isi | Penjelasan |
| :--- | :--- | :--- |
| `1–5` | Docstring | Judul dan deskripsi modul konfigurasi ML. |
| `7` | `from pathlib import Path` | Mengimpor `Path` untuk manajemen jalur direktori lintas OS. |
| `9` | `PROJECT_ROOT = Path(__file__).resolve().parent.parent` | Menentukan root proyek `D:\JupyterHanzz\Neura` secara dinamis. |
| `11–15` | `STORAGE_DIR`, `CHECKPOINTS_DIR`, `REPORTS_DIR`, `MODELS_LLM_DIR`, `DATASETS_DIR` | Menentukan direktori utama penyimpanan model, laporan metrik, LLM GGUF, dan dataset (`database/datasets`). |
| `17` | `XGBOOST_MODEL_FILE = CHECKPOINTS_DIR / "xgboost_alzheimers.json"` | Menetapkan path file model XGBoost aktif yang dimuat saat inferensi. |
| `18` | `XGBOOST_METRICS_FILE = REPORTS_DIR / "alzheimers_xgboost_metrics.json"` | Menetapkan path file JSON tempat menyimpan hasil evaluasi model. |
| `19` | `ALZHEIMER_DATASET_CSV = DATASETS_DIR / "alzheimer" / "alzheimers_disease_data.csv"` | Path dataset utama yang digunakan oleh `ConnectionDataset`. |
| `20` | `MODELML_RMP_FILE = STORAGE_DIR / "modelML" / "alzheimer_prediction_model.rmp"` | Referensi file proses RapidMiner (`.rmp`). |
| `23–33` | `FEATURE_NAMES = [...]` | Daftar resmi **32 fitur biomarker klinis** (usia, gender, etnisitas, pendidikan, BMI, gaya hidup, riwayat medis, tanda vital, kolesterol, MMSE, Functional Assessment, ADL, serta 7 gejala kognitif). |
| `35` | `LABEL_MAPPING = {0: "No Alzheimer's", 1: "Alzheimer's Disease"}` | Pemetaan label biner target `Diagnosis`. |

---

## 4. Tahap 1 — Connection & Pembersihan Dataset (`app/Services/ML/connectionDataset.py`)

**Lokasi:** `app/Services/ML/connectionDataset.py` (40 baris)

| Baris | Kode / Isi | Penjelasan |
| :--- | :--- | :--- |
| `1–5` | Docstring | Deskripsi fungsi file sebagai lapisan koneksi dataset Alzheimer. |
| `7–9` | `from pathlib import Path`, `from typing import List, Tuple`, `import pandas as pd` | Dependensi manipulasi path, type hint, dan pembacaan CSV dengan Pandas. |
| `11` | `from config.ml import ALZHEIMER_DATASET_CSV` | Mengambil lokasi dataset default dari `config/ml.py`. |
| `13` | `DROP_COLUMNS = ["PatientID", "DoctorInCharge"]` | Kolom non-fitur (ID & metadata dokter) yang harus dibuang agar tidak menyebabkan *data leakage* atau noise. |
| `14` | `TARGET_COLUMN = "Diagnosis"` | Menetapkan kolom label target (`0` = Negatif, `1` = Positif). |
| `17` | `class ConnectionDataset:` | Kelas utama pengelola koneksi dan pembersihan dataset. |
| `20–25` | `load_raw(data_path)` | Mengonversi `data_path` ke `Path`, memvalidasi keberadaan file (melempar `FileNotFoundError` jika hilang), lalu membaca file CSV dengan `pd.read_csv(csv_file)`. |
| `27–30` | `load_features_and_target(cls, data_path)` | Method untuk menghasilkan pasangan `(X, y, feature_names)`. |
| `31` | `df = cls.load_raw(data_path)` | Memanggil `load_raw()` untuk memperoleh DataFrame mentah (2.149 baris × 35 kolom). |
| `32–33` | `existing_drop = ...` & `df_clean = df.drop(columns=existing_drop)` | Menghapus `PatientID` dan `DoctorInCharge` secara aman jika kolom tersebut ada. |
| `35–36` | `if TARGET_COLUMN not in df_clean.columns:` | Validasi skema agar kolom target `Diagnosis` dipastikan tersedia. |
| `38–40` | `X = ...`, `y = ...`, `return X, y, list(X.columns)` | Memisahkan matriks fitur `X` (32 kolom), seri label `y` (`Diagnosis`), dan daftar nama fitur. |

---

## 5. Tahap 2 — Splitter (`app/Services/ML/splitter.py`)

**Lokasi:** `app/Services/ML/splitter.py` (28 baris)

| Baris | Kode / Isi | Penjelasan |
| :--- | :--- | :--- |
| `1–5` | Docstring | Deskripsi strategi pembagian *stratified* **90% Training / 10% Testing** dan **10-Fold CV**. |
| `7–9` | `import pandas as pd`, `StratifiedKFold`, `train_test_split` | Mengimpor utilitas split *stratified* dari `scikit-learn`. |
| `12` | `class DatasetSplitter:` | Kelas tunggal pengatur pembagian data. |
| `15–21` | `split_train_test(X, y, test_size=0.10, random_state=2001)` | Signature pembagian holdout: default `test_size=0.10` (**90% train / 10% test**) dan `random_state=2001` agar hasil dapat direproduksi. |
| `22–24` | `return train_test_split(X, y, test_size=test_size, stratify=y, random_state=random_state)` | Parameter `stratify=y` menjaga rasio kelas `Diagnosis` (`64,63%` negatif : `35,37%` positif) tetap identik di subset training (1.934 baris) dan testing (215 baris). |
| `26–28` | `get_kfold(n_splits=10, random_state=2001)` | Mengembalikan `StratifiedKFold` dengan 10 lipatan teracak (`shuffle=True`) untuk pencarian hyperparameter di tahap training. |

---

## 6. Tahap 3 — Proses Machine Learning (`app/Services/ML/XGBoostProcess.py`)

**Lokasi:** `app/Services/ML/XGBoostProcess.py` (182 baris)

### 6.1 Import & Inisialisasi Kelas (Baris `1–29`)
- **Baris `7–21`:** Mengimpor `json`, `os`, `Path`, `numpy`, `pandas`, `xgboost`, serta metrik dari `sklearn.metrics` (`accuracy_score`, `confusion_matrix`, `f1_score`, `precision_score`, `recall_score`, `roc_auc_score`).
- **Baris `23–25`:** Mengimpor konstanta dari `config/ml.py`, `ConnectionDataset`, dan `DatasetSplitter`.
- **Baris `28–29`:** Mendefinisikan kelas `XGBoostProcess`.

### 6.2 Pembangun Model — `_build_model()` (Baris `31–49`)
| Baris | Kode / Isi | Penjelasan |
| :--- | :--- | :--- |
| `31–32` | `def _build_model(learning_rate, max_depth, random_state=2001)` | Factory pembuatan instance `xgb.XGBClassifier`. |
| `34–40` | `n_estimators=25`, `max_depth`, `learning_rate`, `booster="gbtree"`, `min_child_weight=1.0`, `gamma=0.0`, `subsample=1.0` | Konfigurasi arsitektur pohon keputusan (*gradient boosted trees*). |
| `41–48` | `colsample_bytree=1.0`, `reg_lambda=1.0`, `reg_alpha=0.0`, `scale_pos_weight=1.0`, `eval_metric="logloss"`, `random_state`, `tree_method="hist"`, `device="cpu"` | Parameter regularisasi, fungsi loss logaritmik, dan akselerasi histogram pada CPU. |

### 6.3 Pelatihan & Grid Search 10-Fold CV — `train()` (Baris `51–95`)
| Baris | Kode / Isi | Penjelasan |
| :--- | :--- | :--- |
| `51–58` | `def train(cls, data_path, output_dir, reports_dir, random_state=2001)` | Entry point pelatihan penuh model XGBoost. |
| `59–60` | `os.makedirs(output_dir, exist_ok=True)` & `os.makedirs(reports_dir, exist_ok=True)` | Memastikan folder `storage/checkpoints/` dan `storage/reports/` tersedia. |
| `62` | `X, y, feature_names = ConnectionDataset.load_features_and_target(data_path)` | Menghubungkan dan membersihkan dataset (Tahap 1). |
| `63` | `skf = DatasetSplitter.get_kfold(n_splits=10, random_state=random_state)` | Menyiapkan validator 10-Fold Stratified CV (Tahap 2). |
| `65–66` | `lr_values = [round(0.1 + 0.01 * i, 2) for i in range(11)]` & `param_grid = ...` | Membentuk grid pencarian **22 kombinasi**: `learning_rate` (`0.10` s.d. `0.20`) × `max_depth` (`4`, `5`). |
| `68–81` | Loop `param_grid` & `skf.split(X, y)` | Melatih setiap kombinasi pada 10 fold, menghitung rata-rata **Accuracy** dan **ROC-AUC** validasi, lalu memilih `best_params` terbaik (tie-breaker: `mean_auc`). |
| `83` | `X_train, X_test, y_train, y_test = DatasetSplitter.split_train_test(X, y, 0.10, random_state)` | Membagi data holdout **90% Training (1.934 baris)** dan **10% Testing (215 baris)**. |
| `84–85` | `final_model = cls._build_model(...)` & `final_model.fit(X_train, y_train)` | Melatih model final dengan hyperparameter terbaik pada seluruh data training 90%. |
| `87` | `metrics = cls.evaluate(...)` | Mengevaluasi model final pada data uji 10% (`X_test`, `y_test`). |
| `89–91` | `model_out = Path(output_dir) / "xgboost_alzheimers.json"` & `final_model.save_model(...)` | Menyimpan model terlatih ke `storage/checkpoints/xgboost_alzheimers.json` dan mencatat path-nya di dictionary `metrics`. |
| `93–95` | `metrics_out = Path(reports_dir) / "alzheimers_xgboost_metrics.json"` & `write_text(...)` | Menyimpan laporan metrik evaluasi ke format JSON dan mengembalikannya. |

### 6.4 Evaluasi Metrik — `evaluate()` (Baris `97–123`)
| Baris | Kode / Isi | Penjelasan |
| :--- | :--- | :--- |
| `107–108` | `y_pred = model.predict(X_test)` & `y_prob = model.predict_proba(X_test)[:, 1]` | Menghasilkan prediksi kelas biner dan probabilitas kelas positif untuk evaluasi internal. |
| `109–123` | `return { ... }` | Menyusun dictionary metrik: `algorithm`, `n_estimators`, `max_depth`, `learning_rate`, `ten_fold_cv_accuracy`, `ten_fold_cv_auc`, `test_accuracy`, `test_precision`, `test_recall`, `test_f1`, `test_roc_auc`, `confusion_matrix`, dan `feature_names`. |

### 6.5 Inferensi Prediksi — `predict()` (Baris `125–152`)
| Baris | Kode / Isi | Penjelasan |
| :--- | :--- | :--- |
| `127–129` | `ckpt = Path(model_path) if model_path else Path(XGBOOST_MODEL_FILE)` | Menentukan file model aktif dan melempar `FileNotFoundError` jika file tidak ada. |
| `130–142` | Branch `.joblib` (dengan fallback ke `xgboost_alzheimers.json`) vs `.json` | Memuat model ke memori menggunakan `joblib.load()` (dengan pengaman fallback ke JSON jika versi library tidak cocok) atau `xgb.XGBClassifier().load_model()`. |
| `143` | `df = pd.DataFrame([features])` | Mengubah dictionary 32 biomarker pasien menjadi DataFrame 1 baris. |
| `144–145` | `prob = float(model.predict_proba(df)[0][1])` & `label = int(prob >= 0.5)` | Menghitung skor internal dan menentukan label keputusan `0` (Negatif) atau `1` (Positif) dengan ambang `0.5`. |
| `146–151` | `return { "diagnosis", "is_positive", ... }` | Mengembalikan hasil inferensi mentah ke caller internal. |

### 6.6 Adapter Bahasa Awam — `AlzheimersPredictor` & `predict_rapidminer_tree` (Baris `154–182`)
| Baris | Kode / Isi | Penjelasan |
| :--- | :--- | :--- |
| `154–158` | `class AlzheimersPredictor:` & `predict_patient()` | Adapter kompatibel untuk controller web (`user_predict.py` & `user_consultation.py`). |
| `160–177` | `predict(self, features)` | Memanggil `XGBoostProcess.predict(features)` lalu menerjemahkan label biner ke teks yang ramah pasien (**"Terindikasi Risiko Alzheimer (Positif)"** / **"Tidak Terindikasi Alzheimer (Negatif)"**) dan tingkat risiko (**"Risiko Tinggi (Positif)"** / **"Risiko Rendah (Negatif)"**) tanpa mengekspos field probabilitas. |
| `180–181` | `def predict_rapidminer_tree(features)` | Alias kompatibilitas yang meneruskan panggilan ke `AlzheimersPredictor().predict(features)`. |

---

## 7. Tahap 4 — Ekspor Modul (`app/Services/ML/__init__.py`)

**Lokasi:** `app/Services/ML/__init__.py` (7 baris)

| Baris | Kode / Isi | Penjelasan |
| :--- | :--- | :--- |
| `3–5` | Import `ConnectionDataset`, `DatasetSplitter`, `XGBoostProcess` | Mengekspos 3 kelas inti dari paket `app.Services.ML`. |
| `7` | `__all__ = [...]` | Mendefinisikan API publik modul ML secara eksplisit. |

---

## 8. Tahap 5 — Output ke Web API (`app/Http/Controllers/User/user_predict.py`)

**Lokasi:** `app/Http/Controllers/User/user_predict.py` (185 baris)

| Baris | Kode / Isi | Penjelasan |
| :--- | :--- | :--- |
| `18–19` | Import `AlzheimersPredictor`, `predict_rapidminer_tree`, `ALZHEIMER_DATASET_CSV` | Menghubungkan controller API ke pipeline ML dan path dataset. |
| `23` | `user_predict_bp = Blueprint("user_predict", __name__)` | Mendefinisikan Flask Blueprint yang didaftarkan di `routes/api.py` dengan prefix `/api`. |
| `26–94` | `map_user_profile_to_features(p)` | Mengonversi payload profil pasien dari frontend (termasuk perhitungan otomatis `BMI` dari tinggi & berat badan) ke 32 kolom biomarker dataset. |
| `97–104` | `@user_predict_bp.route("/predict", methods=["GET", "POST"])` | Endpoint utama `/api/predict`; mengambil payload JSON dan membaca CSV dataset. |
| `108–124` | Cabang `user_profile` vs `dataset_sample` | Jika ada input profil pasien, menjalankan `map_user_profile_to_features()` lalu `predictor.predict_patient()`. Jika mode sampel dataset, mengambil 1 baris acak dari CSV. |
| `126–172` | Penyusunan `all_32_biomarkers` & `key_markers` | Memformat ringkasan biomarker utama (`Age`, `Gender`, `MMSE`, `ADL`, `FunctionalAssessment`, `MemoryComplaints`, `BehavioralProblems`, `BMI`, `SystolicBP`, `DiastolicBP`). |
| `174–182` | `return jsonify({ ... })` | Mengembalikan JSON output bersih ke frontend (`ml_label`, `is_positive`, `predicted_class`, `risk_level`, `key_markers`, `source`, `patient_name`) **tanpa nilai probabilitas**. |
| `183–185` | `except Exception as e:` | Mencatat traceback error ke log dan mengembalikan HTTP `500`. |

---

## 9. Tahap 6 — Output ke CLI (`nterli.py` & `neura_cli/sdk.py`)

### 9.1 Perintah Training CLI (`nterli.py`)
- **Baris `140–156` (`cmd_train_xgboost`):** Mengimpor `XGBoostProcess`, menjalankan `XGBoostProcess.train()` dengan indikator status terminal (`rich`), lalu menampilkan ringkasan **Test Accuracy** dan **10-Fold CV AUC**.
- **Cara menjalankan:**
  ```powershell
  python nterli.py train:xgboost
  # atau alias:
  python nterli.py train
  ```

### 9.2 Neura CLI SDK (`neura_cli/sdk.py`)
- **Baris `72–82` (`status`):** Memeriksa ketersediaan checkpoint model (`model_alzheimers_xgb.joblib` atau fallback `xgboost_alzheimers.json`) dan file metrik laporan.
- **Baris `84–90` (`evaluate`):** Membaca dan mengembalikan isi `storage/reports/alzheimers_xgboost_metrics.json`.
- **Baris `92–104` (`data_summary`):** Memanggil `ConnectionDataset.load_raw()` dan melaporkan jumlah baris dataset beserta split **90% Train / 10% Test**.
- **Baris `106–115` (`predict`):** Memanggil `XGBoostProcess.predict(features)` secara langsung dari terminal interaktif (`.\neura`).

---

## 10. Artefak Output & Ringkasan Metrik

### 10.1 Pembagian Dataset & Keseimbangan Kelas
Sumber: `database/datasets/alzheimer/alzheimers_disease_data.csv` (**2.149 baris**, **35 kolom**, rasio Negatif : Positif ≈ **1,83 : 1**).

| Subset | Jumlah Baris | `Diagnosis = 0` (Negatif) | `Diagnosis = 1` (Positif) | Keterangan |
| :--- | ---: | ---: | ---: | :--- |
| **Dataset Asli (100%)** | **2.149** | 1.389 (64,63%) | 760 (35,37%) | Data CSV utuh |
| **Training (90%)** | **1.934** | 1.250 (64,63%) | 684 (35,37%) | Split aktif (`splitter.py` baris `19`) |
| **Testing (10%)** | **215** | 139 (64,65%) | 76 (35,35%) | Holdout aktif (`splitter.py` baris `19`) |
| **Training (80%)** | 1.719 | 1.111 (64,63%) | 608 (35,37%) | Acuan laporan tersimpan saat ini |
| **Testing (20%)** | 430 | 278 (64,65%) | 152 (35,35%) | Holdout laporan tersimpan saat ini |

### 10.2 Metrik Tersimpan (`storage/reports/alzheimers_xgboost_metrics.json`)
| Field JSON | Baris | Nilai |
| :--- | :---: | :--- |
| `algorithm` | `2` | `XGBoost Classifier (model.rmp Aligned)` |
| `n_estimators` | `3` | `25` |
| `max_depth` | `4` | `4` |
| `learning_rate` | `5` | `0.16` |
| `scale_pos_weight` | `6` | `1.8276` |
| `ten_fold_cv_accuracy` | `7` | `0.9525` (**95,25%**) |
| `ten_fold_cv_auc` | `8` | `0.9498` (**94,98%**) |
| `test_accuracy` | `9` | `0.9442` (**94,42%**) |
| `test_precision` | `10` | `0.9444` (**94,44%**) |
| `test_recall` | `11` | `0.8947` (**89,47%**) |
| `test_f1` | `12` | `0.9189` (**91,89%**) |
| `test_roc_auc` | `13` | `0.9283` (**92,83%**) |
| `confusion_matrix` | `14–23` | `[[270, 8], [16, 136]]` |
| `feature_names` | `24–57` | 32 fitur biomarker klinis |
| `excluded_columns` | `58–61` | `["PatientID", "DoctorInCharge"]` |
| `model_path` | `62` | `D:\JupyterHanzz\Neura\storage\checkpoints\xgboost_alzheimers.json` |
