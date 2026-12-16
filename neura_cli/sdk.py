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

    def set_model(self, choice: str) -> Optional[Dict[str, str]]:
        c = choice.strip()
        if c.isdigit():
            idx = int(c) - 1
            if 0 <= idx < len(AVAILABLE_MODELS):
                self.active_model = AVAILABLE_MODELS[idx]
                return self.active_model
            return None
        for m in AVAILABLE_MODELS:
            if c.lower() in (m["id"].lower(), m["name"].lower()):
                self.active_model = m
                return m
        return None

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
        """Send a chat message using local Gemini/OpenAI env key if configured, or built-in clinical assistant."""
        self.history.append({"role": "user", "content": prompt})
        api_key = os.getenv("GEMINI_API_KEY") or os.getenv("GOOGLE_API_KEY")
        if api_key and self.active_model["id"] != "neura-offline":
            try:
                import urllib.request

                model_id = self.active_model["id"]
                url = (
                    "https://generativelanguage.googleapis.com/v1beta/models/"
                    f"{model_id}:generateContent?key={api_key}"
                )
                payload = json.dumps({"contents": [{"parts": [{"text": prompt}]}]}).encode("utf-8")
                req = urllib.request.Request(
                    url, data=payload, headers={"Content-Type": "application/json"}, method="POST"
                )
                with urllib.request.urlopen(req, timeout=20) as resp:
                    data = json.loads(resp.read().decode("utf-8"))
                    reply = data["candidates"][0]["content"]["parts"][0]["text"].strip()
                    self.history.append({"role": "assistant", "content": reply})
                    return reply
            except Exception as exc:
                return f"[Offline Fallback] Gagal menghubungi Gemini API ({exc}). Gunakan /status, /eval, atau /predict."

        low = prompt.lower()
        if "mmse" in low:
            reply = "MMSE (Mini-Mental State Examination) adalah skor kognitif 0–30; skor < 24 mengindikasikan gangguan kognitif."
        elif "alzheimer" in low:
            reply = "Neura menggunakan XGBoost Classifier (32 biomarker klinis) untuk skrining dini risiko Alzheimer."
        else:
            reply = "Mode offline aktif (set GEMINI_API_KEY untuk chat LLM penuh). Gunakan /status, /eval, /data_summary, atau /predict."
        self.history.append({"role": "assistant", "content": reply})
        return reply
