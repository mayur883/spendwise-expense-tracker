import { z } from 'zod';

const objectIdRegex = /^[0-9a-fA-F]{24}$/;

export const idParamSchema = z.object({
  id: z.string().regex(objectIdRegex, 'Invalid identifier format'),
});

export const createCategorySchema = z.object({
  name: z.string().trim().min(2, 'Category name must be at least 2 characters').max(40),
  type: z.enum(['expense', 'income']),
  color: z
    .string()
    .regex(/^#[0-9a-fA-F]{6}$/, 'Color must be a valid hex code (e.g. #10b981)')
    .optional()
    .default('#10b981'),
  icon: z.string().trim().min(1).max(30).optional().default('tag'),
});

export const updateCategorySchema = createCategorySchema
  .omit({ type: true })
  .partial()
  .refine((data) => Object.keys(data).length > 0, {
    message: 'Provide at least one category field to update.',
  });

export const listCategoryQuerySchema = z.object({
  type: z.enum(['expense', 'income']).optional(),
});
