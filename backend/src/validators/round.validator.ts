import { z } from 'zod';

const slugRegex = /^[a-z0-9-]+$/;

export const roundSlugParamSchema = z.object({
  slug: z
    .string()
    .trim()
    .min(1, 'Round slug is required')
    .max(64, 'Round slug is too long')
    .regex(slugRegex, 'Round slug must contain only lowercase letters, numbers, and hyphens'),
});

export const roundIdParamSchema = z.object({
  id: z.coerce.number().int().positive('Invalid round ID'),
});

export const createRoundSchema = z.object({
  slug: z
    .string()
    .trim()
    .min(1, 'Slug is required')
    .max(64, 'Slug is too long')
    .regex(slugRegex, 'Slug must contain only lowercase letters, numbers, and hyphens'),
  name: z.string().trim().min(1, 'Name is required').max(120, 'Name is too long'),
  summary: z.string().trim().min(1, 'Summary is required').max(2000, 'Summary is too long'),
  content: z.string().trim().min(1, 'Content is required'),
  orderIndex: z.coerce.number().int().min(0).default(0),
  published: z.boolean().default(true),
});

export const updateRoundSchema = createRoundSchema
  .partial()
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one field must be provided to update',
  });

export type CreateRoundInput = z.infer<typeof createRoundSchema>;
export type UpdateRoundInput = z.infer<typeof updateRoundSchema>;
