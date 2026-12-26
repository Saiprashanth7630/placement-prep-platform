import path from 'path';
import { prisma } from '../config/prisma';
import { AppError } from '../middleware/errorHandler';
import type { UpdateSiteSettingsInput } from '../validators/siteSettings.validator';
import {
  deleteStoredFileQuietly,
  getSitePhotoPath,
  openStoredFile,
  type StoredFile,
} from './storage.service';

export const SITE_PHOTO_API_PREFIX = '/api/site-settings/photo/';

export const DEFAULT_SITE_SETTINGS = {
  displayName: 'Saiprashanth',
  tagline: 'Clear, structured campus placement prep—from Online Assessments to HR offers.',
  bio: 'I share practical placement strategies, interview breakdowns, and tech insights on Instagram and YouTube. This platform brings all of those guides, company experiences, and downloadable sheets together in one distraction-free place.',
  photoUrl: null as string | null,
  youtubeUrl: 'https://www.youtube.com',
  instagramUrl: 'https://www.instagram.com',
};

export interface SiteSettingsRecord {
  id: number;
  displayName: string;
  tagline: string;
  bio: string;
  photoUrl: string | null;
  youtubeUrl: string | null;
  instagramUrl: string | null;
  updatedAt: Date;
}

const SITE_SETTINGS_SELECT = {
  id: true,
  displayName: true,
  tagline: true,
  bio: true,
  photoUrl: true,
  youtubeUrl: true,
  instagramUrl: true,
  updatedAt: true,
} as const;

export function buildUploadedPhotoUrl(filename: string): string {
  return `${SITE_PHOTO_API_PREFIX}${path.basename(filename)}`;
}

export async function getSiteSettings(): Promise<SiteSettingsRecord> {
  const existing = await prisma.siteSettings.findUnique({
    where: { id: 1 },
    select: SITE_SETTINGS_SELECT,
  });

  if (existing) {
    return existing;
  }

  return prisma.siteSettings.upsert({
    where: { id: 1 },
    update: {},
    create: {
      id: 1,
      ...DEFAULT_SITE_SETTINGS,
    },
    select: SITE_SETTINGS_SELECT,
  });
}

export async function updateSiteSettings(
  input: UpdateSiteSettingsInput
): Promise<SiteSettingsRecord> {
  const previous = await prisma.siteSettings.findUnique({
    where: { id: 1 },
    select: { photoUrl: true },
  });

  const updated = await prisma.siteSettings.upsert({
    where: { id: 1 },
    update: {
      displayName: input.displayName,
      tagline: input.tagline,
      bio: input.bio,
      photoUrl: input.photoUrl,
      youtubeUrl: input.youtubeUrl,
      instagramUrl: input.instagramUrl,
    },
    create: {
      id: 1,
      displayName: input.displayName,
      tagline: input.tagline,
      bio: input.bio,
      photoUrl: input.photoUrl,
      youtubeUrl: input.youtubeUrl,
      instagramUrl: input.instagramUrl,
    },
    select: SITE_SETTINGS_SELECT,
  });

  if (
    previous?.photoUrl &&
    previous.photoUrl.startsWith(SITE_PHOTO_API_PREFIX) &&
    previous.photoUrl !== updated.photoUrl
  ) {
    const oldFilename = previous.photoUrl.slice(SITE_PHOTO_API_PREFIX.length);
    await deleteStoredFileQuietly(getSitePhotoPath(oldFilename));
  }

  return updated;
}

export async function openSitePhoto(filename: string): Promise<StoredFile> {
  const photo = await openStoredFile(getSitePhotoPath(filename));
  if (!photo) {
    throw new AppError('Photo not found', 404);
  }

  return photo;
}
