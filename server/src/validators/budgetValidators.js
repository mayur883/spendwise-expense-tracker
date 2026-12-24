import { z } from 'zod';

const objectIdRegex = /^[0-9a-fA-F]{24}$/;
const monthRegex = /^\d{4}-(0[1-9]|1[0-2])$/;

export const upsertBudgetSchema = z.object({
  categoryId: z.string().regex(objectIdRegex, 'Please select a valid category'),
  month: z.string().regex(monthRegex, 'Month must be in YYYY-MM format'),
  limit: z.coerce
    .number()
    .finite()
    .min(1, 'Budget limit must be at least 1')
    .max(10_000_000, 'Budget limit exceeds maximum'),
});

export const budgetQuerySchema = z.object({
  month: z.string().regex(monthRegex, 'Month must be in YYYY-MM format').optional(),
});

export const copyBudgetSchema = z.object({
  sourceMonth: z.string().regex(monthRegex, 'Source month must be in YYYY-MM format'),
  targetMonth: z.string().regex(monthRegex, 'Target month must be in YYYY-MM format'),
});
