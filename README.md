# Build, Break & Secure — Web Security Hackathon 2026 (AI Context & Project Guide)

This repository is a local web security hackathon project (**Build, Break & Secure**) demonstrating the full security lifecycle:

**Build → Break → Detect → Remediate → Retest**

It consists of three interconnected local applications:
1. **Application A — Vulnerable Employee Portal** (`http://127.0.0.1:5000`)
2. **Application B — SECURESCAN Penetration Testing Tool** (`http://127.0.0.1:5001`, locked to `http://127.0.0.1:5000`)
3. **Application C — Fixed Employee Portal** (`http://127.0.0.1:5000`, never run simultaneously with Application A)

---

## 1. Strict Folder Separation Rule

All frontend code lives in `Frontend/` and all backend code lives in `Backend/`. Do not mix them.

```text
Visio Web dev/
├── Frontend/
│   ├── portal/                 # React + Vite + Tailwind Employee Portal UI (shared by A & C)
│   │   ├── src/api/portalApi.js
│   │   ├── src/components/Navbar.jsx
│   │   ├── src/pages/          # LoginPage, DashboardPage, ProfilePage, AdminPage, SearchPage
│   │   ├── vite.config.js      # Dev port 5173, proxies /api and /search -> 127.0.0.1:5000
│   │   └── package.json
│   └── pentest-tool/           # React + Vite + Tailwind SECURESCAN UI (for B)
│       ├── src/api/scannerApi.js
│       ├── src/components/     # StatusBadge, TestModuleRow, ComparisonTable
│       ├── src/pages/DashboardPage.jsx
│       ├── vite.config.js      # Dev port 5174, proxies /api -> 127.0.0.1:5001
│       └── package.json
├── Backend/
│   ├── portal/                 # [TODO] Vulnerable Express + SQLite backend (port 5000)
│   │   ├── routes/
│   │   ├── middleware/
│   │   └── database/
│   ├── fixed-app/              # [TODO] Fixed Express + SQLite backend (port 5000)
│   │   ├── routes/
│   │   ├── middleware/
│   │   └── database/
│   └── pentest-tool/           # [TODO] Express + Axios + tough-cookie scanner backend (port 5001)
│       ├── scanners/
│       ├── services/
│       └── routes/
├── evidence/
│   ├── before/                 # [TODO] Before-fix screenshots & raw outputs
│   ├── after/                  # [TODO] After-fix screenshots & raw outputs
│   └── reports/                # [TODO] Exported JSON & CSV reports
├── README.md
└── requirements.md
```

---

## 2. Technology Stack

| Layer | Technology | Notes |
| --- | --- | --- |
| Frontend Framework | React (`^18.3.1`) + React Router (`^7.1.1`) | |
| Frontend Build Tool | Vite (`^6.0.5`) | |
| Styling | Tailwind CSS v4 (`@tailwindcss/vite` `^4.0.0`) | Minimalist UI, zero gradients/slop |
| Icons | Lucide React (`^0.469.0`) | |
| Backend Runtime | Node.js (v24.19.0) + Express.js | Planned |
| Database | SQLite via `better-sqlite3` | Separate DB files for `portal` and `fixed-app` |
| Auth & Hashing | `express-session`, `bcryptjs` | `fixed-app` must use `bcryptjs` hashes |
| Scanner HTTP Client | `axios`, `tough-cookie`, `axios-cookiejar-support` | Independent cookie jar per test module |
| Reports | JSON and CSV | Served by `Backend/pentest-tool` |

---

## 3. Current Status (What Is Done vs. What Remains)

### Completed & Verified
- Strict `Frontend/`, `Backend/`, and `evidence/` directory structure created.
- `Frontend/portal`: Dependencies installed and UI implemented (`LoginPage`, `DashboardPage`, `ProfilePage`, `AdminPage`, `SearchPage`, `Navbar`, `portalApi.js`). Production build (`npm run build`) verified passing.
- `Frontend/pentest-tool`: Dependencies installed and **SECURESCAN** UI implemented (`DashboardPage`, `TestModuleRow`, `ComparisonTable`, `StatusBadge`, `scannerApi.js`). Production build (`npm run build`) verified passing.

### Remaining Work (Build in This Order)
1. **`Backend/portal` (Port `5000`)**: Express server, SQLite DB + seed, session auth, and the 5 deliberate vulnerabilities (V1–V5). Serve `Frontend/portal/dist` in production or use Vite dev server on `5173`.
2. **`Backend/pentest-tool` (Port `5001`)**: Express server, locked target `http://127.0.0.1:5000`, 5 independent scanner modules (`sqlInjection.js`, `authBypass.js`, `privilegeEscalation.js`, `idor.js`, `reflectedXss.js`) using separate `axios` + `tough-cookie` sessions, result store, and JSON/CSV export.
3. **Before-Fix Evidence**: Run SECURESCAN against `Backend/portal`, verify all 5 report `VULNERABLE`, save exports to `evidence/before/` and `evidence/reports/`.
4. **`Backend/fixed-app` (Port `5000`)**: Separate Express + SQLite backend with `bcryptjs` and all 5 vulnerabilities remediated while preserving legitimate user functionality. Reuses `Frontend/portal/dist`.
5. **After-Fix Verification**: Stop `Backend/portal`, start `Backend/fixed-app` on `5000`, re-run SECURESCAN, verify all 5 report `NOT VULNERABLE`, and save exports to `evidence/after/` and `evidence/reports/`.

---

## 4. Database & Seed Specification

SQLite table `users`:
- `id` (`INTEGER PRIMARY KEY`)
- `username` (`TEXT UNIQUE`)
- `password` (`TEXT`) — plaintext in `Backend/portal`, `bcryptjs` hash in `Backend/fixed-app`
- `role` (`TEXT`)
- `display_name` (`TEXT`)
- `email` (`TEXT`)

Seeded synthetic accounts (identical IDs in both DBs):
- `alice` / `Alice123` / `user` (profile marker: `PROFILE-ALICE-001`)
- `bob` / `Bob123` / `user` (profile marker: `PROFILE-BOB-002`)
- `admin` / `Admin123` / `admin`

Admin panel marker: `ADMIN_PANEL_ACCESS_GRANTED`

---

## 5. Required API Contracts (Must Match Frontend Clients)

### Employee Portal (`http://127.0.0.1:5000`)
- `GET /api/health`
- `POST /api/login` — `{ username, password }` (V1: SQL Injection in vulnerable app; parameterized query in fixed app)
- `POST /api/quick-login` — `{ username, role }` (V2: skips password check & V3: trusts client `role` in vulnerable app; disabled or strictly verified in fixed app)
- `GET /api/me` — returns current authenticated user `{ user: { id, username, role, display_name, email } }`
- `GET /api/dashboard` — returns `{ user }`
- `GET /api/admin` — returns `{ marker: "ADMIN_PANEL_ACCESS_GRANTED", message }` for admins (403 otherwise)
- `GET /api/profile/:id` — returns `{ profile: { id, username, role, display_name, email, marker } }` (V4: missing ownership check in vulnerable app; enforced in fixed app)
- `GET /search?q=` — returns HTML response (V5: unescaped reflection in vulnerable app; HTML-escaped in fixed app)
- `POST /api/logout`

### SECURESCAN (`http://127.0.0.1:5001`)
- `GET /api/health` — must return `{ ok: true, targetReachable: boolean }`
- `GET /api/tests` — returns `{ tests: [...] }`
- `POST /api/tests/:id/run` (`V1`–`V5`) — body `{ phase: "BEFORE_FIX" | "AFTER_FIX" }`, returns `{ result }`
- `POST /api/tests/run-all` — body `{ phase }`, returns `{ results: [...] }`
- `GET /api/results` — returns `{ results: [...] }`
- `GET /api/reports/json` — downloads JSON report
- `GET /api/reports/csv` — downloads CSV report

Standardized result object returned by every scanner module:
```json
{
  "testId": "V1",
  "name": "SQL Injection",
  "target": "/api/login",
  "method": "POST",
  "status": "VULNERABLE",
  "expected": "Invalid credentials rejected",
  "observed": "Unexpected authenticated identity",
  "evidence": "Actual observed HTTP response evidence",
  "timestamp": "2026-11-28T06:30:00.000Z",
  "phase": "BEFORE_FIX"
}
```
Allowed `status` values: `"VULNERABLE"`, `"NOT VULNERABLE"`, `"INCONCLUSIVE"`, `"ERROR"`.

---

## 6. Running the Frontends Now (Development)

```powershell
# Employee Portal UI (http://localhost:5173)
cd "Frontend/portal"
npm run dev

# SECURESCAN UI (http://localhost:5174)
cd "Frontend/pentest-tool"
npm run dev
```
