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

        logger.info(f"[UserReport] Laporan baru diterima: {ticket_id} ({category})")
        return jsonify({"success": True, "ticket_id": ticket_id}), 201

    except Exception as e:
        logger.error(f"[UserReport] Gagal menyimpan laporan: {e}")
        return jsonify({"success": False, "error": "Gagal menyimpan laporan."}), 500
