"""NeuraSDK — Zero-auth Python SDK for terminal AI chat and Alzheimer's ML."""

from __future__ import annotations

import json
import os
from pathlib import Path
from typing import Any, Dict, List, Optional

ROOT_DIR = Path(__file__).resolve().parent.parent

AVAILABLE_MODELS = [
    {"id": "llama-3.2-1b", "name": "Llama 3.2 1B", "desc": "Model LLM default Neura untuk konsultasi cepat"},
    {"id": "gemma-2-2b", "name": "Gemma 2 2B", "desc": "Model LLM ringan untuk penalaran klinis & edukasi"},
    {"id": "neura-offline", "name": "Neura Clinical Offline", "desc": "Mode lokal tanpa koneksi API"},
]


class NeuraSDK:
    """Public Python SDK to interact with Neura ML & AI chat without web auth."""

    def __init__(self, root_dir: Optional[Path] = None) -> None:
        self.root_dir = Path(root_dir) if root_dir else ROOT_DIR
        self.history: List[Dict[str, str]] = []
        self.active_model: Dict[str, str] = AVAILABLE_MODELS[0]
        self._load_dotenv()

    def _load_dotenv(self) -> None:
        env_file = self.root_dir / ".env"
        if not env_file.exists():
            return
        for line in env_file.read_text(encoding="utf-8", errors="ignore").splitlines():
            line = line.strip()
            if not line or line.startswith("#") or "=" not in line:
                continue
            k, v = line.split("=", 1)
            k = k.strip()
            v = v.strip().strip('"').strip("'")
            if k and k not in os.environ:
                os.environ[k] = v

    def set_model(self, choice: str) -> Optional[Dict[str, str]]:
        c = choice.strip()
        selected = None
        if c.isdigit():
            idx = int(c) - 1
            if 0 <= idx < len(AVAILABLE_MODELS):
                selected = AVAILABLE_MODELS[idx]
        else:
            for m in AVAILABLE_MODELS:
                if c.lower() in (m["id"].lower(), m["name"].lower()):
                    selected = m
                    break
        if not selected:
            return None
        self.active_model = selected
        if selected["id"] != "neura-offline":
            try:
                from app.Services.LLM.GGUFBridgeService import scan_available_models, set_active_gguf_model

                models = scan_available_models()
                key = "llama" if "llama" in selected["id"] else "gemma"
                for gm in models:
                    fname = gm.get("filename", "") or gm.get("name", "")
                    if key in fname.lower():
                        set_active_gguf_model(fname)
                        break
            except Exception:
                pass
        return self.active_model

    def status(self) -> Dict[str, Any]:
        ckpt = self.root_dir / "storage" / "checkpoints" / "xgboost_alzheimers.json"
        if not ckpt.exists():
            ckpt = self.root_dir / "public" / "checkpoints" / "xgboost_alzheimers.json"
        metrics_file = self.root_dir / "storage" / "reports" / "alzheimers_xgboost_metrics.json"
        return {
            "model_ready": ckpt.exists(),
            "checkpoint": str(ckpt),
            "metrics_available": metrics_file.exists(),
            "mode": "Zero-Auth CLI SDK",
        }

    def evaluate(self) -> Dict[str, Any]:
        metrics_file = self.root_dir / "storage" / "reports" / "alzheimers_xgboost_metrics.json"
        if not metrics_file.exists():
            metrics_file = self.root_dir / "public" / "reports" / "alzheimers_xgboost_metrics.json"
        if not metrics_file.exists():
            return {"error": "File metrik evaluasi belum ditemukan."}
        return json.loads(metrics_file.read_text(encoding="utf-8"))

    def data_summary(self) -> Dict[str, Any]:
        for rel in (
            "database/datasets/alzheimers_disease_data.csv",
            "datasets/alzheimers_disease_data.csv",
        ):
            p = self.root_dir / rel
            if p.exists():
                lines = p.read_text(encoding="utf-8", errors="ignore").splitlines()
                total = max(0, len(lines) - 1)
                return {
                    "dataset_path": str(p),
                    "total_rows": total,
                    "train_80_pct": round(total * 0.8),
                    "test_20_pct": total - round(total * 0.8),
                }
        return {"error": "Dataset alzheimers_disease_data.csv tidak ditemukan."}

    def predict(self, features: Dict[str, Any]) -> Dict[str, Any]:
        try:
            import xgboost as xgb
            import pandas as pd
        except ImportError as exc:
            return {"error": f"Dependensi ML belum terpasang: {exc}"}

        st = self.status()
        if not st["model_ready"]:
            return {"error": f"Checkpoint model tidak ditemukan di {st['checkpoint']}"}

        model = xgb.XGBClassifier()
        model.load_model(st["checkpoint"])
        df = pd.DataFrame([features])
        prob = float(model.predict_proba(df)[0][1])
        label = int(prob >= 0.5)
        return {
            "diagnosis": label,
            "risk_label": "High Risk (Positive)" if label == 1 else "Low Risk (Negative)",
            "probability_positive_pct": round(prob * 100, 2),
        }

    def chat(self, prompt: str) -> str:
        """Send a chat message using local GGUFBridgeService (no external API)."""
        self.history.append({"role": "user", "content": prompt})
        if self.active_model["id"] != "neura-offline":
            try:
                from app.Services.LLM.GGUFBridgeService import generate_llm_response

                reply = generate_llm_response(prompt, user_name="Pengguna CLI")
                if reply:
                    self.history.append({"role": "assistant", "content": reply})
                    return reply
            except Exception as exc:
                return f"[{self.active_model['name']} Local Error] {exc}"

        low = prompt.lower().strip()
        if low in ("hi", "halo", "hello", "hai", "pagi", "siang", "sore", "malam"):
            reply = (
                f"Halo! Saya Neura AI ({self.active_model['name']}). "
                "Ada yang bisa saya bantu terkait skrining Alzheimer atau analisis data?"
            )
        elif "mmse" in low:
            reply = "MMSE (Mini-Mental State Examination) adalah skor kognitif 0–30; skor < 24 mengindikasikan gangguan kognitif."
        elif "alzheimer" in low:
            reply = "Neura menggunakan XGBoost Classifier (32 biomarker klinis) untuk skrining dini risiko Alzheimer."
        else:
            reply = (
                f"[{self.active_model['name']}] Pertanyaan diterima: \"{prompt}\". "
                "Anda juga bisa menjalankan /status, /eval, /data_summary, atau /predict."
            )
        self.history.append({"role": "assistant", "content": reply})
        return reply
