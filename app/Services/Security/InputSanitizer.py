"""
app/Services/Security/InputSanitizer.py
=======================================
Server-side input guard against XSS / script injection and SQL injection on auth forms.
"""

import re

_DANGEROUS_PATTERNS = [
    (re.compile(r"<\s*script\b|</\s*script\s*>", re.I), "Tag <script> tidak diizinkan."),
    (re.compile(r"javascript\s*:|on(error|load|click|mouseover)\s*=", re.I), "Atribut/skrip berbahaya tidak diizinkan."),
    (re.compile(r"<\s*(iframe|svg|object|embed)\b", re.I), "Tag HTML berbahaya tidak diizinkan."),
    (re.compile(r"(\bunion\b\s+\bselect\b|\bdrop\b\s+\btable\b|\bdelete\b\s+\bfrom\b|\binsert\b\s+\binto\b)", re.I), "Perintah SQL tidak diizinkan."),
    (re.compile(r"(['\"]\s*or\s+['\"]?\d+['\"]?\s*=\s*['\"]?\d+|--\s*$|;--|/\*|\*/)", re.I), "Pola injeksi SQL tidak diizinkan."),
]


class InputSanitizer:
    @classmethod
    def check_value(cls, value: str) -> tuple[bool, str]:
        text = str(value or "")
        for pattern, msg in _DANGEROUS_PATTERNS:
            if pattern.search(text):
                return False, msg
        return True, ""

    @classmethod
    def validate_auth_payload(cls, payload: dict, fields: tuple[str, ...] = ("email", "name", "displayName", "otp")) -> tuple[bool, str]:
        if not isinstance(payload, dict):
            return True, ""
        for field in fields:
            val = payload.get(field)
            if val is None:
                continue
            ok, msg = cls.check_value(str(val))
            if not ok:
                return False, f"Input '{field}' ditolak: {msg}"
        return True, ""
