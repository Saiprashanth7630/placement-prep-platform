import { Router } from 'express';
import {
  getStatsOverview,
  getStatsSignups,
  getStatsTopResources,
  listUsersAdmin,
} from '../controllers/admin.controller';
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
  createSourceAdmin,
  deleteItemAdmin,
  deleteSourceAdmin,
  getConfigAdmin,
  getItemsAdmin,
  getNewsSourcesAdmin,
  patchItemAdmin,
  triggerIngestionAdmin,
  updateConfigAdmin,
  updateSourceAdmin,
} from '../controllers/news.controller';
import {
  createResourceAdmin,
  createResourceUploadTokenAdmin,
  deleteResourceAdmin,
  listResourcesAdmin,
  updateResourceAdmin,
} from '../controllers/resource.controller';
import {
  createRoundAdmin,
  deleteRoundAdmin,
  listRoundsAdmin,
  updateRoundAdmin,
} from '../controllers/round.controller';
import {
  saveSiteSettingsAdmin,
  uploadSitePhotoAdmin,
} from '../controllers/siteSettings.controller';
import { requireAdmin, requireAuth } from '../middleware/auth';
import { adminLimiter } from '../middleware/rateLimit';
import { uploadSitePhoto } from '../middleware/upload';

const router = Router();

router.use(adminLimiter, requireAuth, requireAdmin);

router.get('/ping', (_req, res) => {
  res.status(200).json({ ok: true });
});

router.get('/stats/overview', getStatsOverview);
router.get('/stats/signups', getStatsSignups);
router.get('/stats/top-resources', getStatsTopResources);
router.get('/users', listUsersAdmin);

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

router.get('/resources', listResourcesAdmin);
router.post('/resources/upload-token', createResourceUploadTokenAdmin);
router.post('/resources', createResourceAdmin);
router.put('/resources/:id', updateResourceAdmin);
router.delete('/resources/:id', deleteResourceAdmin);

router.put('/site-settings', saveSiteSettingsAdmin);
router.post('/site-settings/photo', uploadSitePhoto.single('photo'), uploadSitePhotoAdmin);

router.get('/news/sources', getNewsSourcesAdmin);
router.post('/news/sources', createSourceAdmin);
router.put('/news/sources/:id', updateSourceAdmin);
router.delete('/news/sources/:id', deleteSourceAdmin);

router.get('/news/config', getConfigAdmin);
router.put('/news/config', updateConfigAdmin);

router.post('/news/run', triggerIngestionAdmin);

router.get('/news/items', getItemsAdmin);
router.patch('/news/items/:id', patchItemAdmin);
router.delete('/news/items/:id', deleteItemAdmin);

export default router;
