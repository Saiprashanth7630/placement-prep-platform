import { Router } from 'express';
import { downloadResource, listResources } from '../controllers/resource.controller';
import { optionalAuth } from '../middleware/auth';

const router = Router();

router.get('/', listResources);
router.get('/:id/download', optionalAuth, downloadResource);

export default router;
