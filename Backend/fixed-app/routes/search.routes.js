import { Router } from 'express';
import db from '../database/db.js';

const router = Router();

const HTML_ESCAPES = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
};

/**
 * Escapes HTML-sensitive characters so user input is rendered as text and can
 * never be interpreted as markup. This is applied to the reflected query and to
 * database values used in the HTML body (defence in depth).
 */
export function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, (char) => HTML_ESCAPES[char]);
}

/**
 * V5 — Reflected XSS (FIXED)
 *
 * The search feature is unchanged: same route, same `q` parameter, same HTML
 * response and the same matching behaviour. The only difference is that both
 * the reflected term and the rendered rows are HTML-escaped before being
 * inserted into the markup.
 */
router.get('/search', (req, res) => {
  const q = typeof req.query.q === 'string' ? req.query.q : '';
  const pattern = `%${q}%`;

  const matches = db
    .prepare(
      'SELECT id, username, display_name, email, role FROM users WHERE username LIKE ? OR display_name LIKE ?'
    )
    .all(pattern, pattern);

  const itemsHtml = matches
    .map(
      (m) =>
        `<li>${escapeHtml(m.display_name)} (${escapeHtml(m.username)}) - ${escapeHtml(m.email)}</li>`
    )
    .join('');

  const html = `<!doctype html>
<html lang="en">
<head><meta charset="utf-8"><title>Directory Search</title></head>
<body>
  <h1>Directory Search</h1>
  <p>Results for: ${escapeHtml(q)}</p>
  <ul>${itemsHtml || '<li>No matching employees</li>'}</ul>
</body>
</html>`;

  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  // The response contains no scripts or external resources; forbid both anyway.
  res.setHeader('Content-Security-Policy', "default-src 'none'; style-src 'unsafe-inline'");
  return res.send(html);
});

export default router;
