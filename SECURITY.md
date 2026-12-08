# Security Policy

## Supported Versions

Neura AI actively maintains and provides security updates for the following versions:

| Version | Supported          |
| ------- | ------------------ |
| 3.x     | :white_check_mark: |
| 2.x     | :x:                |
| < 2.0   | :x:                |

---

## Security Standards & Architecture Controls

Neura AI is designed with a **Defense-in-Depth** security posture aligned with international healthcare and software security standards:

- **Compliance Alignment:** **ISO/IEC 27001**, **HIPAA Safe Harbor (45 CFR §164.514)** de-identification principles, and **GDPR (EU 2016/679)** data protection standards.
- **Transport & Data Protection:** Enforces TLS in transit and **AES-256-GCM** encryption standards for sensitive clinical payloads.
- **Authentication & Access Control:**
  - Mandatory email verification before accessing the Patient Clinical Workspace (`/app`).
  - **Two-Factor Authentication (2FA OTP)** for Administrator accounts (`@neura.dr.id`) and Role-Based Access Control (**RBAC**) separating Patient, Nakes (`@neura.ns.id`), and Admin portals.
  - Automated **Rate Limiting** (5-minute lockout after 5 consecutive failed login attempts) to mitigate brute-force attacks.
- **Input & Session Hygiene:**
  - Centralized XSS and SQL Injection sanitization (`InputSanitizer`) across authentication and API endpoints.
  - Automatic server-side cleanup of expired session files in `storage/framework/sessions`.
- **Credential & Secret Management:**
  - Service account keys, SMTP credentials, and API keys are strictly isolated in `.env` and excluded from version control via `.gitignore` and GitHub Push Protection.

---

## Reporting a Vulnerability

If you discover a security vulnerability in Neura AI, please **do not** open a public GitHub issue. Instead, report it responsibly through one of the following private channels:

1. **Email:** Send a detailed report to **support@neura.ai** with the subject `[SECURITY] Vulnerability Report`.
2. **In-App Diagnostic Report:** Use the **FAQ → Laporkan Masalah** button inside the application and attach relevant screenshots or reproduction steps.

Please include:
- Description of the vulnerability and potential impact.
- Step-by-step reproduction instructions or proof-of-concept.
- Affected endpoints, files, or browser/OS environment.

---

## Response & Disclosure Timeline

- **Acknowledgment:** Within **48 hours** of receiving your report.
- **Triage & Assessment:** Within **3–5 business days**.
- **Patch & Coordinated Disclosure:** Critical vulnerabilities are prioritized for immediate remediation prior to any public disclosure.
