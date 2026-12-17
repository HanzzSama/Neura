"""NeuraSDK — Zero-auth Python SDK for terminal AI chat and Alzheimer's ML."""

from __future__ import annotations

import json
import os
from pathlib import Path
from typing import Any, Dict, List, Optional

ROOT_DIR = Path(__file__).resolve().parent.parent

AVAILABLE_MODELS = [
    {"id": "neura-dataset", "name": "Neura Chat Dataset (Default)", "desc": "Cepat & ringan berbasis dataset klinis lokal"},
    {"id": "llama-3.2-1b", "name": "Llama 3.2 1B (GGUF LLM)", "desc": "Jawaban luas dengan model generatif lokal"},
    {"id": "gemma-2-2b", "name": "Gemma 2 2B (GGUF LLM)", "desc": "Penalaran klinis mendalam dengan GGUF lokal"},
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
        if selected["id"] != "neura-dataset":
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
        ckpt = self.root_dir / "storage" / "modelML" / "model_alzheimers_xgb.joblib"
        if not ckpt.exists():
            ckpt = self.root_dir / "storage" / "checkpoints" / "xgboost_alzheimers.json"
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

        if st["checkpoint"].endswith(".joblib"):
            import joblib
            model = joblib.load(st["checkpoint"])
        else:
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

    def _match_chat_dataset(self, prompt: str) -> Optional[str]:
        low = prompt.lower().strip()
        words = [w for w in low.split() if len(w) > 2]
        for rel in ("database/datasets/chat_dataset.json", "datasets/chat_dataset.json"):
            p = self.root_dir / rel
            if not p.exists():
                continue
            try:
                data = json.loads(p.read_text(encoding="utf-8", errors="ignore"))
                items = data if isinstance(data, list) else data.get("intents", data.get("data", []))
                best_reply = None
                best_score = 0
                for item in items:
                    patterns = item.get("patterns") or ([item["question"]] if "question" in item else [])
                    responses = item.get("responses") or ([item["answer"]] if "answer" in item else [])
                    if not patterns or not responses:
                        continue
                    for pat in patterns:
                        pl = str(pat).lower()
                        score = sum(1 for w in words if w in pl)
                        if pl in low or low in pl:
                            score += 3
                        if score > best_score:
                            best_score = score
                            best_reply = str(responses[0])
                if best_reply and best_score > 0:
                    return best_reply
            except Exception:
                pass
        return None

    def chat(self, prompt: str) -> str:
        """Use local chat dataset by default; switch to GGUF LLM via /model 2 or /model 3."""
        self.history.append({"role": "user", "content": prompt})
        if self.active_model["id"] != "neura-dataset":
            try:
                from app.Services.LLM.GGUFBridgeService import generate_llm_response

                constrained_prompt = (
                    "[ATURAN KETAT: Kamu adalah Neura AI, asisten klinis khusus penyakit Alzheimer, demensia, "
                    "dan skrining kognitif (MMSE, ADL, biomarker). JANGAN membahas topik di luar Alzheimer atau "
                    "kesehatan kognitif. Jika pertanyaan di luar topik tersebut, tolak dengan sopan dan arahkan "
                    "kembali ke topik Alzheimer.]\n\nPertanyaan Pengguna: " + prompt
                )
                reply = generate_llm_response(constrained_prompt, user_name="Pengguna CLI")
                if reply:
                    self.history.append({"role": "assistant", "content": reply})
                    return reply
            except Exception as exc:
                return f"[{self.active_model['name']} Local Error] {exc}"

        ds_reply = self._match_chat_dataset(prompt)
        if ds_reply:
            self.history.append({"role": "assistant", "content": ds_reply})
            return ds_reply

        low = prompt.lower().strip()
        if low in ("hi", "halo", "hello", "hai", "pagi", "siang", "sore", "malam"):
            reply = (
                "Halo! Saya Neura AI (Mode Dataset Chat Lokal). "
                "Ketik pertanyaan seputar Alzheimer, atau ketik /model 2 / /model 3 untuk beralih ke GGUF LLM."
            )
        else:
            reply = (
                f"Topik \"{prompt}\" belum ada di dataset chat lokal. "
                "Ingin jawaban lebih luas? Ketik /model 2 (Llama 3.2 1B) atau /model 3 (Gemma 2 2B) untuk beralih ke GGUF LLM."
            )
        self.history.append({"role": "assistant", "content": reply})
        return reply
