import { Router } from 'express';
import {
  fetchSiteSettings,
  serveSitePhoto,
} from '../controllers/siteSettings.controller';

const router = Router();

router.get('/', fetchSiteSettings);
router.get('/photo/:filename', serveSitePhoto);

export default router;
