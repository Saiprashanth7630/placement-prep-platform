import { PostType } from '@prisma/client';
import { z } from 'zod';

export const listPostsQuerySchema = z.object({
  type: z.nativeEnum(PostType).optional(),
  limit: z.coerce.number().int().min(1).max(50).optional(),
});

export type ListPostsQuery = z.infer<typeof listPostsQuerySchema>;
