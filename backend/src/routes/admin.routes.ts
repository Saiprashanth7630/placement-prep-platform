import { Router } from 'express';
import {
  createRoundAdmin,
  deleteRoundAdmin,
  listRoundsAdmin,
  updateRoundAdmin,
} from '../controllers/round.controller';
import { requireAdmin, requireAuth } from '../middleware/auth';
import { adminLimiter } from '../middleware/rateLimit';

const router = Router();

router.use(adminLimiter, requireAuth, requireAdmin);

router.get('/ping', (_req, res) => {
  res.status(200).json({ ok: true });
});

router.get('/rounds', listRoundsAdmin);
router.post('/rounds', createRoundAdmin);
router.put('/rounds/:id', updateRoundAdmin);
router.delete('/rounds/:id', deleteRoundAdmin);

export default router;
