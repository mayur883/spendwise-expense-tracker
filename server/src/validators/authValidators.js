import { z } from 'zod';
import { SUPPORTED_CURRENCIES } from '../models/User.js';

export const registerSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(80),
  email: z.string().trim().email('Please provide a valid email address').toLowerCase(),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .max(128, 'Password is too long'),
  currency: z.enum(SUPPORTED_CURRENCIES).optional().default('USD'),
});

export const loginSchema = z.object({
  email: z.string().trim().email('Please provide a valid email address').toLowerCase(),
  password: z.string().min(1, 'Password is required'),
});

export const updateProfileSchema = z
  .object({
    name: z.string().trim().min(2, 'Name must be at least 2 characters').max(80).optional(),
    currency: z.enum(SUPPORTED_CURRENCIES).optional(),
    monthlyBudgetGoal: z.coerce
      .number()
      .finite()
      .min(0, 'Monthly budget goal cannot be negative')
      .max(10_000_000, 'Monthly budget goal is unrealistically large')
      .optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'Provide at least one profile field to update.',
  });
