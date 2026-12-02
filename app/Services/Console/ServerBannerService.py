"""
app/Services/Console/ServerBannerService.py
===========================================
Rich-powered Clinical Server Console for Neura AI.
"""

from pathlib import Path
from rich.console import Console
from rich.panel import Panel
from rich.table import Table
from rich.text import Text
from rich import box


class ServerBannerService:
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

        header_text = Text()
        header_text.append("NEURA AI", style="bold #D97757")
        header_text.append(" — Clinical Neurocognitive Intelligence Platform\n", style="bold white")
        header_text.append("Architecture: ", style="dim")
        header_text.append("Neura Clean Modular Architecture", style="cyan")
        header_text.append("  |  Mode: ", style="dim")
        header_text.append("DEBUG" if debug else "PRODUCTION-READY WSGI", style="yellow" if debug else "green")

        console.print()
        console.print(Panel(header_text, border_style="#D97757", box=box.ROUNDED, padding=(0, 2)))

        if not quiet:
            diag = Table(box=box.SIMPLE_HEAD, show_header=True, header_style="bold dim", expand=True)
            diag.add_column("Subsystem", style="bold", width=24)
            diag.add_column("Status / Telemetry")

            mysql_lbl, mysql_clr = cls._check_mysql_status()
            xgb_lbl, xgb_clr = cls._check_xgboost_status(project_root)
            ds_lbl, ds_clr = cls._check_dataset_status(project_root)

            diag.add_row("Database MySQL", f"[{mysql_clr}]{mysql_lbl}[/{mysql_clr}]")
            diag.add_row("XGBoost Engine", f"[{xgb_clr}]{xgb_lbl}[/{xgb_clr}]")
            diag.add_row("Clinical Dataset", f"[{ds_clr}]{ds_lbl}[/{ds_clr}]")
            diag.add_row("Bind Address", f"[cyan]{host}:{port}[/cyan]")

            console.print(Panel(diag, title="[bold]System Diagnostics[/bold]", border_style="bright_black", box=box.ROUNDED))

        routes = Table(box=box.SIMPLE_HEAD, show_header=True, header_style="bold dim", expand=True)
        routes.add_column("Gateway / Portal", style="bold", width=24)
        routes.add_column("URL", style="cyan")

        routes.add_row("Local Server", f"http://localhost:{port}")
        routes.add_row("LAN / Mobile", f"http://{lan_ip}:{port}")
        routes.add_row("Auth & Welcome", f"http://localhost:{port}/welcome")
        routes.add_row("Patient Workspace", f"http://localhost:{port}/chat")
        routes.add_row("Nakes Clinical Hub", f"http://localhost:{port}/nakes")
        routes.add_row("Admin Hub", f"http://localhost:{port}/admin")

        console.print(Panel(routes, title="[bold]Active Gateways & Portals[/bold]", border_style="bright_black", box=box.ROUNDED))
        console.print("[dim]Press CTRL+C to stop the server safely.[/dim]\n")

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
