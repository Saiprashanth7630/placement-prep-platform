import { Router } from 'express';
import {
  listPublicNews,
  listPublicNewsSources,
} from '../controllers/news.controller';

const router = Router();

router.get('/', listPublicNews);
router.get('/sources', listPublicNewsSources);

export default router;
