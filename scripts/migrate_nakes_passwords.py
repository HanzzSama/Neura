#!/usr/bin/env python3
"""
Script Migrasi Password Nakes ke Hash
======================================
Menghasilkan password_hash dari password plaintext yang ada di nakes_directory.json.
Jalankan script ini setelah deploy untuk migrasi keamanan.

Usage:
    python scripts/migrate_nakes_passwords.py
"""

import json
import sys
import io
import os
from pathlib import Path
from werkzeug.security import generate_password_hash

# Ensure UTF-8 output for Windows
sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8')
sys.stderr = io.TextIOWrapper(sys.stderr.buffer, encoding='utf-8')

# File paths
DATABASE_DIR = Path(__file__).resolve().parent.parent / "database" / "datasets"
NAKES_DB_FILE = DATABASE_DIR / "nakes_directory.json"

def migrate_passwords(backup=True):
    """Migrasi password plaintext ke password_hash."""
    
    if not NAKES_DB_FILE.exists():
        print(f"❌ File tidak ditemukan: {NAKES_DB_FILE}")
        return False
    
    # Create backup
    if backup:
        backup_file = NAKES_DB_FILE.with_suffix(".json.backup")
        backup_file.write_text(NAKES_DB_FILE.read_text(encoding="utf-8"), encoding="utf-8")
        print(f"✅ Backup dibuat: {backup_file}")
    
    # Load data
    try:
        with open(NAKES_DB_FILE, "r", encoding="utf-8") as f:
            data = json.load(f)
    except Exception as e:
        print(f"❌ Gagal membaca file: {e}")
        return False
    
    migrated_count = 0
    for item in data:
        # Check if already has password_hash
        if "password_hash" in item and item["password_hash"]:
            print(f"ℹ️  {item.get('id', 'UNKNOWN')}: sudah memiliki password_hash")
            continue
        
        # Get plaintext password
        plaintext_pwd = item.get("password", "")
        if not plaintext_pwd:
            # Derive from ID if not set
            item_id = item.get("id", "NKS-2024-001")
            parts = item_id.split("-")
            plaintext_pwd = f"nks{''.join(parts[1:])}"
        
        # Generate hash
        password_hash = generate_password_hash(plaintext_pwd)
        item["password_hash"] = password_hash
        
        # Keep old password for backward compatibility during grace period
        # Consider removing after all users have logged in at least once
        print(f"✅ {item.get('id', 'UNKNOWN')}: password di-hash")
        migrated_count += 1
    
    # SECURITY: Remove plaintext passwords for maximum security
    # (Keep them only during transition period, then remove)
    passwords_removed = 0
    for item in data:
        if "password" in item and item.get("password_hash"):
            del item["password"]
            passwords_removed += 1
    if passwords_removed > 0:
        print(f"🔒 {passwords_removed} plaintext password dihapus untuk keamanan maksimal")
    
    # Save back
    with open(NAKES_DB_FILE, "w", encoding="utf-8") as f:
        json.dump(data, f, indent=2, ensure_ascii=False)
    
    print(f"\n📊 Migrasi selesai: {migrated_count} akun diproses")
    return True


def verify_migration():
    """Verifikasi bahwa semua akun memiliki password_hash."""
    if not NAKES_DB_FILE.exists():
        print(f"❌ File tidak ditemukan: {NAKES_DB_FILE}")
        return False
    
    with open(NAKES_DB_FILE, "r", encoding="utf-8") as f:
        data = json.load(f)
    
    missing_hash = []
    for item in data:
        if not item.get("password_hash"):
            missing_hash.append(item.get("id", "UNKNOWN"))
    
    if missing_hash:
        print(f"⚠️  Akun tanpa password_hash: {missing_hash}")
        return False
    
    print(f"✅ Semua {len(data)} akun memiliki password_hash")
    return True


if __name__ == "__main__":
    if len(sys.argv) > 1 and sys.argv[1] == "--verify":
        success = verify_migration()
    else:
        print("=" * 60)
        print("Migrasi Password Nakes ke Hash - Neura AI")
        print("=" * 60)
        success = migrate_passwords()
    
    sys.exit(0 if success else 1)