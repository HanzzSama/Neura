"""
app/Services/ML/XGBoostTrainerService.py
========================================
Orkestrator utama pipeline Machine Learning Neura AI (selaras model.rmp):
1. Muat 1 file dataset CSV (`data_loader.py`)
2. Split dinamis 80:20 & hitung auto-balancing (`splitter.py`)
3. Grid search 10-Fold CV & latih XGBoost (`trainer.py`)
4. Evaluasi & simpan checkpoint/metrik JSON (`evaluator.py`)
"""

from pathlib import Path
from config.ml import ALZHEIMER_DATASET_CSV, CHECKPOINTS_DIR, REPORTS_DIR
from app.Services.Logger.LoggerService import get_logger
from app.Services.ML.data_loader import load_dataset
from app.Services.ML.splitter import compute_scale_pos_weight, split_train_test
from app.Services.ML.trainer import find_best_hyperparameters, train_final_model
from app.Services.ML.evaluator import evaluate_and_save

logger = get_logger(__name__)


class XGBoostTrainerService:
    @classmethod
    def train(
        cls,
        data_path: str = str(ALZHEIMER_DATASET_CSV),
        output_dir: str = str(CHECKPOINTS_DIR),
        reports_dir: str = str(REPORTS_DIR),
        random_state: int = 2001,
    ) -> dict:
        logger.info(f"[XGBoostTrainer] Memuat dataset tunggal: {data_path}")
        X, y, feature_names, dropped = load_dataset(Path(data_path))

        scale_pos_weight = compute_scale_pos_weight(y)
        X_train, X_test, y_train, y_test = split_train_test(X, y, test_size=0.20, random_state=random_state)

        best_params, cv_acc, cv_auc = find_best_hyperparameters(
            X, y, scale_pos_weight=scale_pos_weight, random_state=random_state
        )
        logger.info(f"[XGBoostTrainer] Best params: {best_params} | 10-Fold CV Acc: {cv_acc:.4f}, AUC: {cv_auc:.4f}")

        model = train_final_model(
            X_train, y_train, best_params, scale_pos_weight=scale_pos_weight, random_state=random_state
        )

        return evaluate_and_save(
            model=model,
            X_test=X_test,
            y_test=y_test,
            best_params=best_params,
            cv_acc=cv_acc,
            cv_auc=cv_auc,
            feature_names=feature_names,
            dropped_cols=dropped,
            scale_pos_weight=scale_pos_weight,
            model_out=Path(output_dir) / "xgboost_alzheimers.json",
            metrics_out=Path(reports_dir) / "alzheimers_xgboost_metrics.json",
        )
