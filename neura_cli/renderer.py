"""ANSI terminal formatting helpers for Neura CLI."""

import os
import shutil
import sys
import time

if sys.platform == "win32":
    os.system("")

RESET = "\033[0m"
BOLD = "\033[1m"
DIM = "\033[2m"
TERRACOTTA = "\033[38;2;232;144;111m"
BLUE = "\033[38;2;122;162;247m"
GREEN = "\033[38;2;74;222;128m"
YELLOW = "\033[38;2;250;204;21m"
RED = "\033[38;2;248;113;113m"
CYAN = "\033[38;2;56;189;248m"
MUTED = "\033[38;2;140;135;128m"
WHITE = "\033[38;2;237;235;230m"
BG_BOX = "\033[48;2;30;29;27m"


def _center(line: str, visible_len: int) -> str:
    cols = shutil.get_terminal_size((80, 24)).columns
    pad = max(0, (cols - visible_len) // 2)
    return (" " * pad) + line


def banner(active_model_name: str = "Neura Chat Dataset (Default)") -> str:
    logo_lines = [
        (f"{MUTED}█▄ █ █▀▀ {WHITE}█ █ █▀█ ▄▀█{RESET}", 23),
        (f"{MUTED}█ ▀█ ██▄ {WHITE}█▄█ █▀▄ █▀█{RESET}", 23),
    ]
    out = ["\n"]
    for line, vlen in logo_lines:
        out.append(_center(line, vlen))
    sub = "Alzheimer's Diagnostic Engine • CLI v3.4.2"
    out.append(_center(f"{TERRACOTTA}{sub}{RESET}", len(sub)))
    out.append("")
    box_w = min(68, max(44, shutil.get_terminal_size((80, 24)).columns - 12))
    hint = "Ask anything about Alzheimer's... (or /help)"
    meta = f"Neura  •  {active_model_name}"
    out.append(_center(f"{TERRACOTTA}┃{RESET}{BG_BOX} {MUTED}{hint:<{box_w - 2}}{RESET}", box_w))
    out.append(_center(f"{TERRACOTTA}┃{RESET}{BG_BOX} {BLUE}{BOLD}{meta:<{box_w - 2}}{RESET}", box_w))
    shortcuts = "/model switch   /status   /predict   /help   /exit"
    out.append(_center(f"{DIM}{shortcuts}{RESET}", len(shortcuts)))
    out.append("")
    return "\n".join(out)


def print_kv(title: str, items: dict) -> None:
    print(f"\n{TERRACOTTA}{BOLD}{title}{RESET}")
    for k, v in items.items():
        print(f"  {MUTED}{k:<22}{RESET} {v}")
    print()


def print_error(msg: str) -> None:
    print(f"{RED}[Error]{RESET} {msg}")


def print_assistant(text: str) -> None:
    sys.stdout.write(f"\n{TERRACOTTA}{BOLD}┃ Neura{RESET} ")
    for ch in text:
        sys.stdout.write(ch)
        sys.stdout.flush()
        time.sleep(0.004)
    sys.stdout.write("\n\n")
    sys.stdout.flush()
