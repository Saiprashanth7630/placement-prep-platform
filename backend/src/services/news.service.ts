import { NewsSourceKind, PostType, Prisma } from '@prisma/client';
import { prisma } from '../config/prisma';
import { AppError } from '../middleware/errorHandler';
import { assertSafePublicUrl } from '../utils/ssrf';
import type {
  CreateNewsSourceInput,
  ListAdminNewsItemsQuery,
  ListPublicNewsQuery,
  UpdateNewsConfigInput,
  UpdateNewsItemInput,
  UpdateNewsSourceInput,
} from '../validators/news.validator';
import { getOrCreateNewsConfig } from './newsIngest';

export interface PublicNewsItem {
  id: number;
  slug: string;
  title: string;
  excerpt: string | null;
  coverUrl: string | null;
  sourceUrl: string | null;
  sourceName: string | null;
  pinned: boolean;
  publishedAt: Date | null;
  createdAt: Date;
}

export interface AdminNewsItem extends PublicNewsItem {
  published: boolean;
  newsSourceId: number | null;
}

export interface NewsSourceRecord {
  id: number;
  name: string;
  feedUrl: string;
  kind: NewsSourceKind;
  enabled: boolean;
  lastFetchedAt: Date | null;
  lastStatus: string | null;
  lastError: string | null;
  createdAt: Date;
}

export interface NewsConfigRecord {
  id: number;
  includeKeywords: string;
  excludeKeywords: string;
  maxAgeDays: number;
  retentionDays: number;
  maxPerSourcePerRun: number;
}

function isPrismaKnownError(error: unknown, code: string): boolean {
  return error instanceof Prisma.PrismaClientKnownRequestError && error.code === code;
}

const NEWS_ITEM_SELECT = {
  id: true,
  slug: true,
  title: true,
  excerpt: true,
  coverUrl: true,
  sourceUrl: true,
  sourceName: true,
  pinned: true,
  publishedAt: true,
  createdAt: true,
} as const;

export async function getPublicNews(query: ListPublicNewsQuery): Promise<{
  items: PublicNewsItem[];
  total: number;
  page: number;
  pageSize: number;
  lastUpdated: Date | null;
}> {
  const search = query.search?.trim();
  const source = query.source?.trim();

  const where: Prisma.PostWhereInput = {
    type: PostType.AI_NEWS,
    published: true,
    ...(source ? { sourceName: source } : {}),
    ...(search
      ? {
          OR: [{ title: { contains: search } }, { excerpt: { contains: search } }],
        }
      : {}),
  };

  const skip = (query.page - 1) * query.pageSize;

  const [items, total, latestSuccessfulSource] = await Promise.all([
    prisma.post.findMany({
      where,
      orderBy: [{ pinned: 'desc' }, { publishedAt: 'desc' }, { createdAt: 'desc' }],
      skip,
      take: query.pageSize,
      select: NEWS_ITEM_SELECT,
    }),
    prisma.post.count({ where }),
    prisma.newsSource.findFirst({
      where: {
        lastStatus: 'ok',
        lastFetchedAt: { not: null },
      },
      orderBy: { lastFetchedAt: 'desc' },
      select: { lastFetchedAt: true },
    }),
  ]);

  return {
    items,
    total,
    page: query.page,
    pageSize: query.pageSize,
    lastUpdated: latestSuccessfulSource?.lastFetchedAt ?? null,
  };
}

export async function getEnabledNewsSourceNames(): Promise<string[]> {
  const sources = await prisma.newsSource.findMany({
    where: { enabled: true },
    orderBy: { name: 'asc' },
    select: { name: true },
  });

  return Array.from(new Set(sources.map((s) => s.name)));
}

export async function listNewsSourcesAdmin(): Promise<NewsSourceRecord[]> {
  return prisma.newsSource.findMany({
    orderBy: { createdAt: 'asc' },
    select: {
      id: true,
      name: true,
      feedUrl: true,
      kind: true,
      enabled: true,
      lastFetchedAt: true,
      lastStatus: true,
      lastError: true,
      createdAt: true,
    },
  });
}

export async function createNewsSourceAdmin(
  input: CreateNewsSourceInput
): Promise<NewsSourceRecord> {
  await assertSafePublicUrl(input.feedUrl, { requireHttps: true });

  try {
    return await prisma.newsSource.create({
      data: {
        name: input.name,
        feedUrl: input.feedUrl,
        kind: input.kind,
        enabled: input.enabled,
      },
    });
  } catch (error) {
    if (isPrismaKnownError(error, 'P2002')) {
      throw new AppError('A news source with this feed URL already exists', 409);
    }
    throw error;
  }
}

export async function updateNewsSourceAdmin(
  id: number,
  input: UpdateNewsSourceInput
): Promise<NewsSourceRecord> {
  if (input.feedUrl !== undefined) {
    await assertSafePublicUrl(input.feedUrl, { requireHttps: true });
  }

  try {
    return await prisma.newsSource.update({
      where: { id },
      data: input,
    });
  } catch (error) {
    if (isPrismaKnownError(error, 'P2002')) {
      throw new AppError('A news source with this feed URL already exists', 409);
    }
    if (isPrismaKnownError(error, 'P2025')) {
      throw new AppError('News source not found', 404);
    }
    throw error;
  }
}

export async function deleteNewsSourceAdmin(id: number): Promise<void> {
  try {
    await prisma.newsSource.delete({ where: { id } });
  } catch (error) {
    if (isPrismaKnownError(error, 'P2025')) {
      throw new AppError('News source not found', 404);
    }
    throw error;
  }
}

export async function getNewsConfigAdmin(): Promise<NewsConfigRecord> {
  return getOrCreateNewsConfig();
}

export async function updateNewsConfigAdmin(
  input: UpdateNewsConfigInput
): Promise<NewsConfigRecord> {
  return prisma.newsConfig.upsert({
    where: { id: 1 },
    update: input,
    create: {
      id: 1,
      ...input,
    },
  });
}

export async function listNewsItemsAdmin(query: ListAdminNewsItemsQuery): Promise<{
  items: AdminNewsItem[];
  pagination: {
    page: number;
    pageSize: number;
    total: number;
    totalPages: number;
  };
}> {
  const search = query.search?.trim();
  const source = query.source?.trim();

  const where: Prisma.PostWhereInput = {
    type: PostType.AI_NEWS,
    ...(query.status === 'published'
      ? { published: true }
      : query.status === 'hidden'
        ? { published: false }
        : {}),
    ...(source ? { sourceName: source } : {}),
    ...(search
      ? {
          OR: [{ title: { contains: search } }, { excerpt: { contains: search } }],
        }
      : {}),
  };

  const total = await prisma.post.count({ where });
  const totalPages = Math.max(1, Math.ceil(total / query.pageSize));
  const safePage = Math.min(query.page, totalPages);
  const skip = (safePage - 1) * query.pageSize;

  const items = await prisma.post.findMany({
    where,
    orderBy: [{ pinned: 'desc' }, { publishedAt: 'desc' }, { createdAt: 'desc' }],
    skip,
    take: query.pageSize,
    select: {
      ...NEWS_ITEM_SELECT,
      published: true,
      newsSourceId: true,
    },
  });

  return {
    items,
    pagination: {
      page: safePage,
      pageSize: query.pageSize,
      total,
      totalPages,
    },
  };
}

export async function updateNewsItemAdmin(
  id: number,
  input: UpdateNewsItemInput
): Promise<AdminNewsItem> {
  const existing = await prisma.post.findFirst({
    where: { id, type: PostType.AI_NEWS },
    select: { id: true },
  });

  if (!existing) {
    throw new AppError('News item not found', 404);
  }

  return prisma.post.update({
    where: { id },
    data: input,
    select: {
      ...NEWS_ITEM_SELECT,
      published: true,
      newsSourceId: true,
    },
  });
}

export async function deleteNewsItemAdmin(id: number): Promise<void> {
  const existing = await prisma.post.findFirst({
    where: { id, type: PostType.AI_NEWS },
    select: { id: true },
  });

  if (!existing) {
    throw new AppError('News item not found', 404);
  }

  await prisma.post.delete({ where: { id } });
}
