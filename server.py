"""
server.py
=========
Neura AI Application Server Entrypoint.
Refactored to modern Neura Clean Architecture using bootstrap.app:create_app().
"""

import os
import sys
import subprocess
from pathlib import Path

PROJECT_ROOT = Path(__file__).resolve().parent
VENV_PY_WIN = PROJECT_ROOT / "venv" / "Scripts" / "python.exe"
VENV_PY_NIX = PROJECT_ROOT / "venv" / "bin" / "python"
VENV_PY = VENV_PY_WIN if VENV_PY_WIN.exists() else VENV_PY_NIX

if str(PROJECT_ROOT) not in sys.path:
    sys.path.insert(0, str(PROJECT_ROOT))

def get_app():
    from bootstrap.app import create_app
    return create_app()

if __name__ == "__main__":
    # Auto-activate / re-spawn into local virtualenv if invoked from global python
    if VENV_PY.exists() and Path(sys.executable).resolve() != VENV_PY.resolve():
        try:
            sys.exit(subprocess.call([str(VENV_PY), str(PROJECT_ROOT / "server.py")] + sys.argv[1:]))
        except KeyboardInterrupt:
            sys.exit(0)

    import argparse
    import logging
    import flask.cli

    parser = argparse.ArgumentParser(description="Neura AI Clinical Server")
    parser.add_argument("--host", default="0.0.0.0", help="Bind host (default: 0.0.0.0)")
    parser.add_argument("--port", type=int, default=5000, help="Bind port (default: 5000)")
    parser.add_argument("--debug", action="store_true", help="Enable Flask debug mode")
    parser.add_argument("--quiet", action="store_true", help="Compact startup banner")
    args = parser.parse_args()

    # Suppress noisy default Werkzeug startup banner
    flask.cli.show_server_banner = lambda *a, **kw: None
    logging.getLogger("werkzeug").setLevel(logging.ERROR)

    from app.Services.NakesInviteService import get_lan_ip
    from app.Services.Console.ServerBannerService import ServerBannerService

    app = get_app()
    lan_ip = get_lan_ip()
    ServerBannerService.render_startup(
        project_root=PROJECT_ROOT,
        host=args.host,
        port=args.port,
        lan_ip=lan_ip,
        debug=args.debug,
        quiet=args.quiet,
    )
    try:
        app.run(host=args.host, port=args.port, debug=args.debug, threaded=True)
    except KeyboardInterrupt:
        pass
    ServerBannerService.render_shutdown()
else:
    app = get_app()
