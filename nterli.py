#!/usr/bin/env python3
"""
nterli.py
=========
Neura AI CLI Management Tool (Nterli CLI Engine).
Usage:
  python nterli.py serve [--host 0.0.0.0] [--port 5000] [--debug]
  python nterli.py migrate
  python nterli.py db:seed
  python nterli.py train:xgboost
  python nterli.py status
"""

import os
import sys
import argparse
import subprocess
from pathlib import Path

PROJECT_ROOT = Path(__file__).resolve().parent
VENV_PY_WIN = PROJECT_ROOT / "venv" / "Scripts" / "python.exe"
VENV_PY_NIX = PROJECT_ROOT / "venv" / "bin" / "python"
VENV_PY = VENV_PY_WIN if VENV_PY_WIN.exists() else VENV_PY_NIX

# Add project root to sys.path
if str(PROJECT_ROOT) not in sys.path:
    sys.path.insert(0, str(PROJECT_ROOT))


def cmd_serve(args):
    import logging
    import flask.cli
    from bootstrap.app import create_app
    from app.Services.NakesInviteService import get_lan_ip
    from app.Services.Console.ServerBannerService import ServerBannerService

    flask.cli.show_server_banner = lambda *a, **kw: None
    logging.getLogger("werkzeug").setLevel(logging.ERROR)

    lan_ip = get_lan_ip()
    app = ServerBannerService.boot_and_render(
        app_factory=create_app,
        project_root=PROJECT_ROOT,
        host=args.host,
        port=args.port,
        lan_ip=lan_ip,
        debug=bool(args.debug),
        quiet=bool(getattr(args, "quiet", False)),
        clear_screen=not bool(getattr(args, "no_clear", False)),
    )
    if not getattr(args, "no_browser", False):
        target_portal = getattr(args, "open", None) or ServerBannerService.prompt_browser_menu(args.port)
        ServerBannerService.launch_browser_portal(target_portal, port=args.port)
    try:
        app.run(host=args.host, port=args.port, debug=args.debug, threaded=True)
    except KeyboardInterrupt:
        pass
    ServerBannerService.render_shutdown()


def _run_with_status(message, fn):
    try:
        from rich.console import Console
        console = Console()
        with console.status(f"[cyan]{message}[/cyan]", spinner="dots"):
            return fn()
    except ImportError:
        print(f"[*] {message}")
        return fn()


def _print_report(title, subtitle, headers, rows, styles=None):
    try:
        from rich.console import Console
        from rich.panel import Panel
        from rich.table import Table
        from rich import box

        console = Console()
        if subtitle:
            console.print(f"\n[bold #D97757]NTERLI[/bold #D97757] [dim]›[/dim] [bold white]{subtitle}[/bold white]")
        tbl = Table(box=box.ROUNDED, border_style="bright_black", show_header=True, header_style="bold white")
        for idx, h in enumerate(headers):
            st = styles[idx] if styles and idx < len(styles) else {}
            tbl.add_column(h, **st)
        for row in rows:
            tbl.add_row(*[str(c) for c in row])
        console.print(Panel(tbl, title=f"[bold #D97757]{title}[/bold #D97757]", border_style="bright_black", box=box.ROUNDED))
    except ImportError:
        import re
        strip_tags = lambda s: re.sub(r"\[/?[^\]]+\]", "", str(s))
        if subtitle:
            print(f"\nNTERLI > {subtitle}")
        print(f"=== {title} ===")
        print(" | ".join(headers))
        print("-" * 60)
        for row in rows:
            print(" | ".join(strip_tags(c) for c in row))
        print("=" * 60)


def cmd_migrate(args):
    from app.Services.Database.DatabaseManager import init_database

    success, msg = _run_with_status("Menjalankan migrasi skema database MySQL...", init_database)
    _print_report(
        title="Migration Report",
        subtitle="Database Migration",
        headers=["Komponen", "Status", "Detail"],
        rows=[[
            "MySQL Schema",
            "[green]SUCCESS[/green]" if success else "[red]FAILED[/red]",
            str(msg),
        ]],
        styles=[{"style": "cyan", "no_wrap": True}, {"style": "bold"}, {"style": "dim"}],
    )
    if not success:
        sys.exit(1)


def cmd_seed(args):
    def _do_seed():
        try:
            from database.seeders.DatabaseSeeder import run_seeder
            run_seeder()
        except ImportError:
            import runpy
            runpy.run_path(str(PROJECT_ROOT / "database" / "seeders" / "DatabaseSeeder.py"))

    _run_with_status("Mengisi data awal & akun default...", _do_seed)
    _print_report(
        title="Seeding Report",
        subtitle="Database Seeder",
        headers=["Seeder", "Status"],
        rows=[["DatabaseSeeder", "COMPLETED"]],
        styles=[{"style": "cyan"}, {"style": "bold green"}],
    )


def cmd_train_xgboost(args):
    from app.Services.ML.XGBoostProcess import XGBoostProcess as XGBoostTrainerService

    metrics = _run_with_status(
        "Melatih model XGBoost pada dataset 32 biomarker...",
        XGBoostTrainerService.train,
    )
    _print_report(
        title="Training Complete",
        subtitle="XGBoost Training Pipeline (modelML.rmp spec)",
        headers=["Metrik Evaluasi", "Nilai"],
        rows=[
            ["Test Accuracy", f"{metrics.get('test_accuracy', 0) * 100:.2f}%"],
            ["10-Fold CV AUC", f"{metrics.get('ten_fold_cv_auc', 0) * 100:.2f}%"],
        ],
        styles=[{"style": "cyan"}, {"style": "bold green", "justify": "right"}],
    )


def cmd_status(args):
    from app.Services.Database.DatabaseManager import test_connection
    from config.ml import CHECKPOINTS_DIR
    from app.Services.LLM.GGUFBridgeService import scan_available_models

    connected, msg = test_connection()
    model_file = CHECKPOINTS_DIR / "xgboost_alzheimers.json"
    llm_models = scan_available_models()

    _print_report(
        title="NEURA SYSTEM STATUS (NTERLI)",
        subtitle=None,
        headers=["Subsystem", "Status", "Detail"],
        rows=[
            ["Database MySQL", "[green]ONLINE[/green]" if connected else "[red]OFFLINE[/red]", str(msg)],
            ["XGBoost Checkpoint", "[green]READY[/green]" if model_file.exists() else "[red]MISSING[/red]", str(model_file.resolve())],
            [
                "GGUF LLM Models",
                f"[green]{len(llm_models)} FOUND[/green]" if llm_models else "[yellow]NONE[/yellow]",
                ", ".join(f"{m['filename']} ({m['size_mb']} MB)" for m in llm_models) if llm_models else "Tidak ada model GGUF lokal",
            ],
        ],
        styles=[{"style": "cyan", "no_wrap": True}, {"style": "bold", "no_wrap": True}, {"style": "dim"}],
    )


def main():
    parser = argparse.ArgumentParser(description="Neura AI Nterli CLI")
    subparsers = parser.add_subparsers(dest="command", help="Nterli command")

    # serve
    serve_parser = subparsers.add_parser("serve", help="Run the Neura Web Server")
    serve_parser.add_argument("--host", default="0.0.0.0", help="Bind host (default: 0.0.0.0)")
    serve_parser.add_argument("--port", type=int, default=5000, help="Bind port (default: 5000)")
    serve_parser.add_argument("--debug", action="store_true", help="Enable debug mode")
    serve_parser.add_argument("--quiet", action="store_true", help="Compact startup banner")
    serve_parser.add_argument("--no-clear", action="store_true", help="Do not clear terminal on startup")
    serve_parser.add_argument("--open", choices=["welcome", "chat", "nakes", "admin"], default=None, help="Auto-open portal in browser")
    serve_parser.add_argument("--no-browser", action="store_true", help="Disable auto-open browser prompt")

    # migrate
    subparsers.add_parser("migrate", help="Run database schema migrations")

    # db:seed & seed alias
    subparsers.add_parser("db:seed", help="Seed database with initial records")
    subparsers.add_parser("seed", help="Alias for db:seed")

    # train:xgboost & train alias
    subparsers.add_parser("train:xgboost", help="Train XGBoost model matching modelML.rmp")
    subparsers.add_parser("train", help="Alias for train:xgboost")

    # test
    subparsers.add_parser("test", help="Run automated test suite (Unit & Feature)")

    # status
    subparsers.add_parser("status", help="Display system and database status")

    args = parser.parse_args()

    if args.command == "serve":
        cmd_serve(args)
    elif args.command == "migrate":
        cmd_migrate(args)
    elif args.command in ("db:seed", "seed"):
        cmd_seed(args)
    elif args.command in ("train:xgboost", "train"):
        cmd_train_xgboost(args)
    elif args.command == "test":
        import unittest
        loader = unittest.TestLoader()
        suite = loader.discover(
            start_dir=str(PROJECT_ROOT / "tests"),
            pattern="*Test.py",
            top_level_dir=str(PROJECT_ROOT)
        )
        runner = unittest.TextTestRunner(verbosity=2)
        result = runner.run(suite)
        sys.exit(0 if result.wasSuccessful() else 1)
    elif args.command == "status":
        cmd_status(args)
    else:
        parser.print_help()


if __name__ == "__main__":
    # Auto-activate / re-spawn into local virtualenv if invoked from global python
    if VENV_PY.exists() and Path(sys.executable).resolve() != VENV_PY.resolve():
        try:
            sys.exit(subprocess.call([str(VENV_PY), str(PROJECT_ROOT / "nterli.py")] + sys.argv[1:]))
        except KeyboardInterrupt:
            sys.exit(0)
    try:
        main()
    except KeyboardInterrupt:
        sys.exit(0)
