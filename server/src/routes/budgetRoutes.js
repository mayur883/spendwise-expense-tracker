import { Router } from 'express';
import {
  copyBudgets,
  deleteBudget,
  listBudgets,
  upsertBudget,
} from '../controllers/budgetController.js';
import { requireAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import {
  budgetQuerySchema,
  copyBudgetSchema,
  upsertBudgetSchema,
} from '../validators/budgetValidators.js';
import { idParamSchema } from '../validators/categoryValidators.js';

const router = Router();

router.use(requireAuth);

router.get('/', validate({ query: budgetQuerySchema }), listBudgets);
router.put('/', validate({ body: upsertBudgetSchema }), upsertBudget);
router.post('/copy', validate({ body: copyBudgetSchema }), copyBudgets);
router.delete('/:id', validate({ params: idParamSchema }), deleteBudget);

export default router;
