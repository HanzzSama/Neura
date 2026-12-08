"""
app/Http/Controllers/Shared/support_routes.py
Endpoint pelaporan masalah pengguna (User Report) ke storage/app/reports/.
"""

import json
import os
import time
import uuid
from datetime import datetime
from flask import Blueprint, jsonify, request
from app.Services.Logger.LoggerService import get_logger

support_bp = Blueprint("support", __name__)
logger = get_logger("neura.support")

REPORTS_DIR = os.path.join("storage", "app", "reports")


@support_bp.route("/api/support/report", methods=["POST"])
def submit_user_report():
    """Simpan laporan masalah pengguna beserta lampiran gambar (opsional)."""
    try:
        data = request.get_json(silent=True) or {}
        category = str(data.get("category") or "Lainnya").strip()[:80]
        description = str(data.get("description") or "").strip()
        page_url = str(data.get("page_url") or "").strip()[:300]
        screenshot = data.get("screenshot") or ""

        if len(description) < 10:
            return jsonify({
                "success": False,
                "error": "Deskripsi permasalahan minimal 10 karakter."
            }), 400

        os.makedirs(REPORTS_DIR, exist_ok=True)
        ticket_id = f"NR-{datetime.now().strftime('%Y%m%d')}-{uuid.uuid4().hex[:6].upper()}"

        payload = {
            "ticket_id": ticket_id,
            "created_at": datetime.now().isoformat(),
            "timestamp": time.time(),
            "category": category,
            "description": description[:4000],
            "page_url": page_url,
            "user_agent": request.headers.get("User-Agent", "")[:300],
            "has_screenshot": bool(screenshot),
            "screenshot_data": screenshot[:2_000_000] if isinstance(screenshot, str) else "",
        }

        file_path = os.path.join(REPORTS_DIR, f"{ticket_id}.json")
        with open(file_path, "w", encoding="utf-8") as f:
            json.dump(payload, f, ensure_ascii=False, indent=2)

        # Kirim notifikasi real-time ke Admin
        try:
            from app.Services.Notification.NotificationService import push_notification
            push_notification(
                title=f"Laporan Masalah Baru ({ticket_id})",
                message=f"[{category}] {description[:120]}",
                target_role="admin",
                notif_type="warning",
                meta={"ticket_id": ticket_id, "category": category},
            )
        except Exception as notif_err:
            logger.warning(f"[UserReport] Gagal push notifikasi admin: {notif_err}")

        logger.info(f"[UserReport] Laporan baru diterima: {ticket_id} ({category})")
        return jsonify({"success": True, "ticket_id": ticket_id}), 201

    except Exception as e:
        logger.error(f"[UserReport] Gagal menyimpan laporan: {e}")
        return jsonify({"success": False, "error": "Gagal menyimpan laporan."}), 500


@support_bp.route("/api/support/reports", methods=["GET"])
def list_user_reports():
    """Ambil daftar laporan masalah pengguna untuk ditampilkan di Admin Hub."""
    try:
        if not os.path.isdir(REPORTS_DIR):
            return jsonify({"success": True, "reports": []})
        items = []
        for fname in os.listdir(REPORTS_DIR):
            if not fname.endswith(".json"):
                continue
            fpath = os.path.join(REPORTS_DIR, fname)
            try:
                with open(fpath, "r", encoding="utf-8") as f:
                    items.append(json.load(f))
            except Exception:
                pass
        items.sort(key=lambda x: x.get("timestamp", 0), reverse=True)
        return jsonify({"success": True, "reports": items})
    except Exception as e:
        logger.error(f"[UserReport] Gagal memuat daftar laporan: {e}")
        return jsonify({"success": False, "reports": [], "error": str(e)}), 500


FAQ_CUSTOM_FILE = os.path.join("storage", "app", "faq_custom.json")


@support_bp.route("/api/support/reports/<ticket_id>/reply", methods=["POST"])
def reply_user_report(ticket_id):
    """Balas laporan user dan opsional tambahkan ke daftar FAQ publik."""
    try:
        safe_id = "".join(c for c in ticket_id if c.isalnum() or c in ("-", "_"))
        fpath = os.path.join(REPORTS_DIR, f"{safe_id}.json")
        if not os.path.isfile(fpath):
            return jsonify({"success": False, "error": "Laporan tidak ditemukan."}), 404

        data = request.get_json(silent=True) or {}
        reply_text = str(data.get("reply_text") or "").strip()
        add_to_faq = bool(data.get("add_to_faq"))
        faq_question = str(data.get("faq_question") or "").strip()

        if len(reply_text) < 3:
            return jsonify({"success": False, "error": "Balasan minimal 3 karakter."}), 400

        with open(fpath, "r", encoding="utf-8") as f:
            rep = json.load(f)

        rep["admin_reply"] = reply_text
        rep["replied_at"] = datetime.now().isoformat()
        rep["status"] = "resolved"

        with open(fpath, "w", encoding="utf-8") as f:
            json.dump(rep, f, ensure_ascii=False, indent=2)

        if add_to_faq:
            os.makedirs(os.path.dirname(FAQ_CUSTOM_FILE), exist_ok=True)
            faq_list = []
            if os.path.isfile(FAQ_CUSTOM_FILE):
                try:
                    with open(FAQ_CUSTOM_FILE, "r", encoding="utf-8") as f:
                        faq_list = json.load(f) or []
                except Exception:
                    faq_list = []
            q_text = faq_question or rep.get("description", "")[:100]
            faq_list.insert(0, {
                "cat": "teknis",
                "catLabel": rep.get("category") or "Umum",
                "q": q_text,
                "a": reply_text,
                "detail": f"<p>{reply_text}</p>",
                "ticket_id": safe_id,
            })
            with open(FAQ_CUSTOM_FILE, "w", encoding="utf-8") as f:
                json.dump(faq_list, f, ensure_ascii=False, indent=2)

        logger.info(f"[UserReport] Balasan admin tersimpan untuk {safe_id} (add_to_faq={add_to_faq})")
        return jsonify({"success": True, "report": rep, "added_to_faq": add_to_faq})
    except Exception as e:
        logger.error(f"[UserReport] Gagal membalas laporan: {e}")
        return jsonify({"success": False, "error": str(e)}), 500


@support_bp.route("/api/support/faq-custom", methods=["GET"])
def get_custom_faq():
    """Ambil daftar FAQ tambahan yang dibuat dari balasan Admin."""
    try:
        if not os.path.isfile(FAQ_CUSTOM_FILE):
            return jsonify({"success": True, "items": []})
        with open(FAQ_CUSTOM_FILE, "r", encoding="utf-8") as f:
            items = json.load(f) or []
        return jsonify({"success": True, "items": items})
    except Exception:
        return jsonify({"success": True, "items": []})
