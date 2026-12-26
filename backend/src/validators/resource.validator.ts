import { z } from 'zod';
import { MAX_RESOURCE_UPLOAD_BYTES, RESOURCE_PATH_REGEX } from '../services/storage.service';

export const uploadedPathnameSchema = z
  .string({ required_error: 'Resource file (PDF, ZIP, or DOCX) is required' })
  .max(191, 'Invalid uploaded file path')
  .regex(RESOURCE_PATH_REGEX, 'Invalid uploaded file path');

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

export const resourceUploadTokenSchema = z.object({
  filename: z
    .string()
    .trim()
    .min(1, 'File name is required')
    .max(255, 'File name is too long')
    .regex(/\.(pdf|zip|docx)$/i, 'Only PDF, ZIP, and DOCX files are allowed'),
  size: z
    .number()
    .int()
    .positive('File is empty')
    .max(MAX_RESOURCE_UPLOAD_BYTES, 'File size must be 10 MB or smaller'),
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
  requiresLogin: z.boolean().default(true),
  published: z.boolean().default(true),
  pathname: uploadedPathnameSchema,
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
    requiresLogin: z.boolean().optional(),
    published: z.boolean().optional(),
    pathname: uploadedPathnameSchema.optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'Provide at least one field or file to update',
  });

export type ListResourcesQuery = z.infer<typeof listResourcesQuerySchema>;
export type CreateResourceInput = z.infer<typeof createResourceSchema>;
export type UpdateResourceInput = z.infer<typeof updateResourceSchema>;
