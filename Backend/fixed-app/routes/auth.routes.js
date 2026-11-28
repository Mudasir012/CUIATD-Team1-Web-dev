import { Router } from 'express';
import bcrypt from 'bcryptjs';
import db from '../database/db.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();

const USER_COLUMNS = 'id, username, role, display_name, email';

/**
 * Rotates the session id after a successful login so a session identifier that
 * was known before authentication cannot be reused afterwards (session fixation).
 */
function regenerateSession(req) {
  return new Promise((resolve, reject) => {
    req.session.regenerate((err) => (err ? reject(err) : resolve()));
  });
}

function saveSession(req) {
  return new Promise((resolve, reject) => {
    req.session.save((err) => (err ? reject(err) : resolve()));
  });
}

async function establishSession(req, userRow) {
  const user = {
    id: userRow.id,
    username: userRow.username,
    role: userRow.role,
    display_name: userRow.display_name,
    email: userRow.email,
  };

  await regenerateSession(req);
  // Store only the identity; the role is re-read from the database per request.
  req.session.user = { id: user.id };
  await saveSession(req);

  return user;
}

/**
 * V1 — SQL Injection (FIXED)
 * The username is bound as a parameter, so input can never alter the query
 * structure. The password is verified with bcrypt.compare against the stored
 * hash; it is never interpolated into SQL.
 */
router.post('/login', async (req, res) => {
  const username = typeof req.body?.username === 'string' ? req.body.username : '';
  const password = typeof req.body?.password === 'string' ? req.body.password : '';

  if (!username || !password) {
    return res.status(401).json({ error: 'Invalid credentials' });
  }

  try {
    const userRow = db
      .prepare(`SELECT ${USER_COLUMNS}, password FROM users WHERE username = ?`)
      .get(username);

    // Always run a comparison so a missing account and a wrong password take a
    // comparable amount of time and return the same generic message.
    const storedHash = userRow?.password || '$2a$10$invalidinvalidinvalidinvalidinvalidinvalidinvalidinvalidin';
    const passwordMatches = await bcrypt.compare(password, storedHash);

    if (!userRow || !passwordMatches) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const user = await establishSession(req, userRow);
    return res.json({ user });
  } catch (err) {
    return res.status(500).json({ error: 'Login failed' });
  }
});

/**
 * V2 — Authentication Bypass (FIXED)
 * quick-login keeps its route and contract but now requires a password and
 * verifies it with bcrypt. Knowing a username is no longer enough.
 *
 * V3 — Privilege Escalation (FIXED)
 * Any client-supplied `role` is ignored. The session is built from the role
 * stored in the database.
 */
router.post('/quick-login', async (req, res) => {
  const username = typeof req.body?.username === 'string' ? req.body.username : '';
  const password = typeof req.body?.password === 'string' ? req.body.password : '';

  if (!username) {
    return res.status(400).json({ error: 'Username is required' });
  }
  if (!password) {
    return res.status(401).json({ error: 'Password is required' });
  }

  try {
    const userRow = db
      .prepare(`SELECT ${USER_COLUMNS}, password FROM users WHERE username = ?`)
      .get(username);

    if (!userRow) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const passwordMatches = await bcrypt.compare(password, userRow.password);
    if (!passwordMatches) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const user = await establishSession(req, userRow);
    return res.json({ user });
  } catch (err) {
    return res.status(500).json({ error: 'Quick login failed' });
  }
});

router.get('/me', requireAuth, (req, res) => {
  return res.json({ user: req.user });
});

router.post('/logout', (req, res) => {
  req.session.destroy(() => {
    res.clearCookie('connect.sid');
    return res.json({ ok: true });
  });
});

export default router;
