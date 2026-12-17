import type { Role } from '@prisma/client';
import { prisma } from '../config/prisma';
import type {
  ListUsersQuery,
  SignupsQuery,
  TopResourcesQuery,
} from '../validators/admin.validator';

export interface AdminOverviewStats {
  totalUsers: number;
  totalDownloads: number;
  newUsersLast7Days: number;
  newUsersLast30Days: number;
  totalCompanies: number;
  totalResources: number;
  totalRounds: number;
}

export interface SignupDayPoint {
  date: string;
  count: number;
}

export interface TopResourceStat {
  id: number;
  title: string;
  category: string;
  requiresLogin: boolean;
  published: boolean;
  downloadCount: number;
}

export interface AdminUserRecord {
  id: number;
  name: string;
  email: string;
  avatarUrl: string | null;
  role: Role;
  createdAt: Date;
  lastLoginAt: Date;
  downloadCount: number;
}

export interface PaginatedUsersResult {
  users: AdminUserRecord[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

function getStartOfUtcDayDaysAgo(daysAgo: number): Date {
  const now = new Date();
  return new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - daysAgo, 0, 0, 0, 0)
  );
}

function formatUtcDateKey(date: Date): string {
  return date.toISOString().slice(0, 10);
}

export async function getOverviewStats(): Promise<AdminOverviewStats> {
  const now = Date.now();
  const sevenDaysAgo = new Date(now - 7 * 24 * 60 * 60 * 1000);
  const thirtyDaysAgo = new Date(now - 30 * 24 * 60 * 60 * 1000);

  const [
    totalUsers,
    totalDownloads,
    newUsersLast7Days,
    newUsersLast30Days,
    totalCompanies,
    totalResources,
    totalRounds,
  ] = await Promise.all([
    prisma.user.count(),
    prisma.download.count(),
    prisma.user.count({ where: { createdAt: { gte: sevenDaysAgo } } }),
    prisma.user.count({ where: { createdAt: { gte: thirtyDaysAgo } } }),
    prisma.company.count(),
    prisma.resource.count(),
    prisma.round.count(),
  ]);

  return {
    totalUsers,
    totalDownloads,
    newUsersLast7Days,
    newUsersLast30Days,
    totalCompanies,
    totalResources,
    totalRounds,
  };
}

export async function getSignupsPerDay(
  query: SignupsQuery
): Promise<{ range: SignupsQuery['range']; series: SignupDayPoint[] }> {
  const rangeDaysMap: Record<SignupsQuery['range'], number> = {
    '7d': 7,
    '14d': 14,
    '30d': 30,
    '90d': 90,
  };

  const days = rangeDaysMap[query.range];
  const startDate = getStartOfUtcDayDaysAgo(days - 1);

  const users = await prisma.user.findMany({
    where: {
      createdAt: { gte: startDate },
    },
    select: {
      createdAt: true,
    },
    orderBy: { createdAt: 'asc' },
  });

  const countsByDate = new Map<string, number>();
  for (let i = 0; i < days; i += 1) {
    const dayDate = new Date(startDate.getTime() + i * 24 * 60 * 60 * 1000);
    countsByDate.set(formatUtcDateKey(dayDate), 0);
  }

  for (const user of users) {
    const key = formatUtcDateKey(user.createdAt);
    const current = countsByDate.get(key);
    if (current !== undefined) {
      countsByDate.set(key, current + 1);
    }
  }

  const series: SignupDayPoint[] = Array.from(countsByDate.entries()).map(
    ([date, count]) => ({
      date,
      count,
    })
  );

  return {
    range: query.range,
    series,
  };
}

export async function getTopResources(
  query: TopResourcesQuery
): Promise<TopResourceStat[]> {
  const resources = await prisma.resource.findMany({
    orderBy: [{ downloads: { _count: 'desc' } }, { createdAt: 'desc' }],
    take: query.limit,
    select: {
      id: true,
      title: true,
      category: true,
      requiresLogin: true,
      published: true,
      _count: {
        select: { downloads: true },
      },
    },
  });

  return resources.map(({ _count, ...resource }) => ({
    ...resource,
    downloadCount: _count.downloads,
  }));
}

export async function getUsersPaginated(
  query: ListUsersQuery
): Promise<PaginatedUsersResult> {
  const search = query.search?.trim();
  const where = search
    ? {
        OR: [{ name: { contains: search } }, { email: { contains: search } }],
      }
    : undefined;

  const total = await prisma.user.count({ where });
  const totalPages = Math.max(1, Math.ceil(total / query.limit));
  const safePage = Math.min(query.page, totalPages);
  const skip = (safePage - 1) * query.limit;

  const users = await prisma.user.findMany({
    where,
    orderBy: { createdAt: 'desc' },
    skip,
    take: query.limit,
    select: {
      id: true,
      name: true,
      email: true,
      avatarUrl: true,
      role: true,
      createdAt: true,
      lastLoginAt: true,
      _count: {
        select: { downloads: true },
      },
    },
  });

  return {
    users: users.map(({ _count, ...user }) => ({
      ...user,
      downloadCount: _count.downloads,
    })),
    pagination: {
      page: safePage,
      limit: query.limit,
      total,
      totalPages,
    },
  };
}
