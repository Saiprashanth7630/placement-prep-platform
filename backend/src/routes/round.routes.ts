import { Router } from 'express';
import { getRoundBySlug, listRounds } from '../controllers/round.controller';

const router = Router();

router.get('/', listRounds);
router.get('/:slug', getRoundBySlug);

export default router;
