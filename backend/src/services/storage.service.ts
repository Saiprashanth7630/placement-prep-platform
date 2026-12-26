import crypto from 'crypto';
import path from 'path';
import { Readable } from 'stream';
import type { ReadableStream as NodeWebReadableStream } from 'stream/web';
import { BlobNotFoundError, del, get, head, put } from '@vercel/blob';
import { generateClientTokenFromReadWriteToken } from '@vercel/blob/client';
import { env } from '../config/env';
import { AppError } from '../middleware/errorHandler';

export const MAX_RESOURCE_UPLOAD_BYTES = 10 * 1024 * 1024; // 10 MB

const UPLOAD_TOKEN_TTL_MS = 10 * 60 * 1000;

export const RESOURCE_PATH_REGEX = /^resources\/[a-z0-9-_]+\.(pdf|zip|docx)$/;
const SITE_PHOTO_PREFIX = 'site-photos/';

const CONTENT_TYPES: Record<string, string> = {
  '.pdf': 'application/pdf',
  '.zip': 'application/zip',
  '.docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
};

export interface StoredFile {
  stream: Readable;
  contentType: string;
}

export interface ResourceUploadTicket {
  pathname: string;
  token: string;
  contentType: string;
}

function requireBlobToken(): string {
  if (!env.BLOB_READ_WRITE_TOKEN) {
    throw new AppError('File storage is not configured', 503);
  }
  return env.BLOB_READ_WRITE_TOKEN;
}

function getContentType(filename: string): string {
  return CONTENT_TYPES[path.extname(filename).toLowerCase()] ?? 'application/octet-stream';
}

export function sanitizeBaseFilename(originalName: string): string {
  const baseName = path.basename(originalName, path.extname(originalName));
  const cleaned = baseName
    .toLowerCase()
    .replace(/[^a-z0-9-_]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);

  return cleaned || 'file';
}

export function buildStoredFilename(originalName: string): string {
  const ext = path.extname(originalName).toLowerCase();
  const safeBase = sanitizeBaseFilename(originalName);
  const uniqueSuffix = `${Date.now()}-${crypto.randomBytes(6).toString('hex')}`;
  return `${safeBase}-${uniqueSuffix}${ext}`;
}

/**
 * Lets the browser upload one file straight to Blob storage. Files must not pass
 * through this server: Vercel rejects request bodies above 4.5 MB.
 */
export async function createResourceUploadTicket(
  originalName: string
): Promise<ResourceUploadTicket> {
  const blobToken = requireBlobToken();
  const pathname = `resources/${buildStoredFilename(originalName)}`;
  const contentType = getContentType(pathname);

  const token = await generateClientTokenFromReadWriteToken({
    token: blobToken,
    pathname,
    allowedContentTypes: [contentType],
    maximumSizeInBytes: MAX_RESOURCE_UPLOAD_BYTES,
    validUntil: Date.now() + UPLOAD_TOKEN_TTL_MS,
  });

  return { pathname, token, contentType };
}

export async function storedFileExists(pathname: string): Promise<boolean> {
  try {
    await head(pathname, { token: requireBlobToken() });
    return true;
  } catch (error) {
    if (error instanceof BlobNotFoundError) {
      return false;
    }
    throw error;
  }
}

export async function openStoredFile(pathname: string): Promise<StoredFile | null> {
  const result = await get(pathname, { access: 'private', token: requireBlobToken() });
  if (!result || result.statusCode !== 200) {
    return null;
  }

  return {
    stream: Readable.fromWeb(result.stream as unknown as NodeWebReadableStream<Uint8Array>),
    contentType: getContentType(pathname),
  };
}

export async function saveSitePhoto(originalName: string, data: Buffer): Promise<string> {
  const filename = buildStoredFilename(originalName);
  await put(`${SITE_PHOTO_PREFIX}${filename}`, data, {
    access: 'private',
    contentType: getContentType(filename),
    token: requireBlobToken(),
  });
  return filename;
}

export function getSitePhotoPath(filename: string): string {
  return `${SITE_PHOTO_PREFIX}${path.basename(filename)}`;
}

/** Best-effort cleanup: a leftover file must not fail the request that triggered it. */
export async function deleteStoredFileQuietly(pathname: string): Promise<void> {
  try {
    await del(pathname, { token: requireBlobToken() });
  } catch (error) {
    console.error(`Could not delete stored file ${pathname}:`, error);
  }
}
