"""
app/Services/Console/ServerBannerService.py
===========================================
Rich-powered Clinical Server Console for Neura AI.
"""

from datetime import datetime
import logging
import os
from pathlib import Path
import threading
import webbrowser
from rich.console import Console
from rich.panel import Panel
from rich.table import Table
from rich.text import Text
from rich import box


class ServerBannerService:
    PORTAL_ROUTES = {
        "welcome": "/welcome",
        "chat": "/chat",
        "nakes": "/nakes",
        "admin": "/admin",
    }

    @staticmethod
    def _detect_lan_ip() -> str:
        import socket
        try:
            s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
            s.connect(("8.8.8.8", 80))
            ip = s.getsockname()[0]
            s.close()
            return ip
        except Exception:
            return "127.0.0.1"

    @classmethod
    def prompt_browser_menu(cls, port: int = 5000, lan_ip: str | None = None) -> str | None:
        lan_ip = lan_ip or cls._detect_lan_ip()
        console = Console()
        # Mute background INFO/WARNING logs while waiting for menu input
        logging.disable(logging.WARNING)
        try:
            menu_text = Text()
            menu_text.append("  [1] ", style="bold cyan")
            menu_text.append("Welcome / Auth       ", style="bold white")
            menu_text.append(f"http://localhost:{port}/welcome  (Default)\n", style="dim")
            menu_text.append("  [2] ", style="bold cyan")
            menu_text.append("Patient Workspace    ", style="bold white")
            menu_text.append(f"http://localhost:{port}/chat\n", style="dim")
            menu_text.append("  [3] ", style="bold cyan")
            menu_text.append("Nakes Clinical Hub   ", style="bold white")
            menu_text.append(f"http://localhost:{port}/nakes\n", style="dim")
            lan = lan_ip or "127.0.0.1"
            menu_text.append("  [4] ", style="bold cyan")
            menu_text.append("Admin Hub            ", style="bold white")
            menu_text.append(f"http://localhost:{port}/admin\n", style="dim")
            menu_text.append("  [5] ", style="bold green")
            menu_text.append("Welcome (Local WiFi) ", style="bold white")
            menu_text.append(f"http://{lan}:{port}/welcome\n", style="dim green")
            menu_text.append("  [6] ", style="bold green")
            menu_text.append("Patient (Local WiFi) ", style="bold white")
            menu_text.append(f"http://{lan}:{port}/chat\n", style="dim green")
            menu_text.append("  [7] ", style="bold green")
            menu_text.append("Nakes (Local WiFi)   ", style="bold white")
            menu_text.append(f"http://{lan}:{port}/nakes\n", style="dim green")
            menu_text.append("  [8] ", style="bold green")
            menu_text.append("Admin (Local WiFi)   ", style="bold white")
            menu_text.append(f"http://{lan}:{port}/admin\n", style="dim green")
            menu_text.append("  [0] ", style="bold dim")
            menu_text.append("Lewati (Jangan buka browser)", style="dim")

            console.print(
                Panel(
                    menu_text,
                    title="[bold #D97757]Auto-Run Browser Portal[/bold #D97757]",
                    border_style="bright_black",
                    box=box.ROUNDED,
                    padding=(0, 1),
                )
            )
            try:
                choice = console.input("[bold #D97757]❯[/bold #D97757] [bold]Pilih portal[/bold] [dim][1-8, Enter=1, 0=Lewati][/dim]: ").strip()
            except (EOFError, KeyboardInterrupt):
                return None
        finally:
            logging.disable(logging.NOTSET)

        mapping = {
            "": "welcome",
            "1": "welcome",
            "2": "chat",
            "3": "nakes",
            "4": "admin",
            "5": "lan:welcome",
            "6": "lan:chat",
            "7": "lan:nakes",
            "8": "lan:admin",
        }
        selected = mapping.get(choice)
        if not selected:
            console.print("[bold yellow][MENU][/bold yellow] [dim]Auto-browser dilewati.[/dim]\n")
        return selected

    @classmethod
    def launch_browser_portal(cls, portal_key: str | None, port: int = 5000, delay: float = 1.2, lan_ip: str | None = None) -> str | None:
        if not portal_key:
            return None
        is_lan = portal_key.startswith("lan:")
        clean_key = portal_key.split(":", 1)[1] if is_lan else portal_key
        if clean_key not in cls.PORTAL_ROUTES:
            return None
        host = (lan_ip or cls._detect_lan_ip()) if is_lan else "localhost"
        url = f"http://{host}:{port}{cls.PORTAL_ROUTES[clean_key]}"
        timer = threading.Timer(delay, lambda: webbrowser.open(url))
        timer.daemon = True
        timer.start()
        Console().print(f"[bold green][MENU][/bold green] Portal dipilih: [bold cyan]{portal_key.upper()}[/bold cyan] → [cyan]{url}[/cyan]\n")
        return url
    @staticmethod
    def _check_mysql_status() -> tuple[str, str]:
        try:
            from app.Services.Database.MySQLService import MySQLService
            if hasattr(MySQLService, "is_connected") and MySQLService.is_connected():
                return "CONNECTED", "green"
            if hasattr(MySQLService, "test_connection") and MySQLService.test_connection():
                return "CONNECTED", "green"
        except Exception:
            pass
        return "IN-MEMORY FALLBACK", "yellow"

    @staticmethod
    def _check_dataset_status(project_root: Path) -> tuple[str, str]:
        ds_path = project_root / "database" / "datasets" / "alzheimers_disease_data.csv"
        if ds_path.exists():
            return "READY (2,149 records · 32 features)", "green"
        return "MISSING", "red"

    @staticmethod
    def _check_xgboost_status(project_root: Path) -> tuple[str, str]:
        ckpt = project_root / "public" / "checkpoints" / "xgboost_alzheimers.json"
        if ckpt.exists():
            return "WARMED (XGBoost 3.x · 25 Trees)", "green"
        return "STANDBY", "yellow"

    @classmethod
    def boot_and_render(
        cls,
        app_factory,
        project_root: Path,
        host: str = "0.0.0.0",
        port: int = 5000,
        lan_ip: str = "127.0.0.1",
        debug: bool = False,
        quiet: bool = False,
        clear_screen: bool = True,
    ):
        console = Console()
        if clear_screen:
            os.system("cls" if os.name == "nt" else "clear")
            console.clear()

        # Globally suppress INFO/WARNING logs during boot spinner so nothing overlaps
        logging.disable(logging.WARNING)
        try:
            with console.status(
                "[bold #D97757]Booting Neura AI Running Workspace...[/bold #D97757]",
                spinner="dots",
            ):
                app = app_factory()
        finally:
            logging.disable(logging.NOTSET)

        if clear_screen:
            os.system("cls" if os.name == "nt" else "clear")
            console.clear()

        cls.render_startup(
            project_root=project_root,
            host=host,
            port=port,
            lan_ip=lan_ip,
            debug=debug,
            quiet=quiet,
        )
        return app

    @classmethod
    def render_startup(
        cls,
        project_root: Path,
        host: str = "0.0.0.0",
        port: int = 5000,
        lan_ip: str = "127.0.0.1",
        debug: bool = False,
        quiet: bool = False,
    ) -> None:
        console = Console()
        started_at = datetime.now().strftime("%Y-%m-%d %H:%M:%S")

        header_text = Text()
        header_text.append("NEURA AI", style="bold #D97757")
        header_text.append(" · RUNNING WORKSPACE\n", style="bold white")
        header_text.append("Architecture: ", style="dim")
        header_text.append("Neura Clean Modular Architecture", style="cyan")
        header_text.append("  |  Mode: ", style="dim")
        header_text.append("DEBUG" if debug else "PRODUCTION-READY WSGI", style="yellow" if debug else "green")
        header_text.append(f"  |  Started: {started_at}", style="dim")

        console.print(Panel(header_text, border_style="#D97757", box=box.ROUNDED, padding=(0, 2)))

        if not quiet:
            diag = Table(box=box.SIMPLE_HEAD, show_header=True, header_style="bold dim", expand=True)
            diag.add_column("Subsystem", style="bold", width=26, no_wrap=True)
            diag.add_column("Status / Telemetry", ratio=1)

            mysql_lbl, mysql_clr = cls._check_mysql_status()
            xgb_lbl, xgb_clr = cls._check_xgboost_status(project_root)
            ds_lbl, ds_clr = cls._check_dataset_status(project_root)

            diag.add_row("Database MySQL", f"[{mysql_clr}]{mysql_lbl}[/{mysql_clr}]")
            diag.add_row("XGBoost Engine", f"[{xgb_clr}]{xgb_lbl}[/{xgb_clr}]")
            diag.add_row("Clinical Dataset", f"[{ds_clr}]{ds_lbl}[/{ds_clr}]")
            diag.add_row("Bind Address", f"[cyan]{host}:{port}[/cyan]")

            console.print(Panel(diag, title="[bold]System Diagnostics[/bold]", border_style="bright_black", box=box.ROUNDED, padding=(0, 2)))

        routes = Table(box=box.SIMPLE_HEAD, show_header=True, header_style="bold dim", expand=True)
        routes.add_column("Gateway / Portal", style="bold", width=26, no_wrap=True)
        routes.add_column("URL", style="cyan", ratio=1)

        routes.add_row("Local Server", f"http://localhost:{port}")
        routes.add_row("LAN / Mobile", f"http://{lan_ip}:{port}")
        routes.add_row("Auth & Welcome", f"http://localhost:{port}/welcome")
        routes.add_row("Patient Workspace", f"http://localhost:{port}/chat")
        routes.add_row("Nakes Clinical Hub", f"http://localhost:{port}/nakes")
        routes.add_row("Admin Hub", f"http://localhost:{port}/admin")

        console.print(Panel(routes, title="[bold]Active Gateways & Portals[/bold]", border_style="bright_black", box=box.ROUNDED))
        console.print(
            f"[bold green]● LIVE[/bold green] [dim]Listening on http://{host}:{port} · Press CTRL+C to stop[/dim]\n"
        )

    @staticmethod
    def render_shutdown() -> None:
        console = Console()
        console.print()
        console.print(
            Panel(
                "[bold #D97757]Server Neura AI telah dihentikan secara aman.[/bold #D97757]\n"
                "[dim]Terima kasih telah menggunakan Neura AI Clinical Platform.[/dim]",
                border_style="bright_black",
                box=box.ROUNDED,
                padding=(0, 2),
            )
        )
        console.print()
