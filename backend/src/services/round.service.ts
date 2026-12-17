import { prisma } from '../config/prisma';

export interface PublicRoundSummary {
  id: number;
  slug: string;
  name: string;
  summary: string;
  orderIndex: number;
  updatedAt: Date;
}

export async function getPublishedRounds(): Promise<PublicRoundSummary[]> {
  return prisma.round.findMany({
    where: { published: true },
    orderBy: { orderIndex: 'asc' },
    select: {
      id: true,
      slug: true,
      name: true,
      summary: true,
      orderIndex: true,
      updatedAt: true,
    },
  });
}
