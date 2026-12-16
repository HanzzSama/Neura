"""ANSI terminal formatting helpers for Neura CLI."""

import os
import sys

if sys.platform == "win32":
    os.system("")

RESET = "\033[0m"
BOLD = "\033[1m"
DIM = "\033[2m"
TERRACOTTA = "\033[38;2;232;144;111m"
GREEN = "\033[38;2;74;222;128m"
YELLOW = "\033[38;2;250;204;21m"
RED = "\033[38;2;248;113;113m"
CYAN = "\033[38;2;56;189;248m"
MUTED = "\033[38;2;168;160;149m"


def banner() -> str:
    return (
        f"\n{TERRACOTTA}{BOLD}Neura AI CLI SDK{RESET} {DIM}v1.0.0 • Zero-Auth Terminal Mode{RESET}\n"
        f"{MUTED}Ketik pesan untuk chat AI, atau /help untuk daftar perintah ML.{RESET}\n"
    )


def print_kv(title: str, items: dict) -> None:
    print(f"\n{TERRACOTTA}{BOLD}{title}{RESET}")
    for k, v in items.items():
        print(f"  {MUTED}{k:<22}{RESET} {v}")
    print()


def print_error(msg: str) -> None:
    print(f"{RED}[Error]{RESET} {msg}")


def print_assistant(text: str) -> None:
    print(f"\n{TERRACOTTA}{BOLD}Neura:{RESET} {text}\n")
