"""Interactive terminal chat & slash command runner for Neura CLI SDK."""

from __future__ import annotations

import argparse
import json
import os
import sys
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
from neura_cli.sdk import NeuraSDK

HELP_TEXT = f"""
{TERRACOTTA}Perintah Tersedia:{RESET}
  {CYAN}/status{RESET}        Cek kesiapan model XGBoost & lokasi checkpoint
  {CYAN}/eval{RESET}          Tampilkan metrik evaluasi model (Accuracy, F1, ROC-AUC)
  {CYAN}/data_summary{RESET}  Ringkasan jumlah baris dataset (80% train / 20% test)
  {CYAN}/predict{RESET}       Jalankan prediksi risiko Alzheimer dari input JSON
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
        print(banner())
        return True
    if low == "/help":
        print(HELP_TEXT)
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
        if not raw:
            print(f"{MUTED}Masukkan JSON fitur (contoh: {{\"Age\":72,\"MMSE\":18,...}}):{RESET}")
            raw = input("json> ").strip()
        try:
            features = json.loads(raw)
        except json.JSONDecodeError as exc:
            print_error(f"JSON tidak valid: {exc}")
            return True
        res = sdk.predict(features)
        if "error" in res:
            print_error(res["error"])
        else:
            print_kv("Hasil Prediksi XGBoost", res)
        return True

    print_assistant(sdk.chat(cmd))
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

    print(banner())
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
