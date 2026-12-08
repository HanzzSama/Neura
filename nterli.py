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


def cmd_migrate(args):
    from rich.console import Console
    from rich.panel import Panel
    from rich.table import Table
    from rich import box
    from app.Services.Database.DatabaseManager import init_database

    console = Console()
    console.print("\n[bold #D97757]NTERLI[/bold #D97757] [dim]›[/dim] [bold white]Database Migration[/bold white]")
    with console.status("[cyan]Menjalankan migrasi skema database MySQL...[/cyan]", spinner="dots"):
        success, msg = init_database()

    tbl = Table(box=box.ROUNDED, border_style="bright_black", show_header=True, header_style="bold white")
    tbl.add_column("Komponen", style="cyan", no_wrap=True)
    tbl.add_column("Status", style="bold")
    tbl.add_column("Detail", style="dim")
    tbl.add_row(
        "MySQL Schema",
        "[green]SUCCESS[/green]" if success else "[red]FAILED[/red]",
        str(msg),
    )
    console.print(Panel(tbl, title="[bold #D97757]Migration Report[/bold #D97757]", border_style="bright_black", box=box.ROUNDED))
    if not success:
        sys.exit(1)


def cmd_seed(args):
    from rich.console import Console
    from rich.panel import Panel
    from rich.table import Table
    from rich import box

    console = Console()
    console.print("\n[bold #D97757]NTERLI[/bold #D97757] [dim]›[/dim] [bold white]Database Seeder[/bold white]")
    with console.status("[cyan]Mengisi data awal & akun default...[/cyan]", spinner="dots"):
        try:
            from database.seeders.DatabaseSeeder import run_seeder
            run_seeder()
        except ImportError:
            import runpy
            runpy.run_path(str(PROJECT_ROOT / "database" / "seeders" / "DatabaseSeeder.py"))

    tbl = Table(box=box.ROUNDED, border_style="bright_black", show_header=True, header_style="bold white")
    tbl.add_column("Seeder", style="cyan")
    tbl.add_column("Status", style="bold green")
    tbl.add_row("DatabaseSeeder", "COMPLETED")
    console.print(Panel(tbl, title="[bold #D97757]Seeding Report[/bold #D97757]", border_style="bright_black", box=box.ROUNDED))


def cmd_train_xgboost(args):
    from rich.console import Console
    from rich.panel import Panel
    from rich.table import Table
    from rich import box
    from app.Services.ML.XGBoostTrainerService import XGBoostTrainerService

    console = Console()
    console.print("\n[bold #D97757]NTERLI[/bold #D97757] [dim]›[/dim] [bold white]XGBoost Training Pipeline (modelML.rmp spec)[/bold white]")
    with console.status("[cyan]Melatih model XGBoost pada dataset 32 biomarker...[/cyan]", spinner="dots"):
        metrics = XGBoostTrainerService.train()

    tbl = Table(box=box.ROUNDED, border_style="bright_black", show_header=True, header_style="bold white")
    tbl.add_column("Metrik Evaluasi", style="cyan")
    tbl.add_column("Nilai", style="bold green", justify="right")
    tbl.add_row("Test Accuracy", f"{metrics.get('test_accuracy', 0) * 100:.2f}%")
    tbl.add_row("10-Fold CV AUC", f"{metrics.get('ten_fold_cv_auc', 0) * 100:.2f}%")
    console.print(Panel(tbl, title="[bold #D97757]Training Complete[/bold #D97757]", border_style="bright_black", box=box.ROUNDED))


def cmd_status(args):
    from rich.console import Console
    from rich.panel import Panel
    from rich.table import Table
    from rich import box
    from app.Services.Database.DatabaseManager import test_connection
    from config.ml import CHECKPOINTS_DIR
    from app.Services.LLM.GGUFBridgeService import scan_available_models

    console = Console()
    connected, msg = test_connection()
    model_file = CHECKPOINTS_DIR / "xgboost_alzheimers.json"
    llm_models = scan_available_models()

    tbl = Table(box=box.ROUNDED, border_style="bright_black", show_header=True, header_style="bold white")
    tbl.add_column("Subsystem", style="cyan", no_wrap=True)
    tbl.add_column("Status", style="bold", no_wrap=True)
    tbl.add_column("Detail", style="dim")

    tbl.add_row("Database MySQL", "[green]ONLINE[/green]" if connected else "[red]OFFLINE[/red]", str(msg))
    tbl.add_row("XGBoost Checkpoint", "[green]READY[/green]" if model_file.exists() else "[red]MISSING[/red]", str(model_file.resolve()))
    tbl.add_row(
        "GGUF LLM Models",
        f"[green]{len(llm_models)} FOUND[/green]" if llm_models else "[yellow]NONE[/yellow]",
        ", ".join(f"{m['filename']} ({m['size_mb']} MB)" for m in llm_models) if llm_models else "Tidak ada model GGUF lokal",
    )

    console.print()
    console.print(Panel(tbl, title="[bold #D97757]NEURA SYSTEM STATUS (NTERLI)[/bold #D97757]", border_style="bright_black", box=box.ROUNDED))
    console.print()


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
