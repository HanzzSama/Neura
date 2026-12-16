"""
app/Services/ML/trainer.py
==========================
Pelatihan XGBoost Classifier selaras spesifikasi model.rmp:
- 10-Fold Stratified Cross-Validation
- Grid search learning_rate [0.10..0.20] & max_depth [4, 5]
- Penyeimbangan kelas otomatis (scale_pos_weight)
"""

from typing import Dict, Tuple
import numpy as np
import pandas as pd
import xgboost as xgb
from sklearn.metrics import accuracy_score, roc_auc_score
from app.Services.ML.splitter import build_cv_splitter


def _build_classifier(
    max_depth: int,
    learning_rate: float,
    scale_pos_weight: float,
    random_state: int,
) -> xgb.XGBClassifier:
    return xgb.XGBClassifier(
        n_estimators=25,
        max_depth=max_depth,
        learning_rate=learning_rate,
        booster="gbtree",
        min_child_weight=1.0,
        gamma=0.0,
        subsample=1.0,
        colsample_bytree=1.0,
        reg_lambda=1.0,
        reg_alpha=0.0,
        scale_pos_weight=scale_pos_weight,
        eval_metric="logloss",
        random_state=random_state,
        tree_method="hist",
        device="cpu",
    )


def find_best_hyperparameters(
    X: pd.DataFrame,
    y: pd.Series,
    scale_pos_weight: float = 1.0,
    random_state: int = 2001,
) -> Tuple[Dict[str, float], float, float]:
    """Cari kombinasi learning_rate & max_depth terbaik menggunakan 10-Fold CV."""
    lr_values = [round(0.1 + 0.01 * i, 2) for i in range(11)]
    param_grid = [{"learning_rate": lr, "max_depth": md} for md in (4, 5) for lr in lr_values]
    skf = build_cv_splitter(n_splits=10, random_state=random_state)

    best_acc, best_auc, best_params = -1.0, -1.0, param_grid[0]
    for p in param_grid:
        accs, aucs = [], []
        for tr_idx, va_idx in skf.split(X, y):
            clf = _build_classifier(p["max_depth"], p["learning_rate"], scale_pos_weight, random_state)
            clf.fit(X.iloc[tr_idx], y.iloc[tr_idx])
            accs.append(accuracy_score(y.iloc[va_idx], clf.predict(X.iloc[va_idx])))
            aucs.append(roc_auc_score(y.iloc[va_idx], clf.predict_proba(X.iloc[va_idx])[:, 1]))
        mean_acc, mean_auc = float(np.mean(accs)), float(np.mean(aucs))
        if (mean_acc > best_acc) or (mean_acc == best_acc and mean_auc > best_auc):
            best_acc, best_auc, best_params = mean_acc, mean_auc, p

    return best_params, best_acc, best_auc


def train_final_model(
    X_train: pd.DataFrame,
    y_train: pd.Series,
    best_params: Dict[str, float],
    scale_pos_weight: float = 1.0,
    random_state: int = 2001,
) -> xgb.XGBClassifier:
    """Latih model akhir pada 80% data training dengan hyperparameter terbaik."""
    model = _build_classifier(
        max_depth=int(best_params["max_depth"]),
        learning_rate=float(best_params["learning_rate"]),
        scale_pos_weight=scale_pos_weight,
        random_state=random_state,
    )
    model.fit(X_train, y_train)
    return model
