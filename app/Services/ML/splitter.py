"""
app/Services/ML/splitter.py
===========================
Pembagian dataset secara stratified (90% Training / 10% Testing) dan 10-Fold CV.
"""

from typing import Tuple
import pandas as pd
from sklearn.model_selection import StratifiedKFold, train_test_split


class DatasetSplitter:
    """Membagi dataset secara seimbang (stratified) untuk training, testing, dan cross-validation."""

    @staticmethod
    def split_train_test(
        X: pd.DataFrame,
        y: pd.Series,
        test_size: float = 0.10,
        random_state: int = 2001,
    ) -> Tuple[pd.DataFrame, pd.DataFrame, pd.Series, pd.Series]:
        return train_test_split(
            X, y, test_size=test_size, stratify=y, random_state=random_state
        )

    @staticmethod
    def get_kfold(n_splits: int = 10, random_state: int = 2001) -> StratifiedKFold:
        return StratifiedKFold(n_splits=n_splits, shuffle=True, random_state=random_state)
