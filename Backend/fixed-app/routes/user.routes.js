import { Router } from 'express';
import db from '../database/db.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();

router.get('/api/dashboard', requireAuth, (req, res) => {
  return res.json({ user: req.user });
});

/**
 * V4 — IDOR / Broken Access Control (FIXED)
 *
 * Authentication is required, and authorization is decided from the session
 * identity that middleware re-read from the database:
 *   - administrators may view any employee profile
 *   - ordinary users may view only their own profile
 * The route is kept and still serves every profile to the people allowed to
 * see it, so legitimate use is unaffected.
 */
router.get('/api/profile/:id', requireAuth, (req, res) => {
  const requestedId = Number(req.params.id);

  if (!Number.isInteger(requestedId) || requestedId <= 0) {
    return res.status(400).json({ error: 'Invalid profile id' });
  }

  const row = db
    .prepare('SELECT id, username, role, display_name, email FROM users WHERE id = ?')
    .get(requestedId);

  if (!row) {
    return res.status(404).json({ error: 'Profile not found' });
  }

  const isAdmin = req.user.role === 'admin';
  const isSelf = row.id === req.user.id;

  if (!isAdmin && !isSelf) {
    return res.status(403).json({ error: 'You may only view your own profile' });
  }

  const marker = `PROFILE-${row.username.toUpperCase()}-${String(row.id).padStart(3, '0')}`;
  return res.json({ profile: { ...row, marker } });
});

export default router;
