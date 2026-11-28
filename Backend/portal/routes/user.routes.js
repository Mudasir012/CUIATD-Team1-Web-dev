import { Router } from 'express';
import db from '../database/db.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();

router.get('/api/dashboard', requireAuth, (req, res) => {
  return res.json({ user: req.session.user });
});

// V4: Deliberately vulnerable IDOR (missing ownership / authorization check)
router.get('/api/profile/:id', requireAuth, (req, res) => {
  const id = Number(req.params.id);
  const row = db
    .prepare('SELECT id, username, role, display_name, email FROM users WHERE id = ?')
    .get(id);

  if (!row) {
    return res.status(404).json({ error: 'Profile not found' });
  }

  const marker = `PROFILE-${row.username.toUpperCase()}-${String(row.id).padStart(3, '0')}`;
  return res.json({ profile: { ...row, marker } });
});

// V5: Deliberately vulnerable Reflected XSS (unescaped query parameter in HTML)
router.get('/search', (req, res) => {
  const q = typeof req.query.q === 'string' ? req.query.q : '';
  const pattern = `%${q}%`;

  const matches = db
    .prepare('SELECT id, username, display_name, email, role FROM users WHERE username LIKE ? OR display_name LIKE ?')
    .all(pattern, pattern);

  const itemsHtml = matches
    .map((m) => `<li>${m.display_name} (${m.username}) - ${m.email}</li>`)
    .join('');

  const html = `<!doctype html>
<html lang="en">
<head><meta charset="utf-8"><title>Directory Search</title></head>
<body>
  <h1>Directory Search</h1>
  <p>Results for: ${q}</p>
  <ul>${itemsHtml || '<li>No matching employees</li>'}</ul>
</body>
</html>`;

  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  return res.send(html);
});

export default router;
