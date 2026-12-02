"""
api/admin/admin_nakes.py
=========================
Admin Nakes Management routes:
  GET    /api/admin/nakes            — Daftar semua nakes terdaftar
  POST   /api/admin/nakes            — Tambah nakes baru (auto-generate ID & email @neura.ns.id)
  DELETE /api/admin/nakes/<nakes_id> — Hapus nakes berdasarkan ID
"""

import re
import time
import random
import secrets
import string
import json
from pathlib import Path
from flask import Blueprint, request, jsonify
from werkzeug.security import generate_password_hash
from app.Services.Logger.LoggerService import get_logger

try:
    from app.Services.Database.DatabaseManager import execute_query, execute_insert, execute_update
except Exception:
    execute_query = execute_insert = execute_update = None

logger = get_logger(__name__)

admin_nakes_bp = Blueprint("admin_nakes", __name__)

# -----------------------------------------------------------------------
# Database file path
# -----------------------------------------------------------------------
NAKES_DB_FILE = Path(__file__).resolve().parent.parent.parent / "datasets" / "nakes_directory.json"


def _read_nakes_json():
    if not NAKES_DB_FILE.exists():
        return []
    try:
        with open(NAKES_DB_FILE, "r", encoding="utf-8") as f:
            data = json.load(f)
            return data if isinstance(data, list) else []
    except Exception as e:
        logger.error(f"Gagal membaca nakes_directory.json: {e}")
        return []


def _load_nakes_db():
    """Baca data nakes dari database MySQL relasional jika aktif, fallback ke JSON."""
    json_items = _read_nakes_json()
    json_by_id = {it.get("id"): it for it in json_items if it.get("id")}
    json_by_email = {
        (it.get("nakes_email") or it.get("email") or "").lower(): it
        for it in json_items
        if (it.get("nakes_email") or it.get("email"))
    }

    if execute_query:
        try:
            rows = execute_query("SELECT * FROM nakes ORDER BY id DESC")
            if rows:
                merged = []
                for r in rows:
                    nid = r.get("nip") or f"NKS-{r['id']}"
                    n_email = (r.get("email") or "").lower()
                    # Do NOT expose password in this function - security risk
                    merged.append({
                        "id": nid,
                        "name": r["full_name"],
                        "profession": r["specialization"],
                        "str_number": r["str"],
                        "sip_number": r["sip"],
                        "institution": r["facility_name"],
                        "phone": r.get("phone_number", ""),
                        "nakes_email": r.get("email", ""),
                        "real_email": json_by_id.get(nid, {}).get("real_email") or json_by_email.get(n_email, {}).get("real_email") or r.get("email", ""),
                        "status": "Terverifikasi KKI" if r.get("status_validation") == "ACTIVE" else r.get("status_validation", "ACTIVE"),
                        "created_at": str(r.get("created_at", ""))
                    })
                return merged
        except Exception as e:
            logger.warning(f"MySQL query nakes fallback to JSON: {e}")

    # Filter out password fields from JSON fallback for security
    safe_items = []
    for item in json_items:
        safe_item = {k: v for k, v in item.items() if k not in ['password', 'password_hash']}
        safe_items.append(safe_item)
    return safe_items


def _save_nakes_db(data):
    """Simpan database nakes ke JSON. Kembalikan True jika berhasil."""
    try:
        NAKES_DB_FILE.parent.mkdir(parents=True, exist_ok=True)
        with open(NAKES_DB_FILE, "w", encoding="utf-8") as f:
            json.dump(data, f, indent=2, ensure_ascii=False)
        return True
    except Exception as e:
        logger.error(f"Gagal menyimpan nakes_directory.json: {e}")
        return False


# -----------------------------------------------------------------------
# Routes
# -----------------------------------------------------------------------

@admin_nakes_bp.route("/nakes", methods=["GET"])
def api_get_nakes():
    """Mengambil seluruh data tenaga kesehatan profesional terdaftar."""
    items = _load_nakes_db()
    # Filter out sensitive password fields from response
    safe_items = [{k: v for k, v in item.items() if k not in ['password', 'password_hash']} for item in items]
    return jsonify({"success": True, "data": safe_items, "total": len(safe_items)})


@admin_nakes_bp.route("/nakes", methods=["POST"])
def api_create_nakes():
    """
    Menambah data tenaga kesehatan profesional baru.
    Auto-generate ID (NKS-YYYY-NNN) dan email @neura.ns.id jika belum diisi.
    """
    body = request.get_json(silent=True) or {}

    name        = (body.get("name") or "").strip()
    profession  = (body.get("profession") or "Dokter Spesialis Neurologi (Sp.N)").strip()
    str_number  = (body.get("str_number") or "").strip()
    sip_number  = (body.get("sip_number") or "").strip()
    institution = (body.get("institution") or "").strip()
    phone       = (body.get("phone") or "").strip()
    real_email  = (body.get("real_email") or "").strip().lower()
    nakes_email = (body.get("nakes_email") or "").strip().lower()
    status      = (body.get("status") or "Terverifikasi KKI").strip()

    if not name:
        return jsonify({"success": False, "error": "Nama lengkap nakes beserta gelar wajib diisi."}), 400
    if not real_email or "@" not in real_email:
        return jsonify({"success": False, "error": "Email asli (pribadi) yang valid wajib diisi."}), 400

    # Auto-generate domain @neura.ns.id jika belum valid
    if not nakes_email or not nakes_email.endswith("@neura.ns.id"):
        username   = real_email.split("@")[0].strip()
        clean_user = re.sub(r"[^a-zA-Z0-9._-]", "", username) or "nakes"
        nakes_email = f"{clean_user}@neura.ns.id"

    items = _load_nakes_db()

    # Cek duplikasi email nakes
    for item in items:
        if item.get("nakes_email", "").lower() == nakes_email:
            return jsonify({"success": False, "error": f"Email nakes {nakes_email} sudah terdaftar."}), 400

    new_id    = f"NKS-{time.strftime('%Y')}-{len(items) + 1:03d}"
    
    # Generate secure random password instead of predictable pattern
    def _generate_secure_password(length=16):
        alphabet = string.ascii_letters + string.digits + "!@#$%&*?"
        return ''.join(secrets.choice(alphabet) for _ in range(length))
    
    password = (body.get("password") or "").strip() or _generate_secure_password(16)
    password_hash = generate_password_hash(password)

    record = {
        "id":          new_id,
        "name":        name,
        "profession":  profession,
        "str_number":  str_number or (
            f"{random.randint(10,99)}.{random.randint(1,9)}.{random.randint(1,9)}."
            f"{random.randint(100,999)}.{random.randint(1,9)}.{random.randint(20,26)}."
            f"{random.randint(100000,999999)}"
        ),
        "sip_number":  sip_number or f"503/SIP/{random.randint(100,999)}/Dinkes/{time.strftime('%Y')}",
        "institution": institution or "Fasilitas Kesehatan Mitra Neura",
        "phone":       phone,
        "real_email":  real_email,
        "nakes_email": nakes_email,
        "password":    password,  # Keep for backward compatibility, will be migrated to hash
        "password_hash": password_hash,  # Secure hashed password
        "status":      status,
        "created_at":  time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
    }

    items.insert(0, record)
    _save_nakes_db(items)

    # Simpan juga ke database MySQL jika server aktif
    if execute_insert:
        try:
            execute_insert(
                "INSERT INTO nakes (sip, str, nip, full_name, specialization, facility_name, phone_number, email, status_validation) "
                "VALUES (%s, %s, %s, %s, %s, %s, %s, %s, 'ACTIVE') "
                "ON DUPLICATE KEY UPDATE full_name=VALUES(full_name), facility_name=VALUES(facility_name)",
                (record["sip_number"], record["str_number"], record["id"], record["name"], record["profession"], record["institution"], record["phone"], record["nakes_email"])
            )
        except Exception as e:
            logger.warning(f"MySQL create nakes warning: {e}")

    return jsonify({
        "success": True,
        "message": "Data tenaga kesehatan profesional berhasil disimpan.",
        "data":    {k: v for k, v in record.items() if k not in ['password', 'password_hash']},
    }), 201


@admin_nakes_bp.route("/nakes/<nakes_id>", methods=["PUT", "PATCH"])
def api_update_nakes(nakes_id):
    """
    Memperbarui data tenaga kesehatan profesional oleh Administrator.
    Mendukung pengubahan nama, profesi, STR, SIP, faskes, email, kata sandi, dan status.
    """
    body = request.get_json(silent=True) or {}
    items = _load_nakes_db()
    matched = None
    for item in items:
        if item.get("id") == nakes_id:
            matched = item
            break

    if not matched:
        return jsonify({"success": False, "error": f"Data nakes {nakes_id} tidak ditemukan."}), 404

    # Update field yang diberikan
    fields = [
        "name", "profession", "str_number", "sip_number",
        "institution", "phone", "real_email", "nakes_email",
        "status", "bio"
    ]
    for key in fields:
        if key in body and body[key] is not None:
            val = str(body[key]).strip()
            if key in ["real_email", "nakes_email"]:
                val = val.lower()
            matched[key] = val
    
    # Note: Password updates should only be done via user's own /api/nakes/update-password
    # This prevents admins from bypassing password change policy

    matched["updated_at"] = time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime())
    _save_nakes_db(items)
    logger.info(f"[Admin Nakes] Nakes {nakes_id} ({matched.get('name')}) berhasil diperbarui oleh Admin.")

    # Return data without sensitive password info
    safe_matched = {k: v for k, v in matched.items() if k not in ['password', 'password_hash']}
    return jsonify({
        "success": True,
        "message": f"Data nakes {nakes_id} ({matched.get('name')}) berhasil diperbarui.",
        "data": safe_matched
    })


@admin_nakes_bp.route("/nakes/<nakes_id>", methods=["DELETE"])
def api_delete_nakes(nakes_id):
    """Menghapus data tenaga kesehatan berdasarkan ID."""
    items        = _load_nakes_db()
    original_len = len(items)
    items        = [it for it in items if it.get("id") != nakes_id]

    if len(items) == original_len:
        return jsonify({"success": False, "error": "Data nakes tidak ditemukan."}), 404

    _save_nakes_db(items)
    return jsonify({"success": True, "message": f"Data nakes {nakes_id} berhasil dihapus."})


# -----------------------------------------------------------------------
# Live QR Invite Link Controls (Admin)
# -----------------------------------------------------------------------

def _build_qr_url(live_id: str) -> str:
    from app.Services.NakesInviteService import resolve_public_base_url
    base = resolve_public_base_url(request.host_url)
    return f"{base}/welcome/nakes/qr-code?live={live_id}"


@admin_nakes_bp.route("/nakes-qr-link", methods=["GET"])
def api_get_nakes_qr_link():
    """Mengambil status Live URL QR registrasi Nakes untuk Admin Hub."""
    from app.Services.NakesInviteService import get_live_link_status
    status = get_live_link_status()
    return jsonify({
        "success": True,
        "data": {
            **status,
            "qr_url": _build_qr_url(status["live_id"]),
        },
    })


@admin_nakes_bp.route("/nakes-qr-link/generate", methods=["POST"])
def api_generate_nakes_qr_link():
    """Membuat Live URL QR baru (nks-res-...) dan merotasi kode undangan."""
    from app.Services.NakesInviteService import generate_new_live_link
    status = generate_new_live_link()
    return jsonify({
        "success": True,
        "message": "Live URL QR registrasi Nakes baru berhasil dibuat.",
        "data": {
            **status,
            "qr_url": _build_qr_url(status["live_id"]),
        },
    })


@admin_nakes_bp.route("/nakes-qr-link/toggle", methods=["POST"])
def api_toggle_nakes_qr_link():
    """Mengaktifkan atau menonaktifkan Live URL QR registrasi Nakes."""
    from app.Services.NakesInviteService import get_live_link_status, toggle_live_link
    body = request.get_json(silent=True) or {}
    if "active" in body:
        active = bool(body["active"])
    else:
        active = not bool(get_live_link_status().get("active"))
    status = toggle_live_link(active)
    state_label = "diaktifkan" if status["active"] else "dinonaktifkan"
    return jsonify({
        "success": True,
        "message": f"Tautan QR registrasi Nakes berhasil {state_label}.",
        "data": {
            **status,
            "qr_url": _build_qr_url(status["live_id"]),
        },
    })


@admin_nakes_bp.route("/nakes-qr-link/rotate-code", methods=["POST"])
def api_rotate_nakes_qr_code():
    """Memaksa rotasi kode unik undangan Nakes (3 menit TTL)."""
    from app.Services.NakesInviteService import rotate_invite_code, get_live_link_status
    code_info = rotate_invite_code()
    status = get_live_link_status()
    return jsonify({
        "success": True,
        "message": "Kode undangan Nakes berhasil dirotasi.",
        "data": {
            **code_info,
            "live_id": status["live_id"],
            "active": status["active"],
            "qr_url": _build_qr_url(status["live_id"]),
        },
    })


