"""
app/Services/Security/AuthAttemptLimiter.py
=============================================
Thread-safe login / OTP attempt limiter to mitigate brute-force attacks.
"""

import threading
import time


class AuthAttemptLimiter:
    MAX_ATTEMPTS = 5
    LOCKOUT_SECONDS = 300  # 5 minutes

    _lock = threading.Lock()
    _records: dict[tuple[str, str, str], dict] = {}

    @classmethod
    def _key(cls, scope: str, identifier: str, client_ip: str) -> tuple[str, str, str]:
        return (
            str(scope or "auth").strip().lower(),
            str(identifier or "").strip().lower(),
            str(client_ip or "unknown").strip(),
        )

    @classmethod
    def check(cls, scope: str, identifier: str, client_ip: str) -> tuple[bool, int, int]:
        """Returns (allowed, remaining_attempts, retry_after_seconds)."""
        now = time.time()
        k = cls._key(scope, identifier, client_ip)
        with cls._lock:
            rec = cls._records.get(k)
            if not rec:
                return True, cls.MAX_ATTEMPTS, 0
            if rec.get("locked_until", 0) > now:
                retry_after = int(rec["locked_until"] - now) + 1
                return False, 0, retry_after
            if rec.get("locked_until", 0) and rec["locked_until"] <= now:
                cls._records.pop(k, None)
                return True, cls.MAX_ATTEMPTS, 0
            remaining = max(0, cls.MAX_ATTEMPTS - int(rec.get("count", 0)))
            return True, remaining, 0

    @classmethod
    def record_failure(cls, scope: str, identifier: str, client_ip: str) -> tuple[int, int]:
        """Records a failed attempt. Returns (remaining_attempts, retry_after_seconds)."""
        now = time.time()
        k = cls._key(scope, identifier, client_ip)
        with cls._lock:
            rec = cls._records.get(k) or {"count": 0, "locked_until": 0.0}
            rec["count"] = int(rec.get("count", 0)) + 1
            if rec["count"] >= cls.MAX_ATTEMPTS:
                rec["locked_until"] = now + cls.LOCKOUT_SECONDS
                cls._records[k] = rec
                return 0, cls.LOCKOUT_SECONDS
            cls._records[k] = rec
            return max(0, cls.MAX_ATTEMPTS - rec["count"]), 0

    @classmethod
    def reset(cls, scope: str, identifier: str, client_ip: str) -> None:
        k = cls._key(scope, identifier, client_ip)
        with cls._lock:
            cls._records.pop(k, None)
