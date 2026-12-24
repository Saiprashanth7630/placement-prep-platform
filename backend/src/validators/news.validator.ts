import { NewsSourceKind } from '@prisma/client';
import { z } from 'zod';

export const listPublicNewsQuerySchema = z.object({
  search: z.string().trim().max(100, 'Search query is too long').optional(),
  source: z.string().trim().max(120, 'Source filter is too long').optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(24).default(12),
});

export const listAdminNewsItemsQuerySchema = z.object({
  search: z.string().trim().max(100, 'Search query is too long').optional(),
  source: z.string().trim().max(120, 'Source filter is too long').optional(),
  status: z.enum(['all', 'published', 'hidden']).default('all'),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(50).default(20),
});

export const newsIdParamSchema = z.object({
  id: z.coerce.number().int().positive('Invalid ID'),
});

export const createNewsSourceSchema = z.object({
  name: z.string().trim().min(1, 'Name is required').max(120, 'Name is too long'),
  feedUrl: z
    .string()
    .trim()
    .min(1, 'Feed URL is required')
    .max(500, 'Feed URL is too long')
    .url('Feed URL must be a valid URL')
    .refine((url) => url.startsWith('https://'), 'Feed URL must start with https://'),
  kind: z.nativeEnum(NewsSourceKind).default(NewsSourceKind.RSS),
  enabled: z.boolean().default(true),
});

export const updateNewsSourceSchema = createNewsSourceSchema
  .partial()
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one field must be provided to update',
  });

export const updateNewsConfigSchema = z.object({
  includeKeywords: z
    .string()
    .trim()
    .min(1, 'Include keywords are required')
    .max(2000, 'Include keywords must be at most 2000 characters'),
  excludeKeywords: z
    .string()
    .trim()
    .max(2000, 'Exclude keywords must be at most 2000 characters'),
  maxAgeDays: z.coerce
    .number()
    .int('Max age days must be a whole number')
    .min(1, 'Max age days must be at least 1')
    .max(90, 'Max age days must be at most 90'),
  retentionDays: z.coerce
    .number()
    .int('Retention days must be a whole number')
    .min(7, 'Retention days must be at least 7')
    .max(365, 'Retention days must be at most 365'),
  maxPerSourcePerRun: z.coerce
    .number()
    .int('Max per source must be a whole number')
    .min(1, 'Max per source must be at least 1')
    .max(50, 'Max per source must be at most 50'),
});

export const updateNewsItemSchema = z
  .object({
    published: z.boolean().optional(),
    pinned: z.boolean().optional(),
  })
  .refine((data) => data.published !== undefined || data.pinned !== undefined, {
    message: 'Provide published or pinned to update',
  });

export type ListPublicNewsQuery = z.infer<typeof listPublicNewsQuerySchema>;
export type ListAdminNewsItemsQuery = z.infer<typeof listAdminNewsItemsQuerySchema>;
export type CreateNewsSourceInput = z.infer<typeof createNewsSourceSchema>;
export type UpdateNewsSourceInput = z.infer<typeof updateNewsSourceSchema>;
export type UpdateNewsConfigInput = z.infer<typeof updateNewsConfigSchema>;
export type UpdateNewsItemInput = z.infer<typeof updateNewsItemSchema>;
