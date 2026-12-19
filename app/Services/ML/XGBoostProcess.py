"""
app/Services/ML/XGBoostProcess.py
=================================
Proses utama XGBoost Classifier: Training (10-Fold CV + Grid Search), Evaluasi, dan Prediksi.
"""

import json
import os
from pathlib import Path
from typing import Any, Dict
import numpy as np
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

from config.ml import ALZHEIMER_DATASET_CSV, CHECKPOINTS_DIR, REPORTS_DIR, XGBOOST_MODEL_FILE
from app.Services.ML.connectionDataset import ConnectionDataset
from app.Services.ML.splitter import DatasetSplitter


class XGBoostProcess:
    """Pipeline terstruktur untuk melatih, mengevaluasi, dan menjalankan prediksi XGBoost."""

    @staticmethod
    def _build_model(learning_rate: float, max_depth: int, random_state: int = 2001) -> xgb.XGBClassifier:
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
            scale_pos_weight=1.0,
            eval_metric="logloss",
            random_state=random_state,
            tree_method="hist",
            device="cpu",
        )

    @classmethod
    def train(
        cls,
        data_path: str | Path = ALZHEIMER_DATASET_CSV,
        output_dir: str | Path = CHECKPOINTS_DIR,
        reports_dir: str | Path = REPORTS_DIR,
        random_state: int = 2001,
    ) -> Dict[str, Any]:
        os.makedirs(output_dir, exist_ok=True)
        os.makedirs(reports_dir, exist_ok=True)

        X, y, feature_names = ConnectionDataset.load_features_and_target(data_path)
        skf = DatasetSplitter.get_kfold(n_splits=10, random_state=random_state)

        lr_values = [round(0.1 + 0.01 * i, 2) for i in range(11)]
        param_grid = [{"learning_rate": lr, "max_depth": md} for md in (4, 5) for lr in lr_values]

        best_acc, best_auc, best_params = -1.0, -1.0, param_grid[0]
        for p in param_grid:
            fold_accs, fold_aucs = [], []
            for train_idx, val_idx in skf.split(X, y):
                clf = cls._build_model(p["learning_rate"], p["max_depth"], random_state)
                clf.fit(X.iloc[train_idx], y.iloc[train_idx])
                preds = clf.predict(X.iloc[val_idx])
                probs = clf.predict_proba(X.iloc[val_idx])[:, 1]
                fold_accs.append(accuracy_score(y.iloc[val_idx], preds))
                fold_aucs.append(roc_auc_score(y.iloc[val_idx], probs))

            mean_acc, mean_auc = float(np.mean(fold_accs)), float(np.mean(fold_aucs))
            if (mean_acc > best_acc) or (mean_acc == best_acc and mean_auc > best_auc):
                best_acc, best_auc, best_params = mean_acc, mean_auc, p

        X_train, X_test, y_train, y_test = DatasetSplitter.split_train_test(X, y, 0.10, random_state)
        final_model = cls._build_model(best_params["learning_rate"], best_params["max_depth"], random_state)
        final_model.fit(X_train, y_train)

        metrics = cls.evaluate(final_model, X_test, y_test, feature_names, best_acc, best_auc, best_params)

        model_out = Path(output_dir) / "xgboost_alzheimers.json"
        final_model.save_model(str(model_out))
        metrics["model_path"] = str(model_out)

        metrics_out = Path(reports_dir) / "alzheimers_xgboost_metrics.json"
        metrics_out.write_text(json.dumps(metrics, indent=2), encoding="utf-8")
        return metrics

    @staticmethod
    def evaluate(
        model: xgb.XGBClassifier,
        X_test: pd.DataFrame,
        y_test: pd.Series,
        feature_names: list[str],
        cv_acc: float,
        cv_auc: float,
        best_params: Dict[str, Any],
    ) -> Dict[str, Any]:
        y_pred = model.predict(X_test)
        y_prob = model.predict_proba(X_test)[:, 1]
        return {
            "algorithm": "XGBoost Classifier",
            "n_estimators": 25,
            "max_depth": best_params["max_depth"],
            "learning_rate": best_params["learning_rate"],
            "ten_fold_cv_accuracy": round(cv_acc, 4),
            "ten_fold_cv_auc": round(cv_auc, 4),
            "test_accuracy": round(float(accuracy_score(y_test, y_pred)), 4),
            "test_precision": round(float(precision_score(y_test, y_pred, zero_division=0)), 4),
            "test_recall": round(float(recall_score(y_test, y_pred, zero_division=0)), 4),
            "test_f1": round(float(f1_score(y_test, y_pred, zero_division=0)), 4),
            "test_roc_auc": round(float(roc_auc_score(y_test, y_prob)), 4),
            "confusion_matrix": confusion_matrix(y_test, y_pred).tolist(),
            "feature_names": feature_names,
        }

    @staticmethod
    def predict(features: Dict[str, Any], model_path: str | Path | None = None) -> Dict[str, Any]:
        ckpt = Path(model_path) if model_path else Path(XGBOOST_MODEL_FILE)
        if not ckpt.exists():
            raise FileNotFoundError(f"Checkpoint model tidak ditemukan di: {ckpt}")
        if ckpt.suffix.lower() == ".joblib":
            try:
                import joblib
                model = joblib.load(str(ckpt))
            except Exception:
                fallback = Path(CHECKPOINTS_DIR) / "xgboost_alzheimers.json"
                if not fallback.exists():
                    raise
                model = xgb.XGBClassifier()
                model.load_model(str(fallback))
        else:
            model = xgb.XGBClassifier()
            model.load_model(str(ckpt))
        df = pd.DataFrame([features])
        prob = float(model.predict_proba(df)[0][1])
        label = int(prob >= 0.5)
        return {
            "diagnosis": label,
            "is_positive": label == 1,
            "probability_positive": round(prob * 100, 2),
            "probability_negative": round((1.0 - prob) * 100, 2),
        }


class AlzheimersPredictor:
    """Adapter kompatibel untuk controller yang memanggil AlzheimersPredictor.predict()."""

    def predict_patient(self, features: Dict[str, Any]) -> Dict[str, Any]:
        return self.predict(features)

    def predict(self, features: Dict[str, Any]) -> Dict[str, Any]:
        res = XGBoostProcess.predict(features)
        is_pos = res["is_positive"]
        label_text = "Terindikasi Risiko Alzheimer (Positif)" if is_pos else "Tidak Terindikasi Alzheimer (Negatif)"
        risk_text = "Risiko Tinggi (Positif)" if is_pos else "Risiko Rendah (Negatif)"
        return {
            "prediction": res["diagnosis"],
            "ml_label": res["diagnosis"],
<<<<<<< HEAD
            "ml_label_name": label_text,
            "ml_label_badge": "Terindikasi Risiko Alzheimer" if is_pos else "Tidak Terindikasi Alzheimer",
            "diagnosis_label": label_text,
            "is_positive": is_pos,
            "risk_level": risk_text,
            "risk_level_id": "Tinggi" if is_pos else "Rendah",
            "confidence": "Tinggi",
            "calculation_details": {"num_trees": 25},
            "symptom_summary": {"active_count": 0, "total_count": 7, "items": {}},
=======
            "is_positive": res["is_positive"],
            "predicted_class": "Terindikasi Risiko Alzheimer" if res["is_positive"] else "Tidak Terindikasi Alzheimer",
            "risk_level": "Risiko Tinggi (Positif)" if res["is_positive"] else "Risiko Rendah (Negatif)",
>>>>>>> b5f5a5b464826d5aa70cd5a87b12bfe4cb4a08c8
        }


def predict_rapidminer_tree(features: Dict[str, Any]) -> Dict[str, Any]:
    return AlzheimersPredictor().predict(features)
