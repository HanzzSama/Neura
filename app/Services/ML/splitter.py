"""
app/Services/ML/splitter.py
===========================
Pembagian dataset dinamis 80:20 (Training:Testing) secara stratified
serta perhitungan bobot penyeimbang kelas otomatis.
"""

from typing import Tuple
import pandas as pd
from sklearn.model_selection import StratifiedKFold, train_test_split


def split_train_test(
    X: pd.DataFrame,
    y: pd.Series,
    test_size: float = 0.20,
    random_state: int = 2001,
) -> Tuple[pd.DataFrame, pd.DataFrame, pd.Series, pd.Series]:
    """Bagi dataset menjadi 80% training dan 20% testing dengan menjaga rasio kelas."""
    return train_test_split(X, y, test_size=test_size, stratify=y, random_state=random_state)


def compute_scale_pos_weight(y: pd.Series) -> float:
    """Hitung rasio kelas negatif/positif agar model tetap seimbang saat data baru bertambah."""
    neg = int((y == 0).sum())
    pos = int((y == 1).sum())
    return round(neg / pos, 4) if pos > 0 else 1.0


def build_cv_splitter(n_splits: int = 10, random_state: int = 2001) -> StratifiedKFold:
    """Buat StratifiedKFold untuk validasi silang 10 lipatan."""
    return StratifiedKFold(n_splits=n_splits, shuffle=True, random_state=random_state)
