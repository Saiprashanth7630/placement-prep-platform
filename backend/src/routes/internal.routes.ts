import { Router } from 'express';
import { triggerInternalIngest } from '../controllers/news.controller';
import { internalIngestLimiter } from '../middleware/rateLimit';

const router = Router();

router.post('/ingest', internalIngestLimiter, triggerInternalIngest);

export default router;
