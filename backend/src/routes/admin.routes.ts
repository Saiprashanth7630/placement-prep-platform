import { Router } from 'express';
import {
  createCompanyAdmin,
  createCompanyExperienceAdmin,
  deleteCompanyAdmin,
  deleteCompanyExperienceAdmin,
  getCompanyAdmin,
  listCompaniesAdmin,
  updateCompanyAdmin,
  updateCompanyExperienceAdmin,
} from '../controllers/company.controller';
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

router.get('/companies', listCompaniesAdmin);
router.get('/companies/:id', getCompanyAdmin);
router.post('/companies', createCompanyAdmin);
router.put('/companies/:id', updateCompanyAdmin);
router.delete('/companies/:id', deleteCompanyAdmin);

router.post('/companies/:id/experiences', createCompanyExperienceAdmin);
router.put('/companies/:id/experiences/:experienceId', updateCompanyExperienceAdmin);
router.delete('/companies/:id/experiences/:experienceId', deleteCompanyExperienceAdmin);

export default router;
