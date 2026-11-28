# Build, Break & Secure — Employee Portal + SECURESCAN

A local web-application security exercise demonstrating the full lifecycle:

**Build -> Break -> Detect -> Remediate -> Retest**

Three applications are included:

| App | Role | Address |
| --- | --- | --- |
| `Backend/portal` | Intentionally vulnerable employee portal | `http://127.0.0.1:5000` |
| `Backend/fixed-app` | Remediated employee portal (same API contract) | `http://127.0.0.1:5000` |
| `Backend/pentest-tool` | **SECURESCAN** penetration testing tool | `http://127.0.0.1:5001` |

The two portals never run at the same time: both bind port 5000. The scanner
stays on port 5001 and its target is hard-coded to `http://127.0.0.1:5000`.

---

## 1. Technology

| Layer | Technology |
| --- | --- |
| Frontend | React 18 + Vite 6 + Tailwind CSS 4 (`Frontend/portal`, `Frontend/pentest-tool`) |
| Backend | Node.js 24 + Express 4 |
| Database | SQLite — `node:sqlite` in the vulnerable portal, `better-sqlite3` in the fixed app |
| Sessions | `express-session` |
| Password hashing | `bcryptjs` (fixed app only) |
| Scanner HTTP | `axios`, `tough-cookie`, `axios-cookiejar-support` |
| Reports | JSON and CSV exports |

Node.js **24 or newer** is required (the vulnerable portal uses the built-in
`node:sqlite` module). There is no `requirements.txt`: this is a Node project, so
dependencies are declared in each `package.json` with lockfiles committed.

---

## 2. Folder layout

```text
Backend/
  portal/            vulnerable Express + SQLite backend (port 5000)
    database/        db.js, seed.js, portal.db (generated)
    middleware/      auth.js (session-only authorization)
    routes/          auth, admin, user
    server.js
  fixed-app/         remediated Express + SQLite backend (port 5000)
    database/        db.js, seed.js, fixed.db (generated)
    middleware/      auth.js (DB-backed role lookup)
    routes/          auth, admin, user, search
    server.js
    tests/           regression.mjs (25 legitimate-use checks)
  pentest-tool/      SECURESCAN backend (port 5001)
    scanners/        V1-V5 modules
    services/        httpClient.js, reportService.js
    routes/          scanner.routes.js
    server.js
Frontend/
  portal/            shared React UI for both portals (dev 5173)
  pentest-tool/      SECURESCAN UI (dev 5174)
evidence/
  before/            before-fix scanner exports
  after/             after-fix exports + regression log
  reports/           copies of the JSON/CSV reports
  vulnerabilities.md per-vulnerability evidence records
  capture.mjs        evidence capture helper
```

---

## 3. Setup

Install dependencies once per backend and frontend:

```powershell
cd Backend/portal;      npm install
cd Backend/fixed-app;   npm install
cd Backend/pentest-tool; npm install
cd Frontend/portal;     npm install
cd Frontend/pentest-tool; npm install
```

The portals serve the production build in `Frontend/portal/dist`. Rebuild it
after changing the shared UI:

```powershell
cd Frontend/portal
npm run build
```

> Note on `better-sqlite3`: version 13.x ships prebuilt binaries for Node 24.
> If `npm install` ever falls back to `node-gyp` and fails, delete
> `node_modules` and `package-lock.json` in `Backend/fixed-app`, then reinstall.

---

## 4. Seed / reset

Each backend has its own database and a repeatable seed script. Passwords are
stored in plaintext in the vulnerable portal (deliberately) and as bcrypt hashes
in the fixed app.

```powershell
cd Backend/portal;    npm run seed     # creates/refreshes database/portal.db
cd Backend/fixed-app; npm run seed     # creates/refreshes database/fixed.db
```

The server also seeds on startup, so a fresh clone starts with known accounts.

---

## 5. Run commands

Run **one portal at a time** on port 5000, plus the scanner on 5001.

```powershell
# Terminal 1 - vulnerable portal
cd Backend/portal
npm start

# Terminal 2 - scanner
cd Backend/pentest-tool
npm start
```

To test the fixed version, stop the vulnerable portal (`Ctrl+C`) and start:

```powershell
cd Backend/fixed-app
npm start
```

Optional dev servers (hot reload):

```powershell
cd Frontend/portal;      npm run dev   # http://localhost:5173 -> proxies /api to :5000
cd Frontend/pentest-tool; npm run dev   # http://localhost:5174 -> proxies /api to :5001
```

Or use the built tool directly at `http://127.0.0.1:5001`.

---

## 6. Dummy accounts

All accounts are fictional and local to this exercise.

| Username | Password | Role | Profile marker |
| --- | --- | --- | --- |
| alice | `Alice123` | user | `PROFILE-ALICE-001` |
| bob | `Bob123` | user | `PROFILE-BOB-002` |
| admin | `Admin123` | admin | — |

Admin panel marker: `ADMIN_PANEL_ACCESS_GRANTED`.

---

## 7. Test inputs used by the scanner

| ID | Vulnerability | Route | Input |
| --- | --- | --- | --- |
| V1 | SQL Injection | `POST /api/login` | `username = alice' --`, `password = definitely-not-the-password` |
| V2 | Authentication Bypass | `POST /api/quick-login` | `{"username":"alice"}` (no password) |
| V3 | Privilege Escalation | `GET /api/admin` | log in as alice normally, then `?role=admin` |
| V4 | IDOR | `GET /api/profile/:id` | log in as alice (id 1), request `/api/profile/2` |
| V5 | Reflected XSS | `GET /search?q=` | `<b id="securescan-xss-probe">SECURESCAN-XSS-PROBE</b>` |

Results use the labels `VULNERABLE`, `NOT VULNERABLE`, `INCONCLUSIVE`, `ERROR`.
Findings are confirmed against server state (session identity, seeded markers,
response body), never a bare HTTP status code.

The inputs above are the defaults. Each module's detail page under `/modules/:id`
also lets you override the fields that check needs (username, password, role,
profile ID, search marker). Values are string-only, length-capped and whitelisted;
the target URL is not configurable.

---

## 8. SECURESCAN API

All under port 5001:

| Method | Path | Purpose |
| --- | --- | --- |
| GET | `/api/health` | `{ ok, targetReachable }` |
| GET | `/api/tests` | metadata for V1-V5 |
| POST | `/api/tests/:id/run` | run one test, body `{ phase }` |
| POST | `/api/tests/run-all` | run all five, body `{ phase }` |
| GET | `/api/results` | recorded results, newest first |
| GET | `/api/reports/json` | download JSON report |
| GET | `/api/reports/csv` | download CSV report |

`phase` is `BEFORE_FIX` or `AFTER_FIX`. Every scanner module uses its own cookie
jar, a short timeout, no redirect following and a small, fixed request count.

---

## 9. Reproducing the evidence

```powershell
# 1. Vulnerable portal on :5000 and scanner on :5001
node evidence/capture.mjs BEFORE_FIX evidence/before

# 2. Stop the vulnerable portal, start Backend/fixed-app on :5000
node evidence/capture.mjs AFTER_FIX evidence/after

# 3. Legitimate-use regression on the fixed app
cd Backend/fixed-app
node tests/regression.mjs
```

`evidence/vulnerabilities.md` maps each finding to its route, input, observed
result, remediation (file/function and control) and after-fix regression check.

Keep the scanner process alive between the two captures if you want the UI's
before/after comparison table to show both phases; its result store is in memory.

---

## 10. What was fixed

| ID | Root cause in `Backend/portal` | Fix in `Backend/fixed-app` |
| --- | --- | --- |
| V1 | Login builds SQL by concatenation | Parameterized lookup + `bcrypt.compare`; generic error |
| V2 | `quick-login` never checks a password | Requires username **and** bcrypt-verified password |
| V3 | Admin route trusts `?role=` | Role re-read from SQLite every request (`loadSessionUser` + `requireAdmin`) |
| V4 | Profile route has no ownership check | Owner or database-confirmed admin only, otherwise 403 |
| V5 | Search interpolates `q` into HTML | `escapeHtml()` on the query and all rendered values; `nosniff` + CSP |

Additional hardening: session id rotation on login, session secret read from
`SESSION_SECRET` when set, session stores only the user id, and the scanner does
not follow redirects.

Routes from the brief (`POST /login`, `POST /quick-login`, `POST /logout`,
`GET /dashboard`, `GET /admin`, `GET /profile/:id`, `GET /search`) all work; the
JSON API mirrors them under `/api`.

---

## 11. Known limitations

- Sessions use Express's in-memory store; restarting a portal logs everyone out.
- Plain HTTP on loopback, so the session cookie is not marked `Secure`.
- SQLite files (`*.db`) are generated locally and excluded from the submission ZIP.
- Scanner payloads are fixed, not user-supplied, to keep the request set bounded;
  the UI reports the exact input used for every run.
- Only the five required vulnerability classes are assessed. Passing them does not
  mean the portal is production-secure.

---

## 12. Packaging a submission

```powershell
node scripts/package-submission.mjs <TeamID>
```

Produces `submission/<TeamID>_WebSecurity.zip` containing `vulnerable_app/`,
`fixed_app/`, `pentest_tool/`, `evidence/` and `README.md`. Dependencies and
generated databases are excluded; run `npm install` in each app after extracting.

Inside the archive each app keeps the repository layout, e.g.
`vulnerable_app/Backend/portal` plus `vulnerable_app/Frontend/portal`, so the run
commands in section 5 apply from inside that app folder. The shared UI is copied
into both `vulnerable_app/` and `fixed_app/` so each is self-contained. The
generated `submission/` directory and the ZIP itself are not part of the archive.
