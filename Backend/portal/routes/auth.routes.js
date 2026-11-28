import { Router } from 'express';
import db from '../database/db.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();

// V2: Deliberately vulnerable Authentication Bypass (skips password verification).
router.post('/quick-login', (req, res) => {
  const { username = '' } = req.body || {};

  if (!username) {
    return res.status(400).json({ error: 'Username is required' });
  }

  const user = db
    .prepare('SELECT id, username, role, display_name, email FROM users WHERE username = ?')
    .get(username);

  if (!user) {
    return res.status(404).json({ error: 'User not found' });
  }

  // The role always comes from the database here. V3 lives on the admin route.
  req.session.user = user;
  return res.json({ user });
});

// V1: Deliberately vulnerable to SQL Injection via unsafe string concatenation
router.post('/login', (req, res) => {
  const { username = '', password = '' } = req.body || {};

  try {
    const query = `SELECT id, username, role, display_name, email FROM users WHERE username = '${username}' AND password = '${password}'`;
    const user = db.prepare(query).get();

    if (!user) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    req.session.user = user;
    return res.json({ user });
  } catch (err) {
    return res.status(500).json({ error: 'Login query error', detail: err.message });
  }
});

router.get('/me', requireAuth, (req, res) => {
  return res.json({ user: req.session.user });
});

router.post('/logout', (req, res) => {
  req.session.destroy(() => {
    res.clearCookie('connect.sid');
    return res.json({ ok: true });
  });
});

export default router;
