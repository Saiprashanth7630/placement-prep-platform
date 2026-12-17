import { Router } from 'express';
import { listRounds } from '../controllers/round.controller';

const router = Router();

router.get('/', listRounds);

export default router;
