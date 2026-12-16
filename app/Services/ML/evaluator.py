"""
app/Services/ML/evaluator.py
============================
Menghitung metrik evaluasi pada 20% data testing dan menyimpan laporan JSON.
"""

import json
from pathlib import Path
from typing import Dict, List
import pandas as pd
import xgboost as xgb
from sklearn.metrics import (
    accuracy_score,
    confusion_matrix,
    f1_score,
    precision_score,
    recall_score,
    roc_auc_score,
)


def evaluate_and_save(
    model: xgb.XGBClassifier,
    X_test: pd.DataFrame,
    y_test: pd.Series,
    best_params: Dict[str, float],
    cv_acc: float,
    cv_auc: float,
    feature_names: List[str],
    dropped_cols: List[str],
    scale_pos_weight: float,
    model_out: Path,
    metrics_out: Path,
) -> dict:
    """Evaluasi model pada 20% data uji, simpan checkpoint & metrik JSON."""
    y_pred = model.predict(X_test)
    y_prob = model.predict_proba(X_test)[:, 1]

    model_out.parent.mkdir(parents=True, exist_ok=True)
    metrics_out.parent.mkdir(parents=True, exist_ok=True)
    model.save_model(str(model_out))

    metrics = {
        "algorithm": "XGBoost Classifier (model.rmp Aligned)",
        "n_estimators": 25,
        "max_depth": int(best_params["max_depth"]),
        "learning_rate": float(best_params["learning_rate"]),
        "scale_pos_weight": scale_pos_weight,
        "ten_fold_cv_accuracy": round(cv_acc, 4),
        "ten_fold_cv_auc": round(cv_auc, 4),
        "test_accuracy": round(float(accuracy_score(y_test, y_pred)), 4),
        "test_precision": round(float(precision_score(y_test, y_pred, zero_division=0)), 4),
        "test_recall": round(float(recall_score(y_test, y_pred, zero_division=0)), 4),
        "test_f1": round(float(f1_score(y_test, y_pred, zero_division=0)), 4),
        "test_roc_auc": round(float(roc_auc_score(y_test, y_prob)), 4),
        "confusion_matrix": confusion_matrix(y_test, y_pred).tolist(),
        "feature_names": feature_names,
        "excluded_columns": dropped_cols,
        "model_path": str(model_out),
    }

    with open(metrics_out, "w", encoding="utf-8") as f:
        json.dump(metrics, f, indent=2)

    return metrics
