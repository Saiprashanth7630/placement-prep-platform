import { Router } from 'express';
import { requireAdmin, requireAuth } from '../middleware/auth';
import { adminLimiter } from '../middleware/rateLimit';

const router = Router();

router.use(adminLimiter, requireAuth, requireAdmin);

router.get('/ping', (_req, res) => {
  res.status(200).json({ ok: true });
});

export default router;
