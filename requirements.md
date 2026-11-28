# Web Security Hackathon 2026 — Requirements

## Components
1. **Vulnerable Employee Portal** (`Backend/portal` + `Frontend/portal`) — `http://127.0.0.1:5000`
2. **Penetration Testing Tool (SECURESCAN)** (`Backend/pentest-tool` + `Frontend/pentest-tool`) — `http://127.0.0.1:5001`
3. **Fixed Employee Portal** (`Backend/fixed-app` + `Frontend/portal` build) — `http://127.0.0.1:5000`

## Required Vulnerabilities & Remediations
- **V1**: SQL Injection → Parameterized SQL queries
- **V2**: Authentication Bypass → Proper password verification (`bcryptjs`)
- **V3**: Privilege Escalation → Server-side session role enforcement
- **V4**: IDOR → Object ownership & authorization checks
- **V5**: Reflected XSS → HTML escaping / safe output encoding
