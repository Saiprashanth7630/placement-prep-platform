import { Router } from 'express';
import { listPosts } from '../controllers/post.controller';

const router = Router();

router.get('/', listPosts);

export default router;
