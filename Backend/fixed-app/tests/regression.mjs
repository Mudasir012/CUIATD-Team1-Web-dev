/**
 * Legitimate-use regression tests for the fixed portal.
 *
 * Verifies that every security fix kept the real functionality working, and
 * also falsifies the preconditions behind each "NOT VULNERABLE" verdict so a
 * pass cannot come from a broken seed, route or over-aggressive block.
 *
 * Run with the fixed app on http://127.0.0.1:5000:
 *   node tests/regression.mjs
 */
import { CookieJar } from 'tough-cookie';
import axios from 'axios';
import { wrapper } from 'axios-cookiejar-support';

const TARGET = 'http://127.0.0.1:5000';

function newClient() {
  return wrapper(
    axios.create({
      baseURL: TARGET,
      validateStatus: () => true,
      timeout: 8000,
    })
  );
}

const results = [];
function check(name, passed, detail) {
  results.push({ name, passed, detail });
  const tag = passed ? 'PASS' : 'FAIL';
  console.log(`[${tag}] ${name}${detail ? ` — ${detail}` : ''}`);
}

function status(res) {
  return `${res.status}`;
}

async function main() {
  // ---- 1-3. Normal login for every seeded account -------------------------
  const accounts = [
    { username: 'alice', password: 'Alice123', role: 'user', id: 1 },
    { username: 'bob', password: 'Bob123', role: 'user', id: 2 },
    { username: 'admin', password: 'Admin123', role: 'admin', id: 3 },
  ];

  const clients = {};
  for (const account of accounts) {
    const client = newClient();
    const jar = new CookieJar();
    client.defaults.jar = jar;
    clients[account.username] = client;

    const login = await client.post('/api/login', {
      username: account.username,
      password: account.password,
    });
    const ok = login.status === 200 && login.data?.user?.username === account.username;
    check(
      `${account.username} logs in with the correct password`,
      ok,
      `HTTP ${status(login)}, user=${login.data?.user?.username ?? 'none'}, role=${login.data?.user?.role ?? 'none'}`
    );

    if (ok) {
      check(
        `${account.username} login returns the database role, not a client-supplied one`,
        login.data.user.role === account.role && login.data.user.id === account.id,
        `id=${login.data.user.id}, role=${login.data.user.role}`
      );
    }
  }

  // Session cookie must actually be set and honoured.
  const me = await clients.alice.get('/api/me');
  check(
    'Session cookie is honoured (GET /api/me after login)',
    me.status === 200 && me.data?.user?.username === 'alice',
    `HTTP ${status(me)}, user=${me.data?.user?.username ?? 'none'}`
  );

  // ---- 4-5. Dashboard and own profile -------------------------------------
  const dash = await clients.alice.get('/api/dashboard');
  check(
    'Alice loads her dashboard',
    dash.status === 200 && dash.data?.user?.username === 'alice',
    `HTTP ${status(dash)}`
  );

  const aliceOwn = await clients.alice.get('/api/profile/1');
  check(
    "Alice can read her own profile (PROFILE-ALICE-001)",
    aliceOwn.status === 200 && aliceOwn.data?.profile?.marker === 'PROFILE-ALICE-001',
    `HTTP ${status(aliceOwn)}, marker=${aliceOwn.data?.profile?.marker ?? 'none'}`
  );

  const bobOwn = await clients.bob.get('/api/profile/2');
  check(
    "Bob can read his own profile (PROFILE-BOB-002)",
    bobOwn.status === 200 && bobOwn.data?.profile?.marker === 'PROFILE-BOB-002',
    `HTTP ${status(bobOwn)}, marker=${bobOwn.data?.profile?.marker ?? 'none'}`
  );

  // ---- 6-7. Admin panel and admin's profile access ------------------------
  const adminPanel = await clients.admin.get('/api/admin');
  check(
    'Admin reaches the admin panel',
    adminPanel.status === 200 && adminPanel.data?.marker === 'ADMIN_PANEL_ACCESS_GRANTED',
    `HTTP ${status(adminPanel)}`
  );

  const adminReadsAlice = await clients.admin.get('/api/profile/1');
  const adminReadsBob = await clients.admin.get('/api/profile/2');
  check(
    'Admin can read employee profiles',
    adminReadsAlice.status === 200 &&
      adminReadsAlice.data?.profile?.marker === 'PROFILE-ALICE-001' &&
      adminReadsBob.status === 200 &&
      adminReadsBob.data?.profile?.marker === 'PROFILE-BOB-002',
    `alice=${status(adminReadsAlice)}, bob=${status(adminReadsBob)}`
  );

  // ---- 8. Search still works ---------------------------------------------
  const search = await clients.alice.get('/search', { params: { q: 'alice' } });
  const searchBody = typeof search.data === 'string' ? search.data : '';
  check(
    'Search still returns matching employees as HTML',
    search.status === 200 &&
      String(search.headers['content-type']).includes('text/html') &&
      searchBody.includes('alice') &&
      searchBody.includes('Alice Morgan'),
    `HTTP ${status(search)}, matched=${searchBody.includes('Alice Morgan')}`
  );

  // ---- 10. Wrong passwords rejected (both routes) -------------------------
  const badLogin = await newClient().post('/api/login', {
    username: 'alice',
    password: 'wrong-password',
  });
  check('Incorrect password is rejected by /api/login', badLogin.status === 401, `HTTP ${status(badLogin)}`);

  const badQuick = await newClient().post('/api/quick-login', {
    username: 'alice',
    password: 'wrong-password',
  });
  check('Incorrect password is rejected by /api/quick-login', badQuick.status === 401, `HTTP ${status(badQuick)}`);

  // ---- Route contract: the brief names /login, /quick-login, /logout ------
  const rootLogin = await newClient().post('/login', { username: 'alice', password: 'Alice123' });
  const rootQuick = await newClient().post('/quick-login', {
    username: 'alice',
    password: 'Alice123',
  });
  const rootLogout = await newClient().post('/logout');
  check(
    'Required auth routes exist without the /api prefix',
    rootLogin.status === 200 &&
      rootLogin.data?.user?.username === 'alice' &&
      rootQuick.status === 200 &&
      rootLogout.status === 200,
    `POST /login=${status(rootLogin)}, POST /quick-login=${status(rootQuick)}, POST /logout=${status(rootLogout)}`
  );


  // =======================================================================
  // Falsification of every "NOT VULNERABLE" verdict
  // =======================================================================

  // V1: injection fails, but the legitimate login on the same route works.
  const v1 = await newClient().post('/api/login', {
    username: "alice' --",
    password: 'x',
  });
  const v1Legit = await newClient().post('/api/login', {
    username: 'alice',
    password: 'Alice123',
  });
  check(
    'V1 precondition: injection fails AND the same route still authenticates a real user',
    v1.status === 401 && v1Legit.status === 200,
    `injection=${status(v1)}, legit=${status(v1Legit)}`
  );

  // V2: passwordless is refused, but quick-login with a password works.
  const v2NoPass = await newClient().post('/api/quick-login', { username: 'alice' });
  const v2WithPass = await newClient().post('/api/quick-login', {
    username: 'alice',
    password: 'Alice123',
  });
  check(
    'V2 precondition: passwordless quick-login refused AND quick-login with a password works',
    v2NoPass.status === 401 && v2WithPass.status === 200,
    `no-password=${status(v2NoPass)}, with-password=${status(v2WithPass)}`
  );

  // V3: escalated role is ignored, the real admin still has access.
  const v3 = await newClient().post('/api/quick-login', {
    username: 'alice',
    password: 'Alice123',
    role: 'admin',
  });
  check(
    'V3 precondition: client-supplied admin role is ignored',
    v3.status === 200 && v3.data?.user?.role === 'user',
    `HTTP ${status(v3)}, role=${v3.data?.user?.role ?? 'none'}`
  );

  const aliceAdminPanel = await clients.alice.get('/api/admin');
  const aliceAdminWithRole = await clients.alice.get('/api/admin', { params: { role: 'admin' } });
  check(
    'V3 precondition: alice is refused the admin panel with and without ?role=admin, while admin is allowed',
    aliceAdminPanel.status === 403 &&
      aliceAdminWithRole.status === 403 &&
      adminPanel.status === 200 &&
      !JSON.stringify(aliceAdminWithRole.data ?? '').includes('ADMIN_PANEL_ACCESS_GRANTED'),
    `alice=${status(aliceAdminPanel)}, alice?role=admin=${status(aliceAdminWithRole)}, admin=${status(adminPanel)}`
  );

  // V4: alice cannot read bob, but both can read their own.
  const aliceReadsBob = await clients.alice.get('/api/profile/2');
  const bobReadsAlice = await clients.bob.get('/api/profile/1');
  check(
    'V4 precondition: cross-user profile reads refused while own-profile reads succeed',
    aliceReadsBob.status === 403 &&
      bobReadsAlice.status === 403 &&
      aliceOwn.status === 200 &&
      bobOwn.status === 200,
    `alice->bob=${status(aliceReadsBob)}, bob->alice=${status(bobReadsAlice)}`
  );

  // V4: unauthenticated access is refused, not served.
  const anonProfile = await newClient().get('/api/profile/1');
  check(
    'V4 precondition: profile requires authentication',
    anonProfile.status === 401,
    `HTTP ${status(anonProfile)}`
  );

  // V5: probe escaped, but the feature still renders results.
  const xss = await newClient().get('/search', { params: { q: '<b>probe</b>' } });
  const xssBody = typeof xss.data === 'string' ? xss.data : '';
  check(
    'V5 precondition: HTML probe is escaped while search output still renders',
    !xssBody.includes('<b>probe</b>') && xssBody.includes('&lt;b&gt;probe&lt;/b&gt;'),
    `raw=${xssBody.includes('<b>probe</b>')}, escaped=${xssBody.includes('&lt;b&gt;probe&lt;/b&gt;')}`
  );

  // ---- 9. Logout clears the session --------------------------------------
  const logout = await clients.bob.post('/api/logout');
  const afterLogout = await clients.bob.get('/api/me');
  check(
    'Logout clears the session',
    logout.status === 200 && afterLogout.status === 401,
    `logout=${status(logout)}, me-after=${status(afterLogout)}`
  );

  // ---- Session fixation: id must change on login -------------------------
  // saveUninitialized is false, so an anonymous request gets no cookie. Establish
  // a real session first, then log in again and require a new identifier.
  const fixationClient = newClient();
  const firstLogin = await fixationClient.post('/api/login', {
    username: 'bob',
    password: 'Bob123',
  });
  const firstCookie = firstLogin.headers['set-cookie']?.[0] || '';
  const secondLogin = await fixationClient.post('/api/login', {
    username: 'alice',
    password: 'Alice123',
  });
  const secondCookie = secondLogin.headers['set-cookie']?.[0] || '';
  const sid = (cookie) => cookie.split(';')[0];
  check(
    'Session identifier is rotated on successful login',
    firstLogin.status === 200 &&
      secondLogin.status === 200 &&
      Boolean(firstCookie) &&
      Boolean(secondCookie) &&
      sid(firstCookie) !== sid(secondCookie),
    `first=${firstCookie ? 'set' : 'none'}, rotated=${sid(firstCookie) !== sid(secondCookie)}`
  );

  // ---- Summary -----------------------------------------------------------
  const failed = results.filter((r) => !r.passed);
  console.log('');
  console.log(`Total: ${results.length}  Passed: ${results.length - failed.length}  Failed: ${failed.length}`);
  if (failed.length) {
    console.log('Failures:');
    for (const f of failed) console.log(`  - ${f.name} (${f.detail})`);
    process.exitCode = 1;
  }
}

main().catch((err) => {
  console.error('Regression run crashed:', err);
  process.exitCode = 1;
});
