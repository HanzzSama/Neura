"""
api/user/user_session.py
========================
User session management endpoints:
  POST /api/user/session         — Sinkronisasi sesi login user (Firebase token / credential) ke server session & cookie
  GET  /api/user/session         — Cek status sesi login user saat ini
  POST /api/user/logout-session  — Hapus sesi login user di server
"""

from flask import Blueprint, request, jsonify
from app.Http.Controllers.Shared.session_middleware import (
    set_user_session,
    get_current_user,
    clear_session,
)
from app.Http.Controllers.Shared.firebase_routes import get_firebase_admin_auth
from app.Services.Logger.LoggerService import get_logger

logger = get_logger(__name__)

user_session_bp = Blueprint("user_session", __name__)


@user_session_bp.route("/session", methods=["POST"])
def api_set_user_session():
    """
    Menerima token autentikasi (Firebase ID Token atau info user),
    memverifikasi dengan Firebase Admin jika tersedia,
    dan menyimpan sesi pengguna ke dalam HTTPOnly cookie & server-side session.
    """
    body = request.get_json(silent=True) or {}
    id_token = body.get("idToken") or body.get("token") or ""
    uid = body.get("uid") or ""
    email = body.get("email") or ""
    name = body.get("displayName") or body.get("name") or ""
    avatar_url = body.get("photoURL") or body.get("avatar_url") or ""
    phone = body.get("phoneNumber") or body.get("phone") or ""
    req_role = body.get("role") or "User"
    password = body.get("password") or ""
    provider = body.get("provider") or ""

    # Jika Firebase Admin tersedia dan idToken diberikan, lakukan verifikasi kriptografis
    fb_auth = get_firebase_admin_auth()
    if fb_auth and id_token:
        try:
            decoded_token = fb_auth.verify_id_token(id_token)
            uid = decoded_token.get("uid", uid)
            email = decoded_token.get("email", email)
            name = decoded_token.get("name", name)
            avatar_url = decoded_token.get("picture", avatar_url)
            logger.info(f"[UserSession] Firebase ID token verified for uid={uid}")
        except Exception as e:
            logger.warning(f"[UserSession] Gagal verifikasi Firebase ID token: {e}. Fallback ke client-provided UID jika ada.")

    if not uid and not email:
        return jsonify({
            "success": False,
            "error": "Data autentikasi pengguna tidak valid."
        }), 400

    # Sinkronisasikan pengguna secara persisten ke database relasional MySQL (neura_db.users)
    final_role = req_role
    db_user_id = None
    try:
        from app.Services.Database.UserSyncService import sync_user_to_db
        sync_res = sync_user_to_db(
            email=email,
            full_name=name,
            role=req_role,
            password=password,
            avatar_url=avatar_url,
            phone=phone,
            provider=provider,
        )
        if sync_res.get("success"):
            final_role = sync_res.get("role", req_role)
            name = sync_res.get("full_name", name)
            db_user_id = sync_res.get("id")
            avatar_url = sync_res.get("avatar_url", avatar_url)
    except Exception as sync_err:
        logger.warning(f"[UserSession] Gagal sinkronisasi user ke MySQL: {sync_err}")

    set_user_session(
        uid=str(db_user_id) if db_user_id else (uid or email),
        email=email,
        name=name,
        role=final_role,
    )

    return jsonify({
        "success": True,
        "message": "Sesi pengguna berhasil dibuat dan tersimpan di database.",
        "user": {
            "id": db_user_id,
            "uid": uid or str(db_user_id),
            "email": email,
            "name": name,
            "displayName": name,
            "role": final_role,
            "avatar_url": avatar_url,
            "phone": phone,
        }
    })


@user_session_bp.route("/session", methods=["GET"])
def api_get_user_session():
    """Mengembalikan informasi sesi pengguna saat ini berdasarkan HTTPOnly cookie."""
    user = get_current_user()
    if user:
        return jsonify({
            "authenticated": True,
            "user": user,
        })
    return jsonify({
        "authenticated": False,
        "user": None,
    })


@user_session_bp.route("/logout-session", methods=["POST"])
def api_logout_user_session():
    """Menghapus sesi server-side dan membersihkan cookie."""
    clear_session()
    return jsonify({
        "success": True,
        "message": "Sesi pengguna telah diakhiri."
    })


@user_session_bp.route("/login-guard", methods=["POST"])
def api_user_login_guard():
    """Rate-limiter percobaan login password user (maks 5x gagal, kunci 5 menit)."""
    from app.Services.Security.AuthAttemptLimiter import AuthAttemptLimiter

    body = request.get_json(silent=True) or {}
    email = str(body.get("email") or "").strip().lower()
    action = str(body.get("action") or "check").strip().lower()
    client_ip = request.remote_addr or "unknown"

    if not email:
        return jsonify({"success": False, "error": "Email wajib diisi."}), 400

    from app.Services.Security.InputSanitizer import InputSanitizer
    safe_ok, safe_err = InputSanitizer.validate_auth_payload(body, ("email",))
    if not safe_ok:
        return jsonify({"success": False, "allowed": False, "error": safe_err}), 400

    if action == "reset":
        AuthAttemptLimiter.reset("user_login", email, client_ip)
        return jsonify({"success": True, "allowed": True, "remaining_attempts": AuthAttemptLimiter.MAX_ATTEMPTS})

    if action == "failure":
        rem, lock_sec = AuthAttemptLimiter.record_failure("user_login", email, client_ip)
        if rem <= 0:
            return jsonify({
                "success": False,
                "allowed": False,
                "remaining_attempts": 0,
                "retry_after": lock_sec,
                "error": f"Batas percobaan kata sandi habis (5/5). Silakan coba lagi dalam {lock_sec // 60} menit.",
            }), 429
        return jsonify({
            "success": True,
            "allowed": True,
            "remaining_attempts": rem,
            "error": f"Kata sandi salah. Sisa kesempatan: {rem} dari {AuthAttemptLimiter.MAX_ATTEMPTS} kali.",
        })

    allowed, rem, retry_after = AuthAttemptLimiter.check("user_login", email, client_ip)
    if not allowed:
        mins = max(1, (retry_after + 59) // 60)
        return jsonify({
            "success": False,
            "allowed": False,
            "remaining_attempts": 0,
            "retry_after": retry_after,
            "error": f"Terlalu banyak percobaan gagal (5/5). Silakan coba lagi dalam {mins} menit.",
        }), 429
    return jsonify({"success": True, "allowed": True, "remaining_attempts": rem})
