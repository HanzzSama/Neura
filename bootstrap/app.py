"""
bootstrap/app.py
================
Application Bootstrap & Factory for Neura AI (Neura Clean Architecture).
"""

import os
import sys
import time
import threading
from pathlib import Path
from flask import Flask
from flask_cors import CORS
from flask_session import Session

# Load configuration
from config.app import (
    APP_NAME,
    SECRET_KEY,
    SESSION_TYPE,
    SESSION_FILE_DIR,
    SESSION_PERMANENT,
    PERMANENT_SESSION_LIFETIME,
    SESSION_COOKIE_NAME,
    SESSION_COOKIE_HTTPONLY,
    SESSION_COOKIE_SAMESITE,
    SESSION_COOKIE_SECURE,
    PUBLIC_DIR,
    BASE_DIR,
)
from app.Services.Logger.LoggerService import get_logger

logger = get_logger("neura.app")


def _cleanup_expired_sessions():
    """Hapus file session di SESSION_FILE_DIR yang sudah melewati PERMANENT_SESSION_LIFETIME."""
    try:
        if not os.path.isdir(SESSION_FILE_DIR):
            return 0
        ttl = PERMANENT_SESSION_LIFETIME.total_seconds()
        now = time.time()
        removed = 0
        for entry in os.scandir(SESSION_FILE_DIR):
            if not entry.is_file() or entry.name in (".gitkeep", ".gitignore"):
                continue
            try:
                if (now - entry.stat().st_mtime) > ttl:
                    os.remove(entry.path)
                    removed += 1
            except OSError:
                pass
        if removed:
            logger.info(f"[SessionCleanup] Menghapus {removed} file session kadaluarsa dari {SESSION_FILE_DIR}.")
        return removed
    except Exception as e:
        logger.warning(f"[SessionCleanup] Gagal membersihkan session kadaluarsa: {e}")
        return 0


def _session_cleanup_worker():
    """Daemon worker untuk membersihkan file session kadaluarsa secara berkala."""
    _cleanup_expired_sessions()
    while True:
        time.sleep(3600)
        _cleanup_expired_sessions()


def _run_background_checks():
    """Background thread to test MySQL connection and pre-warm ML evaluator."""
    try:
        from app.Services.Database.DatabaseManager import test_connection
        connected, msg = test_connection()
        if connected:
            logger.info(f"[Bootstrap] Database MySQL OK: {msg}")
            try:
                from app.Services.Database.UserSyncService import seed_default_admins_and_users
                seed_default_admins_and_users()
            except Exception as seed_err:
                logger.warning(f"[Bootstrap] UserSync default seeding warning: {seed_err}")
        else:
            logger.warning(f"[Bootstrap] Database MySQL Warning: {msg}")
    except Exception as e:
        logger.warning(f"[Bootstrap] Database check error: {e}")

    try:
        from app.Services.ML.XGBoostInferenceService import AlzheimersPredictor
        _ = AlzheimersPredictor()
        logger.info("[Bootstrap] XGBoost Inference Engine pre-warmed.")
    except Exception as e:
        logger.warning(f"[Bootstrap] ML pre-warm warning: {e}")


def create_app() -> Flask:
    """Create and configure the Flask application instance."""
    app = Flask(
        APP_NAME,
        static_folder=str(PUBLIC_DIR),
        template_folder=str(PUBLIC_DIR),
    )

    # App Secrets and Session Configuration
    app.secret_key = SECRET_KEY
    app.config.update(
        SESSION_TYPE=SESSION_TYPE,
        SESSION_FILE_DIR=str(SESSION_FILE_DIR),
        SESSION_PERMANENT=SESSION_PERMANENT,
        PERMANENT_SESSION_LIFETIME=PERMANENT_SESSION_LIFETIME,
        SESSION_COOKIE_NAME=SESSION_COOKIE_NAME,
        SESSION_COOKIE_HTTPONLY=SESSION_COOKIE_HTTPONLY,
        SESSION_COOKIE_SAMESITE=SESSION_COOKIE_SAMESITE,
        SESSION_COOKIE_SECURE=SESSION_COOKIE_SECURE,
    )

    # Enable CORS with restricted origins
    allowed_origins_str = os.getenv("ALLOWED_ORIGINS", "")
    if allowed_origins_str:
        allowed_origins = [o.strip() for o in allowed_origins_str.split(",") if o.strip()]
    else:
        # Default origins - add more in production
        allowed_origins = [
            "https://neura.ai",
            "https://app.neura.ai",
            "http://localhost:3000",
            "http://127.0.0.1:3000",
            "http://localhost:5173",
            "http://127.0.0.1:5173",
        ]
    
    CORS(app, 
         resources={r"/api/*": {"origins": allowed_origins}},
         supports_credentials=True,
         max_age=3600,
         methods=["GET", "POST", "PUT", "DELETE", "OPTIONS"],
         allow_headers=["Content-Type", "Authorization", "X-Admin-Token"]
    )

    # Initialize Session
    os.makedirs(SESSION_FILE_DIR, exist_ok=True)
    Session(app)

    # Register Routes
    from routes import register_routes
    register_routes(app)

    # Run non-blocking background initialization
    threading.Thread(target=_run_background_checks, daemon=True).start()
    threading.Thread(target=_session_cleanup_worker, daemon=True).start()

    logger.info(f"[Bootstrap] {APP_NAME} initialized successfully (Neura Clean Architecture).")
    return app
