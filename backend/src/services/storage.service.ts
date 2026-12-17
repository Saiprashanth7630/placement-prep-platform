import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { AppError } from '../middleware/errorHandler';

export const UPLOADS_DIR = path.resolve(process.cwd(), 'uploads');

export function ensureUploadsDir(): void {
  if (!fs.existsSync(UPLOADS_DIR)) {
    fs.mkdirSync(UPLOADS_DIR, { recursive: true });
  }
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

export function toStoredRelativePath(filename: string): string {
  return `uploads/${path.basename(filename)}`;
}

export function resolveSafeUploadPath(storedPathOrFilename: string): string {
  const fileName = path.basename(storedPathOrFilename);
  const resolved = path.resolve(UPLOADS_DIR, fileName);

  if (!resolved.startsWith(`${UPLOADS_DIR}${path.sep}`)) {
    throw new AppError('Invalid file path', 400);
  }

  return resolved;
}

export function uploadExists(storedPathOrFilename: string): boolean {
  const resolved = resolveSafeUploadPath(storedPathOrFilename);
  return fs.existsSync(resolved);
}

export async function removeUploadedFileQuietly(filePathOrUrl: string): Promise<void> {
  try {
    const resolved = filePathOrUrl.startsWith(UPLOADS_DIR)
      ? filePathOrUrl
      : resolveSafeUploadPath(filePathOrUrl);
    await fs.promises.unlink(resolved);
  } catch {
    // Ignore missing file on cleanup
  }
}
