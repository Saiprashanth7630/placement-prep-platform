import { z } from 'zod';

export const signupsQuerySchema = z.object({
  range: z.enum(['7d', '14d', '30d', '90d']).default('30d'),
});

export const topResourcesQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(25).default(10),
});

export const listUsersQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  search: z.string().trim().max(100, 'Search query is too long').optional(),
});

export type SignupsQuery = z.infer<typeof signupsQuerySchema>;
export type TopResourcesQuery = z.infer<typeof topResourcesQuerySchema>;
export type ListUsersQuery = z.infer<typeof listUsersQuerySchema>;
