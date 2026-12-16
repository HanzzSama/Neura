# Template Data Diri & 32 Biomarker Pasien (Testing Skrining)

> **Catatan:** Data di bawah ini diambil dari sampel dataset pengujian (`database/datasets/alzheimers_testing.csv`) untuk keperluan simulasi dan pengujian formulir **Data Diri & Klinis Pasien** di Neura AI.

---

## 1. Template Risiko Tinggi / Terindikasi (`Diagnosis = 1`)

### A. Data Dasar & Demografi
- **Nama / Panggilan:** Budi Santoso *(Contoh)*
- **Usia:** `69` tahun
- **Jenis Kelamin:** `Laki-laki` (`0`)
- **Pendidikan:** `Menengah / SMA` (`1`)
- **BMI:** `27.4` kg/m²

### B. Gaya Hidup
- **Merokok:** `Ya` (`1`)
- **Konsumsi Alkohol:** `2.5` unit/minggu
- **Aktivitas Fisik:** `2.1` jam/minggu
- **Kualitas Diet (0–10):** `4.2`
- **Kualitas Tidur (4–10):** `5.1`

### C. Riwayat Medis
- **Riwayat Keluarga Alzheimer:** `Ya` (`1`)
- **Penyakit Kardiovaskular:** `Tidak` (`0`)
- **Diabetes:** `Ya` (`1`)
- **Depresi:** `Ya` (`1`)
- **Cedera Kepala:** `Tidak` (`0`)
- **Hipertensi:** `Ya` (`1`)

### D. Pemeriksaan Klinis
- **Tekanan Darah Sistolik:** `148` mmHg
- **Tekanan Darah Diastolik:** `92` mmHg
- **Kolesterol Total:** `242` mg/dL
- **Kolesterol LDL:** `158` mg/dL
- **Kolesterol HDL:** `38` mg/dL
- **Trigliserida:** `215` mg/dL

### E. Kognitif & Gejala
- **Skor MMSE (0–30):** `22.2` *(atau `< 20` untuk risiko sangat tinggi)*
- **Skor Fungsional (0–10):** `3.4`
- **Skor ADL (0–10):** `3.1`
- **Keluhan Memori:** `Ya` (`1`)
- **Masalah Perilaku:** `Ya` (`1`)
- **Kebingungan (Confusion):** `Ya` (`1`)
- **Disorientasi:** `Tidak` (`0`)
- **Perubahan Kepribadian:** `Ya` (`1`)
- **Kesulitan Menyelesaikan Tugas:** `Ya` (`1`)
- **Pelupa (Forgetfulness):** `Ya` (`1`)

---

## 2. Template Risiko Rendah / Tidak Terindikasi (`Diagnosis = 0`)

### A. Data Dasar & Demografi
- **Nama / Panggilan:** Sari Wijaya *(Contoh)*
- **Usia:** `64` tahun
- **Jenis Kelamin:** `Perempuan` (`1`)
- **Pendidikan:** `Sarjana / Tinggi` (`2`)
- **BMI:** `22.8` kg/m²

### B. Gaya Hidup
- **Merokok:** `Tidak` (`0`)
- **Konsumsi Alkohol:** `0` unit/minggu
- **Aktivitas Fisik:** `7.5` jam/minggu
- **Kualitas Diet (0–10):** `8.4`
- **Kualitas Tidur (4–10):** `8.2`

### C. Riwayat Medis
- **Riwayat Keluarga Alzheimer:** `Tidak` (`0`)
- **Penyakit Kardiovaskular:** `Tidak` (`0`)
- **Diabetes:** `Tidak` (`0`)
- **Depresi:** `Tidak` (`0`)
- **Cedera Kepala:** `Tidak` (`0`)
- **Hipertensi:** `Tidak` (`0`)

### D. Pemeriksaan Klinis
- **Tekanan Darah Sistolik:** `118` mmHg
- **Tekanan Darah Diastolik:** `76` mmHg
- **Kolesterol Total:** `178` mg/dL
- **Kolesterol LDL:** `95` mg/dL
- **Kolesterol HDL:** `62` mg/dL
- **Trigliserida:** `110` mg/dL

### E. Kognitif & Gejala
- **Skor MMSE (0–30):** `28.5`
- **Skor Fungsional (0–10):** `8.8`
- **Skor ADL (0–10):** `9.0`
- **Keluhan Memori:** `Tidak` (`0`)
- **Masalah Perilaku:** `Tidak` (`0`)
- **Kebingungan (Confusion):** `Tidak` (`0`)
- **Disorientasi:** `Tidak` (`0`)
- **Perubahan Kepribadian:** `Tidak` (`0`)
- **Kesulitan Menyelesaikan Tugas:** `Tidak` (`0`)
- **Pelupa (Forgetfulness):** `Tidak` (`0`)
