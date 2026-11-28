import db from '../database/db.js';

/**
 * Resolves the authenticated user from the database on every request.
 *
 * The session only stores a user id. The role is always re-read from SQLite,
 * so a client can never influence the role it is granted (V3) and a deleted or
 * downgraded account loses access immediately.
 */
export function loadSessionUser(req, res, next) {
  const sessionUser = req.session?.user;
  if (!sessionUser) return next();

  const row = db
    .prepare('SELECT id, username, role, display_name, email FROM users WHERE id = ?')
    .get(sessionUser.id);

  if (!row) {
    // Stale session (user removed or id changed): drop it.
    req.session.user = null;
    return next();
  }

  req.user = row;
  return next();
}

export function requireAuth(req, res, next) {
  if (!req.session || !req.session.user || !req.user) {
    return res.status(401).json({ error: 'Authentication required' });
  }
  return next();
}

export function requireAdmin(req, res, next) {
  if (!req.session || !req.session.user || !req.user) {
    return res.status(401).json({ error: 'Authentication required' });
  }
  if (req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Admin access required' });
  }
  return next();
}
