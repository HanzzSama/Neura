"""
app/Services/ML/data_loader.py
==============================
Memuat satu file dataset CSV utama dan memisahkan 32 fitur biomarker dari target.
"""

from pathlib import Path
from typing import Tuple, List
import pandas as pd

DROP_COLUMNS = ("PatientID", "DoctorInCharge")
TARGET_COLUMN = "Diagnosis"


def load_dataset(csv_path: Path) -> Tuple[pd.DataFrame, pd.Series, List[str], List[str]]:
    """Muat dataset CSV, buang kolom administratif, dan kembalikan (X, y, feature_names, dropped)."""
    path = Path(csv_path)
    if not path.is_file():
        raise FileNotFoundError(f"Dataset tidak ditemukan di: {path}")

    df = pd.read_csv(path)
    if TARGET_COLUMN not in df.columns:
        raise ValueError(f"Kolom target '{TARGET_COLUMN}' tidak ditemukan di {path.name}")

    dropped = [c for c in DROP_COLUMNS if c in df.columns]
    df_clean = df.drop(columns=dropped)

    X = df_clean.drop(columns=[TARGET_COLUMN])
    y = df_clean[TARGET_COLUMN].astype(int)
    return X, y, list(X.columns), dropped
