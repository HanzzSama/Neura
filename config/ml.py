"""
config/ml.py
============
Machine Learning & Model Storage Configurations.
"""

from pathlib import Path

PROJECT_ROOT = Path(__file__).resolve().parent.parent

STORAGE_DIR = PROJECT_ROOT / "storage"
CHECKPOINTS_DIR = STORAGE_DIR / "checkpoints"
REPORTS_DIR = STORAGE_DIR / "reports"
MODELS_LLM_DIR = STORAGE_DIR / "modelsLLM"
DATASETS_DIR = PROJECT_ROOT / "database" / "datasets"

XGBOOST_MODEL_FILE = STORAGE_DIR / "modelML" / "model_alzheimers_xgb.joblib"
XGBOOST_METRICS_FILE = REPORTS_DIR / "alzheimers_xgboost_metrics.json"
ALZHEIMER_DATASET_CSV = DATASETS_DIR / "alzheimer" / "alzheimers_disease_data.csv"
MODELML_RMP_FILE = STORAGE_DIR / "modelML" / "alzheimer_prediction_model.rmp"


FEATURE_NAMES = [
    "Age", "Gender", "Ethnicity", "EducationLevel", "BMI", "Smoking",
    "AlcoholConsumption", "PhysicalActivity", "DietQuality", "SleepQuality",
    "FamilyHistoryAlzheimers", "CardiovascularDisease", "Diabetes", "Depression",
    "HeadInjury", "Hypertension", "SystolicBP", "DiastolicBP",
    "CholesterolTotal", "CholesterolLDL", "CholesterolHDL",
    "CholesterolTriglycerides", "MMSE", "FunctionalAssessment",
    "MemoryComplaints", "BehavioralProblems", "ADL", "Confusion",
    "Disorientation", "PersonalityChanges", "DifficultyCompletingTasks",
    "Forgetfulness",
]

LABEL_MAPPING = {0: "No Alzheimer's", 1: "Alzheimer's Disease"}
