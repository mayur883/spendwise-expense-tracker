import { z } from 'zod';
import { PAYMENT_METHODS } from '../models/Transaction.js';

const objectIdRegex = /^[0-9a-fA-F]{24}$/;
const monthRegex = /^\d{4}-(0[1-9]|1[0-2])$/;

export const createTransactionSchema = z.object({
  categoryId: z.string().regex(objectIdRegex, 'Please select a valid category'),
  type: z.enum(['expense', 'income']),
  title: z.string().trim().min(2, 'Title must be at least 2 characters').max(100),
  amount: z.coerce
    .number()
    .finite()
    .positive('Amount must be greater than zero')
    .max(100_000_000, 'Amount exceeds maximum limit'),
  date: z.coerce.date({ invalid_type_error: 'Please provide a valid date' }),
  paymentMethod: z.enum(PAYMENT_METHODS).optional().default('Card'),
  notes: z.string().trim().max(500).optional().default(''),
  tags: z
    .array(z.string().trim().min(1).max(24))
    .max(8, 'Maximum 8 tags allowed')
    .optional()
    .default([]),
});

export const updateTransactionSchema = createTransactionSchema
  .partial()
  .refine((data) => Object.keys(data).length > 0, {
    message: 'Provide at least one transaction field to update.',
  });

export const listTransactionQuerySchema = z.object({
  type: z.enum(['expense', 'income']).optional(),
  categoryId: z.string().regex(objectIdRegex, 'Invalid category filter').optional(),
  paymentMethod: z.enum(PAYMENT_METHODS).optional(),
  month: z.string().regex(monthRegex, 'Month must be in YYYY-MM format').optional(),
  startDate: z.coerce.date().optional(),
  endDate: z.coerce.date().optional(),
  search: z.string().trim().max(100).optional(),
  sortBy: z.enum(['date', 'amount', 'title', 'createdAt']).optional().default('date'),
  sortOrder: z.enum(['asc', 'desc']).optional().default('desc'),
  page: z.coerce.number().int().min(1).optional().default(1),
  limit: z.coerce.number().int().min(1).max(100).optional().default(15),
});
