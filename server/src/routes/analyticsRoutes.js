import { Router } from 'express';
import { getDashboardAnalytics } from '../controllers/analyticsController.js';
import { requireAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { budgetQuerySchema } from '../validators/budgetValidators.js';

const router = Router();

router.use(requireAuth);

router.get('/dashboard', validate({ query: budgetQuerySchema }), getDashboardAnalytics);

export default router;
