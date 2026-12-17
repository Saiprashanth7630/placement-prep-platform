import { Prisma } from '@prisma/client';
import { prisma } from '../config/prisma';
import { AppError } from '../middleware/errorHandler';
import type { CreateRoundInput, UpdateRoundInput } from '../validators/round.validator';

export interface PublicRoundSummary {
  id: number;
  slug: string;
  name: string;
  summary: string;
  orderIndex: number;
  updatedAt: Date;
}

export interface RoundResourceSummary {
  id: number;
  title: string;
  description: string;
  category: string;
  requiresLogin: boolean;
  createdAt: Date;
}

export interface PublicRoundDetail extends PublicRoundSummary {
  content: string;
  resources: RoundResourceSummary[];
}

export interface AdminRoundRecord extends PublicRoundSummary {
  content: string;
  published: boolean;
}

function isPrismaKnownError(error: unknown, code: string): boolean {
  return error instanceof Prisma.PrismaClientKnownRequestError && error.code === code;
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

export async function getPublishedRoundBySlug(slug: string): Promise<PublicRoundDetail> {
  const round = await prisma.round.findFirst({
    where: { slug, published: true },
    select: {
      id: true,
      slug: true,
      name: true,
      summary: true,
      content: true,
      orderIndex: true,
      updatedAt: true,
      resources: {
        where: { published: true },
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          title: true,
          description: true,
          category: true,
          requiresLogin: true,
          createdAt: true,
        },
      },
    },
  });

  if (!round) {
    throw new AppError('Round not found', 404);
  }

  return round;
}

export async function getAllRoundsAdmin(): Promise<AdminRoundRecord[]> {
  return prisma.round.findMany({
    orderBy: { orderIndex: 'asc' },
    select: {
      id: true,
      slug: true,
      name: true,
      summary: true,
      content: true,
      orderIndex: true,
      published: true,
      updatedAt: true,
    },
  });
}

export async function createRound(input: CreateRoundInput): Promise<AdminRoundRecord> {
  try {
    return await prisma.round.create({
      data: input,
      select: {
        id: true,
        slug: true,
        name: true,
        summary: true,
        content: true,
        orderIndex: true,
        published: true,
        updatedAt: true,
      },
    });
  } catch (error) {
    if (isPrismaKnownError(error, 'P2002')) {
      throw new AppError('A round with this slug already exists', 409);
    }
    throw error;
  }
}

export async function updateRound(
  id: number,
  input: UpdateRoundInput
): Promise<AdminRoundRecord> {
  try {
    return await prisma.round.update({
      where: { id },
      data: input,
      select: {
        id: true,
        slug: true,
        name: true,
        summary: true,
        content: true,
        orderIndex: true,
        published: true,
        updatedAt: true,
      },
    });
  } catch (error) {
    if (isPrismaKnownError(error, 'P2002')) {
      throw new AppError('A round with this slug already exists', 409);
    }
    if (isPrismaKnownError(error, 'P2025')) {
      throw new AppError('Round not found', 404);
    }
    throw error;
  }
}

export async function deleteRound(id: number): Promise<void> {
  try {
    await prisma.round.delete({
      where: { id },
    });
  } catch (error) {
    if (isPrismaKnownError(error, 'P2025')) {
      throw new AppError('Round not found', 404);
    }
    throw error;
  }
}
