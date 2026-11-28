import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';

const router = Router();

// V3: Deliberately vulnerable Privilege Escalation.
// After normal authentication the route trusts a role supplied in the URL
// instead of the role stored in the session, so `?role=admin` opens the panel.
router.get('/admin', requireAuth, (req, res) => {
  const effectiveRole = req.query.role ? String(req.query.role) : req.session.user.role;

  if (effectiveRole !== 'admin') {
    return res.status(403).json({ error: 'Admin access required' });
  }

  return res.json({
    marker: 'ADMIN_PANEL_ACCESS_GRANTED',
    message: 'Administrative access verified.',
    user: req.session.user,
  });
});

export default router;
