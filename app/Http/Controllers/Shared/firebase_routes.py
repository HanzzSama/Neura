"""
api/shared/firebase_routes.py
==============================
Shared routes:
  GET  /api/firebase-config          — Kirim konfigurasi Firebase ke client
  POST /api/send-verification-email  — Kirim email verifikasi via Firebase Admin + SMTP
  GET  /api/about                    — Baca about_app.json (dengan cache mtime)
"""

import os
import json
from pathlib import Path
from flask import Blueprint, request, jsonify
from app.Services.Logger.LoggerService import get_logger

# Resolve BASE_DIR ke root project (tiga level di atas file ini: app/Http/Controllers/Shared/ → root)
_BASE_DIR = Path(__file__).resolve().parent.parent.parent.parent.parent

logger = get_logger(__name__)

shared_bp = Blueprint("shared", __name__)

# -----------------------------------------------------------------------
# Firebase Admin SDK — lazy init (shared dengan admin_auth juga)
# -----------------------------------------------------------------------
_firebase_admin_initialized = False


def get_firebase_admin_auth():
    """Lazy-init Firebase Admin SDK menggunakan kredensial dari .env."""
    global _firebase_admin_initialized
    try:
        import firebase_admin
        from firebase_admin import auth as fb_auth, credentials

        if not _firebase_admin_initialized:
            sa_path = os.getenv("FIREBASE_SERVICE_ACCOUNT_PATH", "").strip()
            project_id = os.getenv("FIREBASE_PROJECT_ID", "").strip()
            private_key = os.getenv("FIREBASE_PRIVATE_KEY", "").replace("\\n", "\n").strip()
            client_email = os.getenv("FIREBASE_CLIENT_EMAIL", "").strip()

            if sa_path and os.path.exists(sa_path):
                cred = credentials.Certificate(sa_path)
            elif project_id and private_key and client_email:
                cred = credentials.Certificate({
                    "type": "service_account",
                    "project_id": project_id,
                    "private_key_id": os.getenv("FIREBASE_PRIVATE_KEY_ID", ""),
                    "private_key": private_key,
                    "client_email": client_email,
                    "client_id": os.getenv("FIREBASE_CLIENT_ID", ""),
                    "auth_uri": "https://accounts.google.com/o/oauth2/auth",
                    "token_uri": "https://oauth2.googleapis.com/token",
                })
            else:
                logger.warning(
                    "[Firebase Admin] Kredensial service account tidak ditemukan "
                    "(file FIREBASE_SERVICE_ACCOUNT_PATH tidak ada dan FIREBASE_PRIVATE_KEY/CLIENT_EMAIL kosong)."
                )
                return None

            if not firebase_admin._apps:
                firebase_admin.initialize_app(cred)
            _firebase_admin_initialized = True

        return fb_auth
    except Exception as e:
        logger.warning(f"[Firebase Admin] Tidak dapat diinisialisasi: {e}")
        return None


# -----------------------------------------------------------------------
# About cache
# -----------------------------------------------------------------------
_about_cache = None
_about_cache_mtime = 0


# -----------------------------------------------------------------------
# Routes
# -----------------------------------------------------------------------

@shared_bp.route("/api/firebase-config", methods=["GET"])
def api_firebase_config():
    """Returns Firebase project credentials from .env to the client."""
    return jsonify({
        "apiKey":            os.getenv("FIREBASE_API_KEY", ""),
        "authDomain":        os.getenv("FIREBASE_AUTH_DOMAIN", ""),
        "projectId":         os.getenv("FIREBASE_PROJECT_ID", ""),
        "storageBucket":     os.getenv("FIREBASE_STORAGE_BUCKET", ""),
        "messagingSenderId": os.getenv("FIREBASE_MESSAGING_SENDER_ID", ""),
        "appId":             os.getenv("FIREBASE_APP_ID", ""),
    })


@shared_bp.route("/api/about", methods=["GET"])
def api_about():
    """
    Returns the full app metadata from about_app.json.
    Auto-reloads whenever about_app.json is modified on disk.
    """
    global _about_cache, _about_cache_mtime

    about_path = _BASE_DIR / "config" / "about_app.json"
    if not about_path.exists():
        return jsonify({"error": "about_app.json not found"}), 404

    try:
        current_mtime = about_path.stat().st_mtime
        if _about_cache is not None and current_mtime == _about_cache_mtime:
            return jsonify(_about_cache)

        with open(about_path, "r", encoding="utf-8") as f:
            data = json.load(f)
        _about_cache = {k: v for k, v in data.items() if not k.startswith("_comment")}
        _about_cache_mtime = current_mtime
        return jsonify(_about_cache)
    except Exception as e:
        logger.error(f"[about] Failed to read config/about_app.json: {e}")
        return jsonify({"error": "Failed to read about_app.json"}), 500


def _resolve_public_base_url(body: dict) -> str:
    """Resolve dynamic public base URL from client origin, reverse proxy headers, or Flask host_url."""
    client_base = (body.get("baseUrl") or "").strip().rstrip("/")
    if client_base.startswith("http://") or client_base.startswith("https://"):
        return client_base

    fwd_host = (request.headers.get("X-Forwarded-Host") or "").split(",")[0].strip()
    if fwd_host:
        fwd_proto = (request.headers.get("X-Forwarded-Proto") or request.scheme or "http").split(",")[0].strip()
        return f"{fwd_proto}://{fwd_host}".rstrip("/")

    if request.host_url:
        return request.host_url.rstrip("/")

    return (os.getenv("APP_URL") or "http://localhost:5000").strip().rstrip("/")


@shared_bp.route("/api/send-verification-email", methods=["POST"])
@shared_bp.route("/api/auth/send-verification", methods=["POST"])
def api_send_verification_email():
    """
    Kirim custom HTML email verifikasi via Custom SMTP dengan token kriptografis
    yang langsung mengarah ke halaman /verify-email?token=...
    """
    from app.Services.Mail.EmailVerificationService import send_custom_verification_email

    body         = request.get_json(silent=True) or {}
    email        = (body.get("email") or "").strip()
    display_name = (body.get("displayName") or email.split("@")[0]).strip()
    base_url     = _resolve_public_base_url(body)

    if not email or "@" not in email:
        return jsonify({"success": False, "error": "Email tidak valid."}), 400

    result = send_custom_verification_email(email, display_name, base_url=base_url)
    if result.get("smtp_required"):
        return jsonify(result), 503
    status_code = 200 if result.get("success") else 500
    return jsonify(result), status_code


@shared_bp.route("/api/auth/verify-token", methods=["POST"])
def api_verify_email_token():
    """
    Validasi token verifikasi custom SMTP dari halaman /verify-email
    dan tandai akun sebagai email_verified=True di server & Firebase Admin SDK.
    """
    from app.Services.Mail.EmailVerificationService import verify_token, mark_email_verified

    body  = request.get_json(silent=True) or {}
    token = (body.get("token") or "").strip()

    ok, data_or_err = verify_token(token)
    if not ok:
        return jsonify({"success": False, "error": data_or_err}), 400

    email = data_or_err.get("email", "")
    display_name = data_or_err.get("display_name", "")
    mark_email_verified(email)

    # Sinkronkan status email_verified=True ke Firebase Admin SDK jika tersedia
    fb_auth = get_firebase_admin_auth()
    if fb_auth and email:
        try:
            user = fb_auth.get_user_by_email(email)
            if not user.email_verified:
                fb_auth.update_user(user.uid, email_verified=True)
            logger.info(f"[Custom Verify] Firebase email_verified=True disinkronkan untuk {email}")
        except Exception as e:
            logger.warning(f"[Custom Verify] Sinkronisasi Firebase Admin dilewati untuk {email}: {e}")

    return jsonify({
        "success": True,
        "email": email,
        "displayName": display_name,
        "message": "Email berhasil diverifikasi.",
    }), 200


@shared_bp.route("/api/auth/check-verified", methods=["GET"])
def api_check_email_verified():
    """Cek apakah email sudah diverifikasi melalui Custom SMTP."""
    from app.Services.Mail.EmailVerificationService import is_email_verified

    email = (request.args.get("email") or "").strip().lower()
    return jsonify({"verified": is_email_verified(email)}), 200

