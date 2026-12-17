import { Router } from 'express';
import { getMe, googleLogin, logout } from '../controllers/auth.controller';
import { requireAuth } from '../middleware/auth';
import { authGeneralLimiter, googleAuthLimiter } from '../middleware/rateLimit';

const router = Router();

router.use(authGeneralLimiter);

router.post('/google', googleAuthLimiter, googleLogin);
router.get('/me', requireAuth, getMe);
router.post('/logout', requireAuth, logout);

export default router;
