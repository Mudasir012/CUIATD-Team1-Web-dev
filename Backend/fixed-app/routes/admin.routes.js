import { Router } from 'express';
import { requireAdmin } from '../middleware/auth.js';

const router = Router();

// V3 — admin access is granted only when the database confirms the role.
router.get('/admin', requireAdmin, (req, res) => {
  return res.json({
    marker: 'ADMIN_PANEL_ACCESS_GRANTED',
    message: 'Administrative access verified.',
    user: req.user,
  });
});

export default router;
