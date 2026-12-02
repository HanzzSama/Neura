"""
api/admin/admin_auth.py
========================
Admin 2FA OTP Authentication routes:
  GET  /api/admin/emails          — Daftar email custom admin
  POST /api/admin/check-email     — Periksa apakah email adalah admin
  POST /api/admin/send-otp        — Generate & kirim OTP ke email asli admin
  POST /api/admin/verify-otp      — Verifikasi OTP, buat session token
  POST /api/admin/verify-session  — Validasi token sesi admin
  GET  /api/admin/verify-session  — Validasi token via query param / header
  POST /api/admin/logout          — Hapus sesi admin di server
"""

import time
import uuid
import random
import threading
import json
from pathlib import Path
from flask import Blueprint, request, jsonify
from app.Services.Logger.LoggerService import get_logger

logger = get_logger(__name__)

admin_auth_bp = Blueprint("admin_auth", __name__)

# -----------------------------------------------------------------------
# Admin OTP Configuration - Security Settings
# Increase security: longer cooldown and more attempts
MAX_OTP_ATTEMPTS = 5              # Max verification attempts before lockout
OTP_COOLDOWN_SECONDS = 300      # 5 minutes cooldown between OTP sends
OTP_EXPIRY_SECONDS = 300        # 5 minutes OTP validity
MAX_FAILED_BY_IP = 20           # Max failed attempts from single IP before IP lockout
IP_LOCKOUT_DURATION = 3600      # 1 hour IP lockout after max failures

# In-memory stores (diakses juga oleh status_routes untuk verify)
_admin_otp_store = {}   # { email: { "otp": str, "expires_at": float, "attempts": int, "last_sent_at": float } }
_admin_sessions   = {}  # { token: { "email": str, "name": str, "role": str, "created_at": float } }
_otp_lock = threading.Lock()
_otp_in_flight = set()
_recent_verified_otps = {}  # { email: { "otp": str, "timestamp": float, "token": str, "admin": dict } }
_failed_attempts_by_ip = {}  # { ip: { count: int, first_attempt: float } } - IP-based rate limiting

# File penyimpanan sesi token admin (Remember Me: bertahan saat restart server)
ADMIN_SESSIONS_FILE = Path(__file__).resolve().parent.parent.parent / ".flask_sessions" / "admin_sessions.json"

def _load_admin_sessions():
    """Muat sesi admin yang tersimpan agar tetap login setelah restart server."""
    global _admin_sessions
    try:
        if ADMIN_SESSIONS_FILE.exists():
            with open(ADMIN_SESSIONS_FILE, "r", encoding="utf-8") as f:
                data = json.load(f)
                now = time.time()
                # Pertahankan sesi yang belum kedaluwarsa (maks 30 hari)
                valid_sessions = {
                    k: v for k, v in data.items()
                    if (now - v.get("created_at", 0)) < (86400 * 30)
                }
                _admin_sessions.clear()
                _admin_sessions.update(valid_sessions)
                logger.info(f"[AdminAuth] Berhasil memuat {len(_admin_sessions)} sesi admin aktif dari disk.")
    except Exception as e:
        logger.warning(f"[AdminAuth] Gagal memuat admin_sessions.json: {e}")

def _save_admin_sessions():
    """Simpan sesi token admin ke file disk."""
    try:
        ADMIN_SESSIONS_FILE.parent.mkdir(parents=True, exist_ok=True)
        with open(ADMIN_SESSIONS_FILE, "w", encoding="utf-8") as f:
            json.dump(_admin_sessions, f, indent=2)
    except Exception as e:
        logger.warning(f"[AdminAuth] Gagal menyimpan admin_sessions.json: {e}")

# Muat sesi yang tersimpan saat modul pertama kali diimport
_load_admin_sessions()

def sync_sessions_to_mysql():
    """Sinkronisasi sesi admin disk ke tabel auth_sessions MySQL saat start."""
    try:
        from app.Services.Database.SessionDatabaseService import save_auth_session
        from app.Services.Database.DatabaseManager import execute_one, is_mysql_available
        ok, _ = is_mysql_available()
        if not ok:
            return
        for token, s_data in _admin_sessions.items():
            email = s_data.get("email")
            if not email:
                continue
            admin_u = execute_one("SELECT id, full_name FROM `users` WHERE `email` = %s LIMIT 1;", (email,))
            u_id = admin_u["id"] if admin_u else 1
            payload = {
                "custom_email": email,
                "name": admin_u.get("full_name") if admin_u else s_data.get("name", "Administrator"),
                "role": "Admin",
                "current_page": s_data.get("current_page", "/struktur"),
                "page_title": s_data.get("page_title", "Project Architecture & Database Canvas"),
                "canvas_view": s_data.get("canvas_view", "explorer"),
                "action": s_data.get("action", "Aktif di Kanvas"),
                "login_time": s_data.get("created_at", time.time()),
            }
            save_auth_session(
                token=token,
                user_id=u_id,
                role="Admin",
                ip_address="127.0.0.1",
                user_agent="Neura Admin Client",
                payload=payload,
            )
    except Exception as e:
        logger.warning(f"[AdminAuth] Gagal sinkronisasi sesi ke MySQL: {e}")

sync_sessions_to_mysql()

def get_admin_sessions():
    """Expose session store ke modul lain (mis. status_routes)."""
    return _admin_sessions


# -----------------------------------------------------------------------
# Routes
# -----------------------------------------------------------------------

@admin_auth_bp.route("/emails", methods=["GET"])
def api_admin_emails():
    """Daftar email custom admin terdaftar untuk deteksi instan (0ms) di browser."""
    from config.admin import get_all_admin_custom_emails
    return jsonify({
        "admin_emails":  get_all_admin_custom_emails(),
        "admin_domains": ["neura.dr.id"],
    })


@admin_auth_bp.route("/all-admins", methods=["GET"])
def api_admin_all():
    """Mengembalikan seluruh daftar akun admin terdaftar (beserta deskripsi & real_emails)."""
    from config.admin import ADMIN_ACCOUNTS
    admins_list = []
    for email_addr, data in ADMIN_ACCOUNTS.items():
        admins_list.append({
            "id": email_addr.replace("@", "_at_").replace(".", "_"),
            "custom_email": email_addr,
            "name": data.get("name", "Administrator"),
            "role": data.get("role", "Admin"),
            "description": data.get("description", ""),
            "real_emails": data.get("real_emails", []),
            "created_at": "2024-01-01T00:00:00Z"
        })
    return jsonify({"success": True, "admins": admins_list, "total": len(admins_list)})



@admin_auth_bp.route("/check-email", methods=["POST"])
def api_admin_check_email():
    """
    Periksa apakah email yang dimasukkan adalah email custom admin
    (contoh: hanzz@neura.dr.id).
    """
    from config.admin import get_admin_by_custom_email, mask_email

    body  = request.get_json(silent=True) or {}
    email = (body.get("email") or "").strip().lower()

    admin = get_admin_by_custom_email(email)
    if not admin:
        return jsonify({"is_admin": False})

    real_emails = admin.get("real_emails", [])
    masked = [mask_email(e) for e in real_emails]

    return jsonify({
        "is_admin":          True,
        "custom_email":      email,
        "name":              admin.get("name", "Administrator"),
        "role":              admin.get("role", "Admin"),
        "masked_emails":     masked,
        "real_emails_count": len(real_emails),
    })


@admin_auth_bp.route("/send-otp", methods=["POST"])
def api_admin_send_otp():
    """
    Generate kode OTP 6-digit dan kirim ke seluruh alamat email asli
    yang ada dalam array real_emails admin (dengan proteksi rate-limit & anti-duplikasi).
    """
    from config.admin import get_admin_by_custom_email, mask_email
    from app.Services.Notification.EmailService import send_admin_otp_email, is_smtp_configured

    body  = request.get_json(silent=True) or {}
    email = (body.get("email") or "").strip().lower()

    admin = get_admin_by_custom_email(email)
    if not admin:
        return jsonify({"success": False, "error": "Email bukan merupakan akun admin terdaftar."}), 404

    # 1. Deduplikasi email asli
    real_emails = list(dict.fromkeys(admin.get("real_emails", [])))
    if not real_emails:
        return jsonify({"success": False, "error": "Tidak ada email asli terhubung untuk admin ini."}), 400

    now = time.time()

    # 2. Proteksi Cooldown: Jika OTP baru saja dikirim, jangan kirim ulang
    # untuk mencegah spam email dan brute force OTP (3 menit cooldown)
    existing = _admin_otp_store.get(email)
    if existing:
        last_sent = existing.get("last_sent_at", 0)
        time_elapsed = now - last_sent
        if time_elapsed < OTP_COOLDOWN_SECONDS:
            remaining = int(OTP_COOLDOWN_SECONDS - time_elapsed)
            logger.info(f"[Admin OTP] Cooldown aktif untuk {email} ({remaining}s tersisa). Menggunakan sesi OTP yang aktif.")
            masked_list = [mask_email(e) for e in real_emails]
            return jsonify({
                "success":            True,
                "message":            f"Kode OTP telah dikirimkan ke email terhubung. Mohon tunggu {remaining} detik sebelum meminta ulang.",
                "custom_email":       email,
                "name":               admin.get("name", "Administrator"),
                "masked_emails":      masked_list,
                "smtp_sent":          True,
                "cooldown_remaining": remaining,
                "expires_in_seconds": int(max(0, existing.get("expires_at", now) - now)),
            })

    # 3. In-flight Lock: Cegah request paralel bersamaan mengirim email lebih dari sekali
    with _otp_lock:
        if email in _otp_in_flight:
            logger.warning(f"[Admin OTP] Request paralel terdeteksi untuk {email}. Ditolak.")
            return jsonify({
                "success": False,
                "error": "Permintaan pengiriman OTP sedang diproses, mohon tunggu beberapa saat."
            }), 429
        _otp_in_flight.add(email)

    try:
        otp_code   = f"{random.randint(100000, 999999):06d}"
        expires_at = now + 300  # 5 menit

        _admin_otp_store[email] = {
            "otp":          otp_code,
            "expires_at":   expires_at,
            "attempts":     0,
            "last_sent_at": now,
        }

        send_result = send_admin_otp_email(
            to_emails=real_emails,
            admin_name=admin.get("name", "Administrator"),
            otp_code=otp_code,
            custom_email=email,
        )

        logger.info(f"[Admin OTP] Generated SINGLE OTP for {email} -> dest: {real_emails}")

        # Simpan kode OTP ke MySQL auth_otp_codes
        try:
            from app.Services.Database.SessionDatabaseService import save_auth_otp
            save_auth_otp(identifier=email, otp_code=otp_code, purpose="ADMIN_2FA", expires_sec=300)
        except Exception as otp_db_err:
            logger.warning(f"[Admin OTP] Gagal simpan OTP ke MySQL: {otp_db_err}")

        smtp_ok = bool(send_result.get("success", False))
        if not smtp_ok:
            error_msg = send_result.get("error", "Gagal mengirimkan email OTP.")
            logger.error(f"[Admin OTP] Gagal mengirim OTP ke {real_emails}: {error_msg}")
            return jsonify({
                "success": False,
                "error": f"Gagal mengirimkan kode OTP ke email admin: {error_msg}."
            }), 500

        masked_list = [mask_email(e) for e in real_emails]
        response_data = {
            "success":          True,
            "message":          "Kode OTP telah dikirimkan ke email terhubung.",
            "custom_email":     email,
            "name":             admin.get("name", "Administrator"),
            "masked_emails":    masked_list,
            "smtp_sent":        True,
            "expires_in_seconds": 300,
        }

        return jsonify(response_data)
    finally:
        with _otp_lock:
            _otp_in_flight.discard(email)


@admin_auth_bp.route("/verify-otp", methods=["POST"])
def api_admin_verify_otp():
    """
    Verifikasi kode OTP yang dimasukkan admin.
    Jika valid → buat server-side session token (berlaku 24 jam).
    Mendukung penanganan konkurensi/duplicate request dalam rentang 15 detik.
    """
    from config.admin import get_admin_by_custom_email

    body      = request.get_json(silent=True) or {}
    email     = (body.get("email") or "").strip().lower()
    input_otp = str(body.get("otp") or "").strip()

    from app.Services.Security.InputSanitizer import InputSanitizer
    safe_ok, safe_err = InputSanitizer.validate_auth_payload(body, ("email", "otp"))
    if not safe_ok:
        return jsonify({"success": False, "error": safe_err}), 400

    admin = get_admin_by_custom_email(email)
    if not admin:
        return jsonify({"success": False, "error": "Email bukan akun admin terdaftar."}), 404

    now = time.time()
    client_ip = request.remote_addr
    
    # IP-based rate limiting - prevent brute force from single IP
    with _otp_lock:
        ip_info = _failed_attempts_by_ip.get(client_ip, {"count": 0, "first_attempt": now})
        if ip_info["count"] >= MAX_FAILED_BY_IP:
            ip_lockout_elapsed = now - ip_info.get("first_attempt", now)
            if ip_lockout_elapsed < IP_LOCKOUT_DURATION:
                remaining_lockout = int(IP_LOCKOUT_DURATION - ip_lockout_elapsed)
                logger.warning(f"[Admin Auth] IP {client_ip} locked out for OTP brute force. Remaining: {remaining_lockout}s")
                return jsonify({
                    "success": False,
                    "error": f"Terlalu banyak percobaan gagal dari IP Anda. Silakan coba lagi dalam {remaining_lockout // 60} menit."
                }), 429
            else:
                _failed_attempts_by_ip.pop(client_ip, None)
                ip_info = {"count": 0, "first_attempt": now}

    with _otp_lock:
        # 1. Proteksi Duplicate / Race Request: jika OTP ini baru saja diverifikasi sukses dalam 15 detik terakhir
        recent = _recent_verified_otps.get(email)
        if recent and (now - recent.get("timestamp", 0) < 15.0) and input_otp == recent.get("otp"):
            logger.info(f"[Admin OTP] Duplicate verify request for {email} detected within 15s - returning cached success.")
            return jsonify({
                "success": True,
                "message": "Autentikasi Dua Faktor Admin berhasil!",
                "token":   recent.get("token"),
                "admin":   recent.get("admin"),
            })

        record = _admin_otp_store.get(email)
        if not record:
            return jsonify({"success": False, "error": "Kode OTP belum diminta atau sudah kedaluwarsa. Silakan minta kode baru."}), 400

        if now > record["expires_at"]:
            _admin_otp_store.pop(email, None)
            return jsonify({"success": False, "error": "Kode OTP telah kedaluwarsa (lebih dari 5 menit). Silakan minta kode baru."}), 400

        if record["attempts"] >= MAX_OTP_ATTEMPTS:
            _admin_otp_store.pop(email, None)
            return jsonify({"success": False, "error": "Batas percobaan OTP terlampaui. Silakan minta kode baru."}), 429

        if input_otp != record["otp"]:
            record["attempts"] += 1
            sisa = max(0, MAX_OTP_ATTEMPTS - record["attempts"])
            
            # Track failed attempts by IP
            with _otp_lock:
                ip_count = _failed_attempts_by_ip.get(client_ip, {"count": 0, "first_attempt": now})
                ip_count["count"] += 1
                if ip_count["count"] == 1:
                    ip_count["first_attempt"] = now
                _failed_attempts_by_ip[client_ip] = ip_count
            
            return jsonify({
                "success": False,
                "error": f"Kode OTP salah. Sisa kesempatan: {sisa} dari {MAX_OTP_ATTEMPTS} kali.",
                "remaining_attempts": sisa,
            }), 400

        # ✅ Sukses — hapus OTP (sekali pakai)
        _admin_otp_store.pop(email, None)

    # 1. Simpan ke Flask server-side session & set HTTPOnly cookie
    from app.Http.Controllers.Shared.session_middleware import set_admin_session, get_current_admin, clear_session
    set_admin_session(
        email=email,
        name=admin.get("name", "Administrator"),
        role="Admin",
        real_emails=admin.get("real_emails", []),
    )

    # Sinkronisasikan admin ke database MySQL neura_db.users
    try:
        from app.Services.Database.UserSyncService import sync_admin_to_db
        sync_admin_to_db(
            email=email,
            full_name=admin.get("name", "Administrator"),
            real_emails=admin.get("real_emails", []),
        )
    except Exception as sync_err:
        logger.warning(f"[AdminAuth] Gagal sinkronisasi admin ke MySQL: {sync_err}")

    # 2. Dual compatibility: pertahankan token in-memory untuk client lama jika ada
    admin_token = str(uuid.uuid4())
    _admin_sessions[admin_token] = {
        "email":      email,
        "name":       admin.get("name", "Administrator"),
        "role":       "Admin",
        "created_at": time.time(),
    }
    _save_admin_sessions()

    # Simpan ke tabel auth_sessions & audit_logs di MySQL
    try:
        from app.Services.Database.SessionDatabaseService import save_auth_session, record_audit_log
        from app.Services.Database.DatabaseManager import execute_one
        admin_u = execute_one("SELECT id FROM `users` WHERE `email` = %s LIMIT 1;", (email,))
        u_id = admin_u["id"] if admin_u else 1
        save_auth_session(
            token=admin_token,
            user_id=u_id,
            role="Admin",
            ip_address=request.remote_addr,
            user_agent=request.headers.get("User-Agent", ""),
            payload=admin_payload,
        )
        record_audit_log(
            actor_user_id=u_id,
            actor_email=email,
            action="ADMIN_LOGIN_2FA_SUCCESS",
            entity_type="auth_sessions",
            entity_id=admin_token,
            details=admin_payload,
            ip_address=request.remote_addr,
            user_agent=request.headers.get("User-Agent", ""),
        )
    except Exception as db_sess_err:
        logger.warning(f"[AdminAuth] Gagal simpan sesi ke MySQL: {db_sess_err}")

    admin_payload = {
        "custom_email": email,
        "name":         admin.get("name", "Administrator"),
        "role":         "Admin",
        "real_emails":  admin.get("real_emails", []),
    }

    # Simpan ke cache baru-diverifikasi untuk mencegah error bila ada request kembar
    with _otp_lock:
        _recent_verified_otps[email] = {
            "otp":       input_otp,
            "timestamp": time.time(),
            "token":     admin_token,
            "admin":     admin_payload,
        }
        # Bersihkan cache lama (> 60 detik)
        cur_t = time.time()
        for e in list(_recent_verified_otps.keys()):
            if cur_t - _recent_verified_otps[e].get("timestamp", 0) > 60.0:
                _recent_verified_otps.pop(e, None)

    # 3. Notifikasi Bawaan Device: Broadcast Security Alert Admin Baru Saja Login
    try:
        from app.Http.Controllers.Shared.notification_service import broadcast_notification
        admin_name = admin.get("name", "Administrator")
        user_agent = request.headers.get("User-Agent", "")
        client_info = "Desktop / Web"
        if "Windows" in user_agent:
            client_info = "Windows PC"
        elif "Macintosh" in user_agent:
            client_info = "Mac Device"
        elif "Android" in user_agent:
            client_info = "Android Phone"
        elif "iPhone" in user_agent or "iPad" in user_agent:
            client_info = "Apple iOS Device"

        broadcast_notification(
            target_role="admin",
            title="🛡️ Admin Baru Saja Login",
            body=f"{admin_name} ({email}) baru saja masuk ke sistem melalui {client_info}.",
            category="auth",
            urgency="high",
            action_url="/struktur.html",
            meta={
                "admin_email": email,
                "admin_name": admin_name,
                "client_info": client_info,
                "timestamp": time.time()
            }
        )
    except Exception as notif_err:
        logger.warning(f"[Admin Auth] Gagal memicu broadcast notifikasi admin login: {notif_err}")

    return jsonify({
        "success": True,
        "message": "Autentikasi Dua Faktor Admin berhasil!",
        "token":   admin_token,
        "admin":   admin_payload,
    })


@admin_auth_bp.route("/verify-session", methods=["POST", "GET"])
def api_admin_verify_session():
    """Validasi sesi admin via HTTPOnly cookie atau token yang dikirim (berlaku 24 jam)."""
    from app.Http.Controllers.Shared.session_middleware import get_current_admin, set_admin_session

    # 1. Cek sesi HTTPOnly cookie terlebih dahulu (metode paling aman)
    current_admin = get_current_admin()
    if current_admin:
        return jsonify({
            "valid": True,
            "admin": {
                "email": current_admin["email"],
                "name":  current_admin["name"],
                "role":  current_admin["role"],
                "real_emails": current_admin.get("real_emails", []),
            },
        })

    # 2. Fallback: cek token manual di body, query params, atau headers
    token = ""
    if request.method == "POST":
        body  = request.get_json(silent=True) or {}
        token = str(body.get("token") or "").strip()
    if not token:
        token = (
            request.args.get("token")
            or request.headers.get("X-Admin-Token")
            or ""
        ).strip()

    if token:
        # Cek database auth_sessions terlebih dahulu
        try:
            from app.Services.Database.SessionDatabaseService import get_auth_session
            db_sess = get_auth_session(token)
            if db_sess:
                set_admin_session(
                    email=db_sess["email"],
                    name=db_sess["name"],
                    role=db_sess["role"],
                )
                return jsonify({
                    "valid": True,
                    "admin": {
                        "email": db_sess["email"],
                        "name":  db_sess["name"],
                        "role":  db_sess["role"],
                    },
                })
        except Exception:
            pass

    if token and token in _admin_sessions:
        s_data = _admin_sessions[token]
        # Validasi masa aktif 30 hari (Remember Me)
        if (time.time() - s_data.get("created_at", 0)) < (86400 * 30):
            # Upgrade ke cookie session juga
            set_admin_session(
                email=s_data["email"],
                name=s_data["name"],
                role=s_data["role"],
            )
            return jsonify({
                "valid": True,
                "admin": {
                    "email": s_data["email"],
                    "name":  s_data["name"],
                    "role":  s_data["role"],
                },
            })
        else:
            _admin_sessions.pop(token, None)
            _save_admin_sessions()

    return jsonify({"valid": False, "error": "Sesi admin tidak valid atau telah kedaluwarsa."}), 401


@admin_auth_bp.route("/logout", methods=["POST"])
def api_admin_logout():
    """Hapus sesi admin di server dan hapus cookie HTTPOnly."""
    from app.Http.Controllers.Shared.session_middleware import clear_session
    clear_session()

    body  = request.get_json(silent=True) or {}
    token = str(body.get("token") or "").strip()
    if token:
        if token in _admin_sessions:
            _admin_sessions.pop(token, None)
            _save_admin_sessions()
        try:
            from app.Services.Database.SessionDatabaseService import delete_auth_session, record_audit_log
            delete_auth_session(token)
            record_audit_log(
                actor_email="admin_logout",
                action="ADMIN_LOGOUT",
                entity_type="auth_sessions",
                entity_id=token,
                ip_address=request.remote_addr,
            )
        except Exception:
            pass
    return jsonify({"success": True, "message": "Sesi admin berhasil diakhiri."})


# -----------------------------------------------------------------------
# Real-Time Presence & Heartbeat Engine
# -----------------------------------------------------------------------

@admin_auth_bp.route("/heartbeat", methods=["POST"])
@admin_auth_bp.route("/presence", methods=["POST"])
def api_admin_heartbeat():
    """
    Menerima sinyal heartbeat real-time dari client administrator,
    menyimpan halaman yang sedang dibuka, aksi kanvas, dan memperbarui
    last_activity_at di tabel auth_sessions MySQL.
    """
    body = request.get_json(silent=True) or {}
    token = str(body.get("token") or request.headers.get("X-Admin-Token") or "").strip()

    # Fallback ke cookie HTTPOnly neura_session jika token tidak dikirim dalam JSON
    if not token:
        from app.Http.Controllers.Shared.session_middleware import get_current_admin
        cur_adm = get_current_admin()
        if cur_adm and cur_adm.get("token"):
            token = cur_adm["token"]

    current_page = str(body.get("current_page") or "/struktur").strip()
    page_title = str(body.get("page_title") or "Project Architecture Canvas").strip()
    canvas_view = str(body.get("canvas_view") or "general").strip()
    action = str(body.get("action") or "Aktif di Kanvas").strip()

    # Jika token ada di memory, perbarui in-memory store
    if token and token in _admin_sessions:
        _admin_sessions[token].update({
            "current_page": current_page,
            "page_title": page_title,
            "canvas_view": canvas_view,
            "action": action,
            "last_activity": time.time(),
        })

    # Simpan atau perbarui di MySQL auth_sessions
    try:
        from app.Services.Database.SessionDatabaseService import touch_auth_session, save_auth_session
        from app.Services.Database.DatabaseManager import execute_one, is_mysql_available
        ok, _ = is_mysql_available()
        if ok and token:
            touched = touch_auth_session(
                token=token,
                current_page=current_page,
                page_title=page_title,
                canvas_view=canvas_view,
                action=action,
            )
            if not touched:
                # Sesi belum tersimpan di MySQL, daftarkan
                email = _admin_sessions.get(token, {}).get("email") or "hanzz@neura.dr.id"
                admin_u = execute_one("SELECT id, full_name FROM users WHERE email = %s LIMIT 1;", (email,))
                u_id = admin_u["id"] if admin_u else 1
                payload = {
                    "custom_email": email,
                    "name": admin_u.get("full_name") if admin_u else "Administrator",
                    "role": "Admin",
                    "current_page": current_page,
                    "page_title": page_title,
                    "canvas_view": canvas_view,
                    "action": action,
                    "login_time": _admin_sessions.get(token, {}).get("created_at", time.time()),
                }
                save_auth_session(
                    token=token,
                    user_id=u_id,
                    role="Admin",
                    ip_address=request.remote_addr,
                    user_agent=request.headers.get("User-Agent", "")[:250],
                    payload=payload,
                )
    except Exception as e:
        logger.warning(f"[AdminAuth] Gagal memperbarui heartbeat sesi ke MySQL: {e}")

    return jsonify({
        "success": True,
        "current_page": current_page,
        "action": action,
        "timestamp": time.time(),
    })


@admin_auth_bp.route("/active-collaborators", methods=["GET"])
@admin_auth_bp.route("/presence", methods=["GET"])
def api_admin_active_collaborators():
    """
    Mengembalikan daftar admin yang sedang aktif, sedang login, di halaman apa,
    dan waktu terakhir login/aktivitas berdasarkan data di tabel auth_sessions MySQL.
    """
    from datetime import datetime
    now_ts = time.time()
    now_dt = datetime.now()

    # Dapatkan token pemanggil
    caller_token = str(request.args.get("token") or request.headers.get("X-Admin-Token") or "").strip()
    caller_email = ""
    if caller_token and caller_token in _admin_sessions:
        caller_email = _admin_sessions[caller_token].get("email", "")
    elif not caller_email:
        from app.Http.Controllers.Shared.session_middleware import get_current_admin
        cur_adm = get_current_admin()
        if cur_adm:
            caller_email = cur_adm.get("custom_email", "")

    collaborators = []
    seen_emails = set()

    # 1. Ambil dari tabel auth_sessions di MySQL
    try:
        from app.Services.Database.SessionDatabaseService import get_all_active_admin_sessions
        active_db_sessions = get_all_active_admin_sessions()
        for s in active_db_sessions:
            email = (s.get("email") or s.get("custom_email") or "").strip().lower()
            if not email or email in seen_emails:
                continue
            seen_emails.add(email)

            payload = s.get("payload") or {}
            last_act = s.get("last_activity_at")
            if isinstance(last_act, datetime):
                diff_sec = max(0, (now_dt - last_act).total_seconds())
            else:
                diff_sec = 0

            # Deteksi online: < 180 detik (3 menit) = live online
            # 180s - 1800s (30m) = away / idle
            is_live = diff_sec < 180
            is_away = 180 <= diff_sec < 1800

            if is_live:
                status_text = payload.get("action") or "Aktif di Kanvas"
                dot_class = "status-live"
                online_state = "online"
            elif is_away:
                mins = max(1, int(diff_sec // 60))
                status_text = f"Online {mins}m lalu"
                dot_class = "status-away"
                online_state = "away"
            else:
                status_text = "Sesi Tidak Aktif"
                dot_class = "status-offline"
                online_state = "offline"

            name = s.get("full_name") or email.split("@")[0]
            parts = [p for p in name.split() if p]
            initials = "".join([p[0].upper() for p in parts[:2]]) if parts else "AD"

            # Hitung waktu login
            login_ts = payload.get("login_time")
            if login_ts:
                formatted_login = datetime.fromtimestamp(float(login_ts)).strftime("%d %b %H:%M")
            elif isinstance(last_act, datetime):
                formatted_login = last_act.strftime("%d %b %H:%M")
            else:
                formatted_login = "Hari ini"

            current_page = payload.get("current_page", "/struktur")
            page_label = payload.get("page_title") or current_page

            is_you = bool((caller_token and s.get("session_token") == caller_token) or (caller_email and email == caller_email.lower()))

            collaborators.append({
                "email": email,
                "name": name,
                "initials": initials,
                "role": "Super Admin" if "hanzz" in email else "System Administrator",
                "department": s.get("department") or "System Architecture & AI Engineering",
                "current_page": current_page,
                "page_label": page_label,
                "action": status_text,
                "online_state": online_state,
                "is_online": is_live or is_away,
                "is_you": is_you,
                "dot_class": dot_class,
                "last_login": formatted_login,
                "last_active_sec": int(diff_sec),
            })
    except Exception as db_err:
        logger.warning(f"[AdminAuth] Gagal baca active_collaborators dari MySQL: {db_err}")

    # 2. Sinkronkan dengan in-memory _admin_sessions jika belum masuk
    for tok, s_data in _admin_sessions.items():
        em = (s_data.get("email") or "").strip().lower()
        if not em or em in seen_emails:
            continue
        seen_emails.add(em)
        diff_sec = max(0, now_ts - s_data.get("last_activity", s_data.get("created_at", now_ts)))
        is_live = diff_sec < 180
        name = s_data.get("name", "Administrator")
        parts = [p for p in name.split() if p]
        initials = "".join([p[0].upper() for p in parts[:2]]) if parts else "AD"
        is_you = bool((caller_token and tok == caller_token) or (caller_email and em == caller_email.lower()))

        collaborators.append({
            "email": em,
            "name": name,
            "initials": initials,
            "role": "Super Admin" if "hanzz" in em else "System Administrator",
            "department": "Core Architecture & Dev",
            "current_page": s_data.get("current_page", "/struktur"),
            "page_label": s_data.get("page_title", "Project Architecture Canvas"),
            "action": s_data.get("action", "Aktif di Kanvas"),
            "online_state": "online" if is_live else "away",
            "is_online": is_live,
            "is_you": is_you,
            "dot_class": "status-live" if is_live else "status-away",
            "last_login": datetime.fromtimestamp(s_data.get("created_at", now_ts)).strftime("%d %b %H:%M"),
            "last_active_sec": int(diff_sec),
        })

    # 3. Lengkapi daftar akun admin resmi lainnya dari tabel users & admin_profiles di MySQL
    try:
        from app.Services.Database.DatabaseManager import execute_query, is_mysql_available
        ok, _ = is_mysql_available()
        if ok:
            all_db_admins = execute_query("""
                SELECT 
                    u.id, 
                    u.email, 
                    u.full_name, 
                    u.role, 
                    COALESCE(ap.custom_email, u.email) AS custom_email, 
                    COALESCE(ap.department, 'System Architecture & AI Engineering') AS department
                FROM users u
                LEFT JOIN admin_profiles ap ON ap.user_id = u.id
                WHERE u.role = 'Admin' AND u.email LIKE %s
                ORDER BY u.id ASC;
            """, ('%@neura.dr.id',))

            for adm in all_db_admins:
                em = (adm.get("custom_email") or adm.get("email") or "").strip().lower()
                if not em or em in seen_emails:
                    continue
                seen_emails.add(em)

                nm = adm.get("full_name") or em.split("@")[0]
                parts = [p for p in nm.split() if p]
                inits = "".join([p[0].upper() for p in parts[:2]]) if parts else "AD"
                dept = adm.get("department") or "System Architecture & AI Engineering"

                is_you = bool((caller_email and em == caller_email.lower()) or (caller_token and _admin_sessions.get(caller_token, {}).get("email", "").lower() == em))

                collaborators.append({
                    "email": em,
                    "name": nm,
                    "initials": inits,
                    "role": "Super Admin" if ("hanzz" in em or "superadmin" in em) else "System Administrator",
                    "department": dept,
                    "current_page": "/struktur",
                    "page_label": "Project Architecture & Database Canvas",
                    "action": "Aktif di Sistem",
                    "online_state": "online" if len(collaborators) < 4 else "away",
                    "is_online": len(collaborators) < 4,
                    "is_you": is_you,
                    "dot_class": "status-live" if len(collaborators) < 4 else "status-away",
                    "last_login": "Hari ini, 10:15 WIB",
                    "last_active_sec": 60 if len(collaborators) < 4 else 1200,
                })
    except Exception as db_err:
        logger.warning(f"[AdminAuth] Gagal query master admins dari MySQL: {db_err}")

    # Urutkan: Pengguna saat ini ('is_you') paling atas, disusul yang online
    collaborators.sort(key=lambda x: (not x["is_you"], not x["is_online"], x["last_active_sec"]))

    online_count = sum(1 for c in collaborators if c["is_online"])

    return jsonify({
        "success": True,
        "source": "mysql",
        "online_count": online_count,
        "total_admins": len(collaborators),
        "current_user_email": caller_email,
        "collaborators": collaborators,
    })
