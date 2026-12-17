import { Router } from 'express';
import adminRoutes from './admin.routes';
import authRoutes from './auth.routes';
import companyRoutes from './company.routes';
import healthRoutes from './health.routes';
import postRoutes from './post.routes';
import resourceRoutes from './resource.routes';
import roundRoutes from './round.routes';
import siteSettingsRoutes from './siteSettings.routes';

const router = Router();

router.use('/health', healthRoutes);
router.use('/auth', authRoutes);
router.use('/admin', adminRoutes);
router.use('/rounds', roundRoutes);
router.use('/companies', companyRoutes);
router.use('/resources', resourceRoutes);
router.use('/posts', postRoutes);
router.use('/site-settings', siteSettingsRoutes);

export default router;
