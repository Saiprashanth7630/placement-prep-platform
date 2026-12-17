import { z } from 'zod';

const formBooleanSchema = z.preprocess((val) => {
  if (typeof val === 'boolean') {
    return val;
  }
  if (typeof val === 'string') {
    const normalized = val.trim().toLowerCase();
    if (normalized === 'true' || normalized === '1') {
      return true;
    }
    if (normalized === 'false' || normalized === '0') {
      return false;
    }
  }
  return val;
}, z.boolean());

const optionalRoundIdSchema = z
  .preprocess(
    (val) => (val === '' || val === null || val === undefined ? null : val),
    z.coerce.number().int().positive('Invalid round ID').nullable()
  )
  .optional();

export const listResourcesQuerySchema = z.object({
  category: z.string().trim().max(60, 'Category is too long').optional(),
  roundId: z.coerce.number().int().positive('Invalid round ID').optional(),
});

export const resourceIdParamSchema = z.object({
  id: z.coerce.number().int().positive('Invalid resource ID'),
});

export const createResourceSchema = z.object({
  title: z.string().trim().min(1, 'Title is required').max(160, 'Title is too long'),
  description: z
    .string()
    .trim()
    .min(1, 'Description is required')
    .max(2000, 'Description is too long'),
  category: z
    .string()
    .trim()
    .min(1, 'Category is required')
    .max(60, 'Category is too long'),
  roundId: optionalRoundIdSchema,
  requiresLogin: formBooleanSchema.default(true),
  published: formBooleanSchema.default(true),
});

export const updateResourceSchema = z
  .object({
    title: z.string().trim().min(1, 'Title is required').max(160, 'Title is too long').optional(),
    description: z
      .string()
      .trim()
      .min(1, 'Description is required')
      .max(2000, 'Description is too long')
      .optional(),
    category: z
      .string()
      .trim()
      .min(1, 'Category is required')
      .max(60, 'Category is too long')
      .optional(),
    roundId: optionalRoundIdSchema,
    requiresLogin: formBooleanSchema.optional(),
    published: formBooleanSchema.optional(),
  });

export type ListResourcesQuery = z.infer<typeof listResourcesQuerySchema>;
export type CreateResourceInput = z.infer<typeof createResourceSchema>;
export type UpdateResourceInput = z.infer<typeof updateResourceSchema>;
