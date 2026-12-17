import { Router } from 'express';
import { getCompanyBySlug, listCompanies } from '../controllers/company.controller';

const router = Router();

router.get('/', listCompanies);
router.get('/:slug', getCompanyBySlug);

export default router;
