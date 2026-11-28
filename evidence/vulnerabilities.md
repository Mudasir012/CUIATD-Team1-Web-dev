# Vulnerability Evidence Record — Build, Break & Secure

Target: `http://127.0.0.1:5000` (locked). The vulnerable and fixed portals run
sequentially on this same port, so every before/after pair below uses the same
target, the same route and the same test input — only the backend build changes.

Raw machine evidence:

| File | Contents |
| --- | --- |
| `evidence/before/scan-before_fix.json` / `.csv` / `.txt` | 5 findings against `Backend/portal` |
| `evidence/after/scan-after_fix.json` / `.csv` / `.txt` | 5 retests against `Backend/fixed-app` |
| `evidence/after/regression-fixed.log` | 25 legitimate-use checks on the fixed app |
| `evidence/reports/` | Copies of the JSON/CSV exports |

Result labels follow the brief: `VULNERABLE`, `NOT VULNERABLE`, `INCONCLUSIVE`, `ERROR`.

Summary:

| ID | Vulnerability | Before fix | After fix | Legitimate use after fix |
| --- | --- | --- | --- | --- |
| V1 | SQL Injection | VULNERABLE | NOT VULNERABLE | alice/bob/admin log in normally |
| V2 | Authentication Bypass | VULNERABLE | NOT VULNERABLE | quick-login works with the correct password |
| V3 | Privilege Escalation | VULNERABLE | NOT VULNERABLE | admin reaches the panel, alice does not |
| V4 | IDOR | VULNERABLE | NOT VULNERABLE | owner and admin can read profiles |
| V5 | Reflected XSS | VULNERABLE | NOT VULNERABLE | search still returns matching employees |

---

## V1 — SQL Injection

- **Route / method:** `POST /api/login` (also `POST /login`)
- **Test account:** none — unauthenticated attacker
- **Test input:** `username = alice' --`, `password = definitely-not-the-password`

**Before fix — `Backend/portal`**

- Expected: invalid credentials are rejected and no session is created.
- Observed: `VULNERABLE` — "Injection payload authenticated as alice (id=1, role=user) without valid credentials".
- Evidence: `evidence/before/scan-before_fix.json` → `testId: V1` (records the login response and the follow-up `GET /api/me` that proves a real session was issued).
- Root cause: `routes/auth.routes.js` builds the query by string concatenation, so the `'` closes the username literal and `--` comments out the password comparison.

**Remediation**

- File/function: `Backend/fixed-app/routes/auth.routes.js` → `POST /login`.
- Control: the user is looked up with a bound parameter,
  `db.prepare('SELECT … FROM users WHERE username = ?').get(username)`, and the
  password is verified with `bcrypt.compare(password, row.password)` instead of
  being part of the SQL text. Missing accounts still run a comparison against a
  dummy hash and return the same generic `Invalid credentials`.

**After fix — `Backend/fixed-app`**

- Same input → `NOT VULNERABLE` — "Injection rejected (login HTTP 401) and GET /api/me returned HTTP 401 with no session".
- Evidence: `evidence/after/scan-after_fix.json` → `testId: V1`.
- Legitimate use: `regression-fixed.log` — "alice logs in with the correct password — HTTP 200" and "V1 precondition: injection fails AND the same route still authenticates a real user — injection=401, legit=200".

---

## V2 — Authentication Bypass

- **Route / method:** `POST /api/quick-login` (also `POST /quick-login`)
- **Test account:** `alice` (known dummy username)
- **Test input:** `{"username":"alice"}` — password omitted entirely

**Before fix — `Backend/portal`**

- Expected: a request without a password is rejected and no session is created.
- Observed: `VULNERABLE` — "Passwordless quick-login issued a session for alice (id=1, role=user)".
- Evidence: `evidence/before/scan-before_fix.json` → `testId: V2` (quick-login response plus `GET /api/me`).
- Root cause: `quick-login` looks the user up by username alone and never verifies a password.

**Remediation**

- File/function: `Backend/fixed-app/routes/auth.routes.js` → `POST /quick-login`.
- Control: the route is preserved but now requires `username` **and** `password`;
  the password is checked with `bcrypt.compare` against the stored hash, and the
  session is created only after a successful comparison. This is the same
  authentication logic as normal login, kept on its own route so V1 and V2 stay
  independent.

**After fix — `Backend/fixed-app`**

- Same input → `NOT VULNERABLE` — "Passwordless login refused (quick-login HTTP 401) and GET /api/me returned HTTP 401 with no session".
- Evidence: `evidence/after/scan-after_fix.json` → `testId: V2`.
- Legitimate use: "V2 precondition: passwordless quick-login refused AND quick-login with a password works — no-password=401, with-password=200"; the portal's quick sign-in buttons also send the demo password and still work.

---

## V3 — Privilege Escalation

- **Route / method:** `GET /api/admin` (also `GET /admin`)
- **Test account:** `alice` / `Alice123` (standard user, authenticated normally)
- **Test input:** normal login, then `GET /api/admin?role=admin`

**Before fix — `Backend/portal`**

- Expected: the server-side session role is enforced and a URL-supplied role is ignored.
- Observed: `VULNERABLE` — "A URL-supplied role was honoured: alice (id=1, role=user) reached the admin panel with ?role=admin (ADMIN_PANEL_ACCESS_GRANTED)".
- Evidence: `evidence/before/scan-before_fix.json` → `testId: V3` (baseline `GET /api/admin` → 403, then `?role=admin` → 200 with the marker).
- Root cause: `routes/admin.routes.js` computes the effective role as `req.query.role || req.session.user.role`, so the caller chooses their own privilege after authenticating.

**Remediation**

- Files/functions: `Backend/fixed-app/middleware/auth.js` → `loadSessionUser()` and
  `requireAdmin()`; `Backend/fixed-app/routes/auth.routes.js` → `establishSession()`.
- Control: the session stores only `{ id }`. `loadSessionUser` re-reads
  `id, username, role` from the `users` table on every request, and `requireAdmin`
  compares that database role to `admin`. Query strings and request bodies are
  never consulted for authorization.

**After fix — `Backend/fixed-app`**

- Same input → `NOT VULNERABLE` — "URL-supplied role was ignored: baseline denial HTTP 403, still HTTP 403 with ?role=admin, and ADMIN_PANEL_ACCESS_GRANTED was absent".
- Evidence: `evidence/after/scan-after_fix.json` → `testId: V3`.
- Legitimate use: "V3 precondition: alice is refused the admin panel with and without ?role=admin, while admin is allowed — alice=403, alice?role=admin=403, admin=200" and "Admin reaches the admin panel".

---

## V4 — IDOR / Broken Access Control

- **Route / method:** `GET /api/profile/:id` (also `GET /profile/:id` in the UI)
- **Test account:** `alice` (id 1), authenticated
- **Test input:** `GET /api/profile/2` (bob, id 2)

**Before fix — `Backend/portal`**

- Expected: alice cannot read bob's profile record.
- Observed: `VULNERABLE` — "Alice (id=1) read bob's profile and received marker PROFILE-BOB-002".
- Evidence: `evidence/before/scan-before_fix.json` → `testId: V4` (login, `GET /api/me`, then the cross-user read).
- Root cause: `routes/user.routes.js` fetches any row by numeric id and performs no ownership check.

**Remediation**

- File/function: `Backend/fixed-app/routes/user.routes.js` → `GET /api/profile/:id`.
- Control: authentication is required, the id is validated as a positive integer,
  and access is granted only when `row.id === req.user.id` **or** the
  authenticated database role is `admin`. Everyone else receives `403`. The route
  and marker format are unchanged.

**After fix — `Backend/fixed-app`**

- Same input → `NOT VULNERABLE` — "Foreign profile access denied (HTTP 403); marker PROFILE-BOB-002 was not exposed".
- Evidence: `evidence/after/scan-after_fix.json` → `testId: V4`.
- Legitimate use: "Alice can read her own profile (PROFILE-ALICE-001)", "Bob can read his own profile (PROFILE-BOB-002)", "Admin can read employee profiles — alice=200, bob=200".

---

## V5 — Reflected Cross-Site Scripting

- **Route / method:** `GET /search?q=`
- **Test account:** any (the page reflects without authentication)
- **Test input:** `<b id="securescan-xss-probe">SECURESCAN-XSS-PROBE</b>` — an inert tag, no script execution

**Before fix — `Backend/portal`**

- Expected: user input is HTML-escaped in the search response.
- Observed: `VULNERABLE` — "Raw HTML tags were reflected unescaped in the text/html response."
- Evidence: `evidence/before/scan-before_fix.json` → `testId: V5`, which contains the full `text/html` body. The reflected line is:

  ```html
  <p>Results for: <b id="securescan-xss-probe">SECURESCAN-XSS-PROBE</b></p>
  ```

  The raw tag appears verbatim in the markup, so a browser renders it as an element
  rather than text. Manual confirmation: open
  `http://127.0.0.1:5000/search?q=%3Cb%20id%3D%22p%22%3Ebold%3C%2Fb%3E`
  with the vulnerable portal running and the marker renders as bold/markup.
- Root cause: `routes/user.routes.js` interpolates `q` into a template literal without escaping.

**Remediation**

- File/function: `Backend/fixed-app/routes/search.routes.js` → `escapeHtml()` applied
  to the reflected query and to every database value rendered in the list.
- Control: `&`, `<`, `>`, `"`, `'` are converted to entities before insertion.
  The route still returns `text/html`, keeps the same `q` parameter and matching
  behaviour, and adds `X-Content-Type-Options: nosniff` plus a restrictive
  `Content-Security-Policy`. No unsafe HTML insertion is used.

**After fix — `Backend/fixed-app`**

- Same input → `NOT VULNERABLE` — "Probe was not reflected as raw HTML (HTTP 200, escaped form present)."
- Evidence: `evidence/after/scan-after_fix.json` → `testId: V5`, body excerpt:

  ```html
  <p>Results for: &lt;b id=&quot;securescan-xss-probe&quot;&gt;SECURESCAN-XSS-PROBE&lt;/b&gt;</p>
  ```

- Legitimate use: "Search still returns matching employees as HTML — HTTP 200, matched=true" and "V5 precondition: HTML probe is escaped while search output still renders — raw=false, escaped=true".

---

## Manual / network inspection

Each probe in the exports records the method, path, HTTP status, `Content-Type`,
cookie count and the response body, which is the request/response evidence the
brief asks for. Beyond the automated runs, the following were inspected directly:

- **V3:** manual session test — `POST /api/login` as alice (role `user`),
  `GET /api/admin` → `403`, `GET /api/admin?role=admin` → `200` with
  `ADMIN_PANEL_ACCESS_GRANTED` on the vulnerable app.
- **Route contract:** `POST /login`, `POST /quick-login` and `POST /logout`
  answer on both the bare path and under `/api`.
- **V5:** the unescaped response body above was opened directly; the tag is
  interpreted as markup on the vulnerable app and displayed literally on the
  fixed app.

## Known limitations

- Session storage is Express's in-memory store; restarting a portal logs everyone out.
- The demo runs over plain HTTP on loopback, so the session cookie is not `Secure`.
- The portal's SQLite files are generated locally by the seed scripts and are not
  part of the submission archive.
- Only the five required vulnerability classes are covered; passing these tests is
  not a claim that the portal is production-secure.
