"""Interactive terminal chat & slash command runner for Neura CLI SDK."""

from __future__ import annotations

import argparse
import json
import os
import sys
import threading
import time
from typing import List, Optional

from neura_cli.renderer import (
    CYAN,
    GREEN,
    MUTED,
    RESET,
    TERRACOTTA,
    banner,
    print_assistant,
    print_error,
    print_kv,
)
from neura_cli.sdk import AVAILABLE_MODELS, NeuraSDK

HELP_TEXT = f"""
{TERRACOTTA}Perintah Tersedia:{RESET}
  {CYAN}/model [1|2|3]{RESET} Lihat daftar LLM & ganti model aktif (contoh: /model 2)
  {CYAN}/status{RESET}        Cek kesiapan model XGBoost & lokasi checkpoint
  {CYAN}/eval{RESET}          Tampilkan metrik evaluasi model (Accuracy, F1, ROC-AUC)
  {CYAN}/data_summary{RESET}  Ringkasan jumlah baris dataset (80% train / 20% test)
  {CYAN}/predict{RESET}       Jalankan prediksi risiko Alzheimer dari input JSON
  {CYAN}/history{RESET}       Lihat riwayat percakapan sesi terminal saat ini
  {CYAN}/reset{RESET}         Hapus riwayat percakapan sesi saat ini
  {CYAN}/info{RESET}          Informasi versi SDK & model LLM aktif
  {CYAN}/clear{RESET}         Bersihkan layar terminal
  {CYAN}/help{RESET}          Tampilkan daftar perintah ini
  {CYAN}/exit{RESET}          Keluar dari Neura CLI
"""


def handle_command(sdk: NeuraSDK, text: str) -> bool:
    cmd = text.strip()
    low = cmd.lower()

    if low in ("/exit", "/quit", "exit", "quit"):
        return False
    if low == "/clear":
        os.system("cls" if sys.platform == "win32" else "clear")
        print(banner(sdk.active_model["name"]))
        return True
    if low == "/help":
        print(HELP_TEXT)
        return True
    if low.startswith("/model") or low == "/models" or low.startswith("model "):
        arg = cmd.split(maxsplit=1)[1].strip() if len(cmd.split(maxsplit=1)) > 1 else ""
        if arg:
            chosen = sdk.set_model(arg)
            if chosen:
                print_kv("Model LLM Diubah", {"Active Model": f"{chosen['name']} ({chosen['id']})"})
            else:
                print_error(f"Pilihan model '{arg}' tidak ditemukan. Gunakan 1–{len(AVAILABLE_MODELS)}.")
            return True
        print(f"\n{TERRACOTTA}Daftar Model LLM:{RESET}")
        for idx, m in enumerate(AVAILABLE_MODELS, 1):
            mark = f"{GREEN}● aktif{RESET}" if m["id"] == sdk.active_model["id"] else f"{MUTED}○{RESET}"
            print(f"  {CYAN}[{idx}]{RESET} {m['name']} ({m['id']}) {mark} — {MUTED}{m['desc']}{RESET}")
        print(f"\n{MUTED}Ketik /model <nomor> (contoh: /model 2) untuk mengganti model.{RESET}\n")
        return True
    if low == "/history":
        if not sdk.history:
            print(f"{MUTED}Belum ada riwayat percakapan.{RESET}")
        else:
            print(f"\n{TERRACOTTA}Riwayat Percakapan ({len(sdk.history)} pesan):{RESET}")
            for msg in sdk.history:
                role = f"{GREEN}Anda{RESET}" if msg["role"] == "user" else f"{TERRACOTTA}Neura{RESET}"
                print(f"  {role}: {msg['content']}")
            print()
        return True
    if low == "/reset":
        sdk.history.clear()
        print(f"{GREEN}Riwayat percakapan sesi ini telah dibersihkan.{RESET}")
        return True
    if low == "/info":
        print_kv("Neura CLI SDK Info", {
            "SDK Version": "1.0.0",
            "Active LLM": f"{sdk.active_model['name']} ({sdk.active_model['id']})",
            "History Count": len(sdk.history),
            "Root Directory": str(sdk.root_dir),
        })
        return True
    if low == "/status":
        print_kv("Neura Model Status", sdk.status())
        return True
    if low == "/eval":
        res = sdk.evaluate()
        if "error" in res:
            print_error(res["error"])
        else:
            print_kv("Evaluasi Model XGBoost", {
                "Algorithm": res.get("algorithm", "XGBoost"),
                "Test Accuracy": res.get("test_accuracy"),
                "Test Precision": res.get("test_precision"),
                "Test Recall": res.get("test_recall"),
                "Test F1": res.get("test_f1"),
                "Test ROC-AUC": res.get("test_roc_auc"),
            })
        return True
    if low == "/data_summary":
        res = sdk.data_summary()
        if "error" in res:
            print_error(res["error"])
        else:
            print_kv("Ringkasan Dataset Alzheimer", res)
        return True
    if low.startswith("/predict"):
        raw = cmd[len("/predict"):].strip()
        if raw:
            try:
                features = json.loads(raw)
            except json.JSONDecodeError as exc:
                print_error(f"JSON tidak valid: {exc}")
                return True
        else:
            defaults = {
                "Age": 70, "Gender": 0, "Ethnicity": 0, "EducationLevel": 2,
                "BMI": 24.5, "Smoking": 0, "AlcoholConsumption": 2.0,
                "PhysicalActivity": 5.0, "DietQuality": 6.0, "SleepQuality": 7.0,
                "FamilyHistoryAlzheimers": 0, "CardiovascularDisease": 0,
                "Diabetes": 0, "Depression": 0, "HeadInjury": 0, "Hypertension": 0,
                "SystolicBP": 120, "DiastolicBP": 80, "CholesterolTotal": 200.0,
                "CholesterolLDL": 110.0, "CholesterolHDL": 55.0, "CholesterolTriglycerides": 130.0,
                "MMSE": 25.0, "FunctionalAssessment": 7.0, "MemoryComplaints": 0,
                "BehavioralProblems": 0, "ADL": 7.0, "Confusion": 0,
                "Disorientation": 0, "PersonalityChanges": 0,
                "DifficultyCompletingTasks": 0, "Forgetfulness": 0,
            }
            prompts = [
                ("Age", "umur", int),
                ("Gender", "jenis kelamin (0=L, 1=P)", int),
                ("_height_cm", "tinggi badan (cm)", float),
                ("_weight_kg", "berat badan (kg)", float),
                ("SystolicBP", "tekanan darah sistolik", int),
                ("DiastolicBP", "tekanan darah diastolik", int),
                ("MMSE", "skor mmse (0-30)", float),
                ("FunctionalAssessment", "functional assessment (0-10)", float),
                ("ADL", "skor adl (0-10)", float),
                ("MemoryComplaints", "keluhan memori (0=Tidak, 1=Ya)", int),
                ("Forgetfulness", "sering lupa (0=Tidak, 1=Ya)", int),
                ("FamilyHistoryAlzheimers", "riwayat keluarga alzheimer (0=Tidak, 1=Ya)", int),
            ]
            print(f"\n{TERRACOTTA}Input Data Pasien{RESET}")
            features = dict(defaults)
            height_cm, weight_kg = None, None
            for key, label, cast in prompts:
                val = input(f"{CYAN}{label}>{RESET} ").strip()
                if val:
                    try:
                        parsed = cast(val)
                        if key == "_height_cm":
                            height_cm = parsed
                        elif key == "_weight_kg":
                            weight_kg = parsed
                        else:
                            features[key] = parsed
                    except ValueError:
                        pass
            if height_cm and weight_kg and height_cm > 0:
                features["BMI"] = round(weight_kg / ((height_cm / 100.0) ** 2), 2)
        res = sdk.predict(features)
        if "error" in res:
            print_error(res["error"])
        else:
            print_kv("Hasil Prediksi XGBoost", res)
        return True

    result_box = {"reply": ""}

    def _run_chat():
        result_box["reply"] = sdk.chat(cmd)

    t = threading.Thread(target=_run_chat, daemon=True)
    t.start()
    frames = ["⠋", "⠙", "⠹", "⠸", "⠼", "⠴", "⠦", "⠧", "⠇", "⠏"]
    idx = 0
    while t.is_alive():
        sys.stdout.write(f"\r{TERRACOTTA}{frames[idx % len(frames)]}{RESET} {MUTED}Memproses ({sdk.active_model['name']})...{RESET}")
        sys.stdout.flush()
        idx += 1
        time.sleep(0.08)
    sys.stdout.write("\r" + " " * 60 + "\r")
    sys.stdout.flush()
    print_assistant(result_box["reply"])
    return True


def main(argv: Optional[List[str]] = None) -> int:
    parser = argparse.ArgumentParser(
        prog="neura",
        description="Neura AI CLI SDK — Terminal-based AI Chat & ML Inference (Zero-Auth)",
    )
    parser.add_argument("prompt", nargs="*", help="Opsional: pesan atau /command langsung")
    args = parser.parse_args(argv)

    sdk = NeuraSDK()
    if args.prompt:
        handle_command(sdk, " ".join(args.prompt))
        return 0

    os.system("cls" if sys.platform == "win32" else "clear")
    print(banner(sdk.active_model["name"]))
    while True:
        try:
            line = input(f"{GREEN}neura>{RESET} ").strip()
        except (EOFError, KeyboardInterrupt):
            print("\nSampai jumpa.")
            break
        if not line:
            continue
        if not handle_command(sdk, line):
            print("Sampai jumpa.")
            break
    return 0
