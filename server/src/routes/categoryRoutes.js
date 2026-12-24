import { Router } from 'express';
import {
  createCategory,
  deleteCategory,
  listCategories,
  updateCategory,
} from '../controllers/categoryController.js';
import { requireAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import {
  createCategorySchema,
  idParamSchema,
  listCategoryQuerySchema,
  updateCategorySchema,
} from '../validators/categoryValidators.js';

const router = Router();

router.use(requireAuth);

router.get('/', validate({ query: listCategoryQuerySchema }), listCategories);
router.post('/', validate({ body: createCategorySchema }), createCategory);
router.patch(
  '/:id',
  validate({ params: idParamSchema, body: updateCategorySchema }),
  updateCategory
);
router.delete('/:id', validate({ params: idParamSchema }), deleteCategory);

export default router;
