"""
app/Services/ML/connectionDataset.py
====================================
Koneksi dan pembersihan dataset Alzheimer (alzheimers_disease_data.csv).
"""

from pathlib import Path
from typing import List, Tuple
import pandas as pd

from config.ml import ALZHEIMER_DATASET_CSV

DROP_COLUMNS = ["PatientID", "DoctorInCharge"]
TARGET_COLUMN = "Diagnosis"


class ConnectionDataset:
    """Mengelola koneksi ke file CSV dataset dan memisahkan fitur (X) serta target (y)."""

    @staticmethod
    def load_raw(data_path: str | Path = ALZHEIMER_DATASET_CSV) -> pd.DataFrame:
        csv_file = Path(data_path)
        if not csv_file.exists():
            raise FileNotFoundError(f"Dataset tidak ditemukan di: {csv_file}")
        return pd.read_csv(csv_file)

    @classmethod
    def load_features_and_target(
        cls, data_path: str | Path = ALZHEIMER_DATASET_CSV
    ) -> Tuple[pd.DataFrame, pd.Series, List[str]]:
        df = cls.load_raw(data_path)
        existing_drop = [c for c in DROP_COLUMNS if c in df.columns]
        df_clean = df.drop(columns=existing_drop)

        if TARGET_COLUMN not in df_clean.columns:
            raise ValueError(f"Kolom target '{TARGET_COLUMN}' tidak ditemukan.")

        X = df_clean.drop(columns=[TARGET_COLUMN])
        y = df_clean[TARGET_COLUMN]
        return X, y, list(X.columns)
