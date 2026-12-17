import type { PostType } from '@prisma/client';
import { prisma } from '../config/prisma';
import type { ListPostsQuery } from '../validators/post.validator';

export interface PublicPostSummary {
  id: number;
  slug: string;
  type: PostType;
  title: string;
  excerpt: string | null;
  coverUrl: string | null;
  sourceUrl: string | null;
  publishedAt: Date | null;
  createdAt: Date;
}

export async function getPublishedPosts(
  query: ListPostsQuery
): Promise<PublicPostSummary[]> {
  return prisma.post.findMany({
    where: {
      published: true,
      ...(query.type ? { type: query.type } : {}),
    },
    orderBy: [{ publishedAt: 'desc' }, { createdAt: 'desc' }],
    ...(query.limit ? { take: query.limit } : {}),
    select: {
      id: true,
      slug: true,
      type: true,
      title: true,
      excerpt: true,
      coverUrl: true,
      sourceUrl: true,
      publishedAt: true,
      createdAt: true,
    },
  });
}
