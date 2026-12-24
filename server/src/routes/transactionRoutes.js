import { Router } from 'express';
import {
  createTransaction,
  deleteTransaction,
  exportTransactionsCsv,
  getTransaction,
  listTransactions,
  updateTransaction,
} from '../controllers/transactionController.js';
import { requireAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { idParamSchema } from '../validators/categoryValidators.js';
import {
  createTransactionSchema,
  listTransactionQuerySchema,
  updateTransactionSchema,
} from '../validators/transactionValidators.js';

const router = Router();

router.use(requireAuth);

router.get('/export', validate({ query: listTransactionQuerySchema }), exportTransactionsCsv);
router.get('/', validate({ query: listTransactionQuerySchema }), listTransactions);
router.post('/', validate({ body: createTransactionSchema }), createTransaction);
router.get('/:id', validate({ params: idParamSchema }), getTransaction);
router.patch(
  '/:id',
  validate({ params: idParamSchema, body: updateTransactionSchema }),
  updateTransaction
);
router.delete('/:id', validate({ params: idParamSchema }), deleteTransaction);

export default router;
