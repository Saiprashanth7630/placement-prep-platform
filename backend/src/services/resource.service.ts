import path from 'path';
import { Prisma } from '@prisma/client';
import { prisma } from '../config/prisma';
import { AppError } from '../middleware/errorHandler';
import {
  deleteStoredFileQuietly,
  openStoredFile,
  sanitizeBaseFilename,
  storedFileExists,
  type StoredFile,
} from './storage.service';
import {
  uploadedPathnameSchema,
  type CreateResourceInput,
  type ListResourcesQuery,
  type UpdateResourceInput,
} from '../validators/resource.validator';

export interface ResourceRoundRef {
  id: number;
  slug: string;
  name: string;
}

export interface PublicResourceItem {
  id: number;
  title: string;
  description: string;
  category: string;
  fileType: string;
  roundId: number | null;
  round: ResourceRoundRef | null;
  requiresLogin: boolean;
  createdAt: Date;
}

export interface AdminResourceRecord extends PublicResourceItem {
  fileUrl: string;
  published: boolean;
  downloadCount: number;
}

export interface DownloadableResourceFile {
  file: StoredFile;
  downloadFilename: string;
}

function getFileExtensionLabel(fileUrl: string): string {
  const ext = path.extname(fileUrl).replace('.', '').toUpperCase();
  return ext || 'FILE';
}

function isPrismaKnownError(error: unknown, code: string): boolean {
  return error instanceof Prisma.PrismaClientKnownRequestError && error.code === code;
}

const ROUND_SELECT = {
  id: true,
  slug: true,
  name: true,
} as const;

export async function getPublishedResources(
  query: ListResourcesQuery
): Promise<{ resources: PublicResourceItem[]; categories: string[] }> {
  const category = query.category?.trim();

  const [resources, categoryRows] = await Promise.all([
    prisma.resource.findMany({
      where: {
        published: true,
        ...(category ? { category } : {}),
        ...(query.roundId ? { roundId: query.roundId } : {}),
      },
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        title: true,
        description: true,
        category: true,
        fileUrl: true,
        roundId: true,
        round: { select: ROUND_SELECT },
        requiresLogin: true,
        createdAt: true,
      },
    }),
    prisma.resource.findMany({
      where: { published: true },
      distinct: ['category'],
      orderBy: { category: 'asc' },
      select: { category: true },
    }),
  ]);

  return {
    resources: resources.map(({ fileUrl, ...rest }) => ({
      ...rest,
      fileType: getFileExtensionLabel(fileUrl),
    })),
    categories: categoryRows.map((row) => row.category),
  };
}

export async function prepareResourceDownload(
  resourceId: number,
  userId?: number
): Promise<DownloadableResourceFile> {
  const resource = await prisma.resource.findFirst({
    where: { id: resourceId, published: true },
    select: {
      id: true,
      title: true,
      fileUrl: true,
      requiresLogin: true,
    },
  });

  if (!resource) {
    throw new AppError('Resource not found', 404);
  }

  if (resource.requiresLogin && !userId) {
    throw new AppError('Please sign in to download this resource', 401);
  }

  const file = await openStoredFile(resource.fileUrl);
  if (!file) {
    throw new AppError('Resource file is missing on server', 404);
  }

  if (userId) {
    try {
      await prisma.download.create({
        data: {
          userId,
          resourceId: resource.id,
        },
      });
    } catch (error) {
      file.stream.destroy();
      throw error;
    }
  }

  const ext = path.extname(resource.fileUrl).toLowerCase();
  const downloadFilename = `${sanitizeBaseFilename(resource.title)}${ext}`;

  return {
    file,
    downloadFilename,
  };
}

export async function getAllResourcesAdmin(): Promise<AdminResourceRecord[]> {
  const resources = await prisma.resource.findMany({
    orderBy: { createdAt: 'desc' },
    select: {
      id: true,
      title: true,
      description: true,
      category: true,
      fileUrl: true,
      roundId: true,
      round: { select: ROUND_SELECT },
      requiresLogin: true,
      published: true,
      createdAt: true,
      _count: {
        select: { downloads: true },
      },
    },
  });

  return resources.map(({ _count, ...resource }) => ({
    ...resource,
    fileType: getFileExtensionLabel(resource.fileUrl),
    downloadCount: _count.downloads,
  }));
}

async function assertRoundExistsIfProvided(roundId: number | null | undefined): Promise<void> {
  if (!roundId) {
    return;
  }

  const round = await prisma.round.findUnique({
    where: { id: roundId },
    select: { id: true },
  });

  if (!round) {
    throw new AppError('Selected placement round does not exist', 400);
  }
}

async function assertUploadedFileUsable(pathname: string, resourceId?: number): Promise<void> {
  const usedBy = await prisma.resource.findFirst({
    where: { fileUrl: pathname, ...(resourceId ? { id: { not: resourceId } } : {}) },
    select: { id: true },
  });
  if (usedBy) {
    throw new AppError('This file already belongs to another resource', 409);
  }

  if (!(await storedFileExists(pathname))) {
    throw new AppError('Uploaded file was not found. Please upload it again', 400);
  }
}

/** Removes a file uploaded for a request that then failed, unless a resource uses it. */
export async function discardUnusedUpload(rawPathname: unknown): Promise<void> {
  const parsed = uploadedPathnameSchema.safeParse(rawPathname);
  if (!parsed.success) {
    return;
  }

  try {
    const usedBy = await prisma.resource.count({ where: { fileUrl: parsed.data } });
    if (usedBy === 0) {
      await deleteStoredFileQuietly(parsed.data);
    }
  } catch (error) {
    console.error(`Could not check unused upload ${parsed.data}:`, error);
  }
}

export async function createResource(input: CreateResourceInput): Promise<AdminResourceRecord> {
  await assertRoundExistsIfProvided(input.roundId);
  await assertUploadedFileUsable(input.pathname);

  const created = await prisma.resource.create({
    data: {
      title: input.title,
      description: input.description,
      category: input.category,
      fileUrl: input.pathname,
      roundId: input.roundId ?? null,
      requiresLogin: input.requiresLogin,
      published: input.published,
    },
    select: {
      id: true,
      title: true,
      description: true,
      category: true,
      fileUrl: true,
      roundId: true,
      round: { select: ROUND_SELECT },
      requiresLogin: true,
      published: true,
      createdAt: true,
    },
  });

  return {
    ...created,
    fileType: getFileExtensionLabel(created.fileUrl),
    downloadCount: 0,
  };
}

export async function updateResource(
  id: number,
  input: UpdateResourceInput
): Promise<AdminResourceRecord> {
  const existing = await prisma.resource.findUnique({
    where: { id },
    select: { id: true, fileUrl: true },
  });

  if (!existing) {
    throw new AppError('Resource not found', 404);
  }

  if (input.roundId !== undefined) {
    await assertRoundExistsIfProvided(input.roundId);
  }

  if (input.pathname !== undefined) {
    await assertUploadedFileUsable(input.pathname, id);
  }

  const updated = await prisma.resource.update({
    where: { id },
    data: {
      ...(input.title !== undefined ? { title: input.title } : {}),
      ...(input.description !== undefined ? { description: input.description } : {}),
      ...(input.category !== undefined ? { category: input.category } : {}),
      ...(input.roundId !== undefined ? { roundId: input.roundId } : {}),
      ...(input.requiresLogin !== undefined ? { requiresLogin: input.requiresLogin } : {}),
      ...(input.published !== undefined ? { published: input.published } : {}),
      ...(input.pathname !== undefined ? { fileUrl: input.pathname } : {}),
    },
    select: {
      id: true,
      title: true,
      description: true,
      category: true,
      fileUrl: true,
      roundId: true,
      round: { select: ROUND_SELECT },
      requiresLogin: true,
      published: true,
      createdAt: true,
      _count: {
        select: { downloads: true },
      },
    },
  });

  if (existing.fileUrl !== updated.fileUrl) {
    await deleteStoredFileQuietly(existing.fileUrl);
  }

  const { _count, ...resource } = updated;
  return {
    ...resource,
    fileType: getFileExtensionLabel(resource.fileUrl),
    downloadCount: _count.downloads,
  };
}

export async function deleteResource(id: number): Promise<void> {
  try {
    const deleted = await prisma.resource.delete({
      where: { id },
      select: { fileUrl: true },
    });
    await deleteStoredFileQuietly(deleted.fileUrl);
  } catch (error) {
    if (isPrismaKnownError(error, 'P2025')) {
      throw new AppError('Resource not found', 404);
    }
    throw error;
  }
}
