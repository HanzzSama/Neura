# Tahapan Machine Learning — Neura AI (XGBoost Classifier)

Dokumen ini menjelaskan alur lengkap _pipeline_ Machine Learning di proyek **Neura AI** mulai dari pemanggilan dataset, pembagian data (_split_), pemrosesan & pelatihan model, hingga _output_ model dan evaluasinya.

---

## Ringkasan Alur (`End-to-End Pipeline`)

```text
[1. Load Dataset] ──▶ [2. Feature Selection & Split] ──▶ [3. Grid Search & Training XGBoost] ──▶ [4. Output Model & Metrics]
```

---

## Tahap 1: Pemanggilan Dataset & Pembersihan Fitur

- **File Terkait:** `config/ml.py` (`ALZHEIMER_DATASET_CSV`) & `app/Services/ML/XGBoostTrainerService.py`
- **Sumber Data:** `database/datasets/alzheimers_disease_data.csv` (**2.149 baris**, **35 kolom**).
- **Proses:**
  1. Dataset dibaca menggunakan `pandas.read_csv(csv_file)`.
  2. Kolom administratif non-prediktif (`PatientID`, `DoctorInCharge`) dibuang (`df.drop(columns=...)`) untuk mencegah _data leakage_.
  3. Kolom target `Diagnosis` (`0` = Tidak, `1` = Iya) dipisahkan ke `y`, sedangkan **32 fitur biomarker** sisanya disimpan ke `X`.

---

## Tahap 2: Pembagian Dataset (_Split_ & _Cross-Validation_)

Pipeline di `XGBoostTrainerService.train()` menggunakan dua mekanisme pembagian data:

1. **10-Fold Stratified Cross-Validation (untuk Grid Search):**
   - `StratifiedKFold(n_splits=10, shuffle=True, random_state=2001)`
   - Dataset dibagi menjadi 10 lipatan (_fold_) secara acak namun tetap menjaga rasio kelas `0` vs `1` di setiap lipatan.
2. **80% Training / 20% Testing Holdout Split (untuk Evaluasi Akhir):**
   - `train_test_split(X, y, test_size=0.20, stratify=y, random_state=2001)`
   - **Distribusi Kelas (Mildly Imbalanced ~64.6% : 35.4%):**
     - **Original (100%):** `2.149` baris (`1.389` Tidak / `760` Iya)
     - **Training (80%):** `1.719` baris (`1.111` Tidak / `608` Iya)
     - **Testing (20%):** `430` baris (`278` Tidak / `152` Iya)

---

## Tahap 3: Pemrosesan & Pelatihan Model XGBoost

- **Grid Search Hyperparameter:**
  - `learning_rate`: `0.10` sampai `0.20` (11 langkah)
  - `max_depth`: `4` dan `5`
  - Parameter tetap: `n_estimators=25`, `booster="gbtree"`, `tree_method="hist"`, `eval_metric="logloss"`.
  - Setiap kombinasi diuji pada 10-Fold CV untuk memilih rata-rata akurasi dan ROC-AUC terbaik.
- **Pelatihan Model Akhir:**
  - `final_model` dilatih ulang pada `X_train, y_train` (80%) menggunakan kombinasi _hyperparameter_ terbaik.
- **Rumus Prediksi (Logit & Sigmoid):**
  $$\text{Logit } z = \sum_{t=1}^{25} \text{LeafScore}_t(x) - 0.05$$
  $$P(\text{Alzheimer}) = \frac{1}{1 + e^{-z}}$$
  _(Jika $P \ge 0.50$ maka klasifikasi `1` / Risiko Tinggi, jika $P < 0.50$ maka `0` / Risiko Rendah)._

---

## Tahap 4: Output Model & Evaluasi

Setelah `final_model.fit(X_train, y_train)` selesai, sistem menguji model pada `X_test, y_test` (430 baris) dan menyimpan hasilnya ke:

1. **Checkpoint Model:** `storage/checkpoints/xgboost_alzheimers.json`
   - Berisi struktur 25 pohon keputusan XGBoost dalam format JSON yang dibaca langsung oleh _Pure Python Tree Evaluator_ di aplikasi web.
2. **Laporan Metrik Evaluasi:** `storage/reports/alzheimers_xgboost_metrics.json`
   - **10-Fold CV Accuracy:** `95.21%` (`0.9521`)
   - **Test Accuracy:** `94.42%` (`0.9442`)
   - **Test ROC-AUC:** `0.9314`
   - **Test Precision / Recall / F1:** `95.71%` / `88.16%` / `91.78%`
   - **Confusion Matrix:** `[[272, 6], [18, 134]]`

---

## Cara Menjalankan Pipeline Training

```bash
python nterli.py train:xgboost
```

---

## Peta Lokasi File, Direktori & Baris Kode

| Tahapan                                    | Direktori & File                           | Baris Kode                                                                                |
| :----------------------------------------- | :----------------------------------------- | :---------------------------------------------------------------------------------------- |
| **1. Pemanggilan Dataset & Drop Kolom**    | `app/Services/ML/XGBoostTrainerService.py` | Baris `60–72` (`pd.read_csv`, drop `PatientID` & `DoctorInCharge`)                        |
| **2. 10-Fold Stratified CV (Grid Search)** | `app/Services/ML/XGBoostTrainerService.py` | Baris `82–123` (`StratifiedKFold`)                                                        |
| **3. Split Dataset 80% / 20%**             | `app/Services/ML/XGBoostTrainerService.py` | Baris `127–129` (`train_test_split`)                                                      |
| **4. Pelatihan Model Akhir XGBoost**       | `app/Services/ML/XGBoostTrainerService.py` | Baris `131–148` (`final_model.fit`)                                                       |
| **5. Output Checkpoint & Metrik**          | `app/Services/ML/XGBoostTrainerService.py` | Baris `161–186` (`save_model` → `storage/checkpoints/`, `json.dump` → `storage/reports/`) |
| **Konfigurasi Path & Fitur**               | `config/ml.py`                             | `ALZHEIMER_DATASET_CSV`, `CHECKPOINTS_DIR`, `REPORTS_DIR`                                 |
| **CLI Runner**                             | `nterli.py`                                | `cmd_train_xgboost` (`python nterli.py train:xgboost`)                                    |
