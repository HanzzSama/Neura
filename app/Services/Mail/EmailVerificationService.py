"""
app/Services/Mail/EmailVerificationService.py
=============================================
Custom SMTP Email Verification Service for Neura AI.
Generates single-use cryptographic tokens (30-min TTL), sends branded
Warm Linen + Terracotta HTML emails, and verifies tokens without
depending on Firebase's default oobCode email template.
"""

import os
import json
import time
import hmac
import hashlib
import secrets
import logging
import smtplib
from pathlib import Path
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart
from urllib.parse import quote

logger = logging.getLogger(__name__)

PROJECT_ROOT = Path(__file__).resolve().parents[3]
TOKEN_DIR = PROJECT_ROOT / "storage" / "framework" / "sessions"
TOKEN_TTL_SECONDS = 1800  # 30 minutes


def _verified_path(email: str) -> Path:
    digest = hashlib.sha256(email.strip().lower().encode("utf-8")).hexdigest()[:32]
    return TOKEN_DIR / f"verified_{digest}.json"


def mark_email_verified(email: str) -> None:
    """Persistently mark an email as verified via Custom SMTP."""
    if not email:
        return
    TOKEN_DIR.mkdir(parents=True, exist_ok=True)
    _verified_path(email).write_text(
        json.dumps({"email": email.strip().lower(), "verified_at": time.time()}),
        encoding="utf-8",
    )


def is_email_verified(email: str) -> bool:
    """Check if an email has been verified via Custom SMTP."""
    if not email:
        return False
    return _verified_path(email).exists()


def _token_path(token: str) -> Path:
    digest = hashlib.sha256(token.encode("utf-8")).hexdigest()[:32]
    return TOKEN_DIR / f"verify_{digest}.json"


def create_verification_token(email: str, display_name: str = "") -> str:
    """Create and persist a single-use verification token for the given email."""
    TOKEN_DIR.mkdir(parents=True, exist_ok=True)
    token = secrets.token_urlsafe(32)
    payload = {
        "email": email.strip().lower(),
        "display_name": (display_name or email.split("@")[0]).strip(),
        "created_at": time.time(),
        "expires_at": time.time() + TOKEN_TTL_SECONDS,
    }
    _token_path(token).write_text(json.dumps(payload), encoding="utf-8")
    return token


def verify_token(token: str) -> tuple[bool, dict | str]:
    """Validate and consume a verification token. Returns (ok, payload_or_error)."""
    if not token or len(token) < 16:
        return False, "Token verifikasi tidak valid."

    path = _token_path(token)
    if not path.exists():
        return False, "Token verifikasi tidak ditemukan atau sudah digunakan."

    try:
        data = json.loads(path.read_text(encoding="utf-8"))
    except Exception:
        return False, "Data token verifikasi rusak."

    if time.time() > float(data.get("expires_at", 0)):
        try:
            path.unlink(missing_ok=True)
        except Exception:
            pass
        return False, "Token verifikasi telah kedaluwarsa (lebih dari 30 menit)."

    # Consume token (single-use)
    try:
        path.unlink(missing_ok=True)
    except Exception:
        pass

    return True, data


def build_verification_email_html(display_name: str, verify_link: str) -> str:
    """Build branded Neura AI Warm Linen + Terracotta HTML verification email."""
    safe_name = (display_name or "Pengguna Neura").replace("<", "&lt;").replace(">", "&gt;")
    return f"""<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Verifikasi Email — Neura AI</title>
</head>
<body style="margin:0;padding:0;background-color:#FAF9F5;font-family:'Inter',-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#1F1E1D;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#FAF9F5;padding:40px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:560px;background-color:#FFFFFF;border:1px solid #EAE6DC;border-radius:20px;overflow:hidden;box-shadow:0 8px 30px rgba(0,0,0,0.05);">
          <!-- Header -->
          <tr>
            <td style="padding:32px 36px 20px;border-bottom:1px solid #F2EFE9;">
              <div style="display:inline-block;padding:6px 12px;background-color:#FBF2EE;border:1px solid #F3D9CE;border-radius:999px;font-size:12px;font-weight:600;color:#D97757;letter-spacing:0.04em;">
                NEURA AI • KLINIS
              </div>
              <h1 style="margin:16px 0 6px;font-family:Georgia,'Times New Roman',serif;font-size:26px;font-weight:600;color:#1F1E1D;line-height:1.25;">
                Verifikasi Alamat Email Anda
              </h1>
              <p style="margin:0;font-size:14px;color:#63615A;line-height:1.5;">
                Langkah terakhir untuk mengaktifkan Workspace Klinis &amp; 32 Biomarker Neura AI.
              </p>
            </td>
          </tr>
          <!-- Body -->
          <tr>
            <td style="padding:28px 36px;">
              <p style="margin:0 0 16px;font-size:15px;line-height:1.65;color:#1F1E1D;">
                Halo <strong>{safe_name}</strong>,
              </p>
              <p style="margin:0 0 24px;font-size:15px;line-height:1.65;color:#63615A;">
                Terima kasih telah mendaftar di <strong>Neura AI</strong>. Klik tombol di bawah ini untuk memverifikasi alamat email Anda dan membuka akses penuh ke platform:
              </p>
              <table role="presentation" cellspacing="0" cellpadding="0" style="margin:0 0 24px;">
                <tr>
                  <td align="center" style="border-radius:12px;background-color:#D97757;">
                    <a href="{verify_link}" target="_blank" style="display:inline-block;padding:14px 28px;font-size:15px;font-weight:600;color:#FFFFFF;text-decoration:none;border-radius:12px;">
                      Verifikasi Akun Neura AI
                    </a>
                  </td>
                </tr>
              </table>
              <p style="margin:0 0 12px;font-size:13px;color:#63615A;line-height:1.6;">
                Tautan ini berlaku selama <strong>30 menit</strong> dan hanya dapat digunakan satu kali. Jika tombol di atas tidak berfungsi, salin dan tempel URL berikut ke browser Anda:
              </p>
              <p style="margin:0;padding:12px 14px;background-color:#FAF9F5;border:1px solid #EAE6DC;border-radius:10px;font-size:12px;color:#63615A;word-break:break-all;font-family:monospace;">
                {verify_link}
              </p>
            </td>
          </tr>
          <!-- Footer -->
          <tr>
            <td style="padding:20px 36px;background-color:#FAF9F5;border-top:1px solid #EAE6DC;font-size:12px;color:#9B9890;line-height:1.5;">
              Jika Anda tidak merasa mendaftar di Neura AI, abaikan email ini.<br />
              &copy; 2026 Neura Health AI Team — Deteksi Dini Alzheimer.
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>"""


def send_custom_verification_email(email: str, display_name: str, base_url: str = "http://localhost:5000") -> dict:
    """Create a token and send the branded HTML verification email via Gmail/Custom SMTP."""
    smtp_email = (os.getenv("SMTP_EMAIL") or "").strip()
    smtp_password = (os.getenv("SMTP_PASSWORD") or "").strip()
    smtp_host = (os.getenv("SMTP_HOST") or "smtp.gmail.com").strip()
    smtp_port = int(os.getenv("SMTP_PORT") or 587)

    if not smtp_email or not smtp_password:
        return {
            "success": False,
            "error": "SMTP belum dikonfigurasi. Isi SMTP_EMAIL dan SMTP_PASSWORD di .env",
            "smtp_required": True,
        }

    token = create_verification_token(email, display_name)
    clean_base = base_url.rstrip("/")
    verify_link = f"{clean_base}/verify-email?token={quote(token)}&email={quote(email)}"

    msg = MIMEMultipart("alternative")
    msg["Subject"] = "Verifikasi Email Akun Neura AI Anda"
    msg["From"] = f"Neura AI <{smtp_email}>"
    msg["To"] = email

    text_body = (
        f"Halo {display_name or email},\n\n"
        f"Silakan verifikasi akun Neura AI Anda dengan membuka tautan berikut (berlaku 30 menit):\n"
        f"{verify_link}\n\n"
        f"Jika Anda tidak merasa mendaftar, abaikan email ini."
    )
    html_body = build_verification_email_html(display_name, verify_link)

    msg.attach(MIMEText(text_body, "plain", "utf-8"))
    msg.attach(MIMEText(html_body, "html", "utf-8"))

    def _send_via_starttls():
        with smtplib.SMTP(smtp_host, smtp_port, timeout=15) as server:
            server.ehlo()
            server.starttls()
            server.ehlo()
            server.login(smtp_email, smtp_password)
            server.sendmail(smtp_email, [email], msg.as_string())

    def _send_via_ssl():
        ssl_port = 465 if smtp_port == 587 else smtp_port
        with smtplib.SMTP_SSL(smtp_host, ssl_port, timeout=15) as server:
            server.ehlo()
            server.login(smtp_email, smtp_password)
            server.sendmail(smtp_email, [email], msg.as_string())

    try:
        if smtp_port == 465:
            _send_via_ssl()
        else:
            try:
                _send_via_starttls()
            except smtplib.SMTPServerDisconnected:
                logger.warning(f"[Custom SMTP] STARTTLS port {smtp_port} terputus, mencoba ulang via SMTP_SSL port 465...")
                _send_via_ssl()
        logger.info(f"[Custom SMTP] Email verifikasi terkirim ke {email}")
        return {"success": True, "message": f"Email verifikasi telah dikirim ke {email}."}
    except Exception as e:
        logger.error(f"[Custom SMTP] Gagal mengirim email ke {email}: {e}")
        return {"success": False, "error": f"Gagal mengirim email SMTP: {e}"}
