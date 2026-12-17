import type { NextFunction, Request, Response } from 'express';
import { AppError } from '../middleware/errorHandler';
import {
  buildUploadedPhotoUrl,
  getSitePhotoFilePath,
  getSiteSettings,
  updateSiteSettings,
} from '../services/siteSettings.service';
import { removeUploadedFileQuietly } from '../services/storage.service';
import {
  photoFilenameParamSchema,
  updateSiteSettingsSchema,
} from '../validators/siteSettings.validator';

export async function fetchSiteSettings(
  _req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const settings = await getSiteSettings();
    res.status(200).json({ settings });
  } catch (error) {
    next(error);
  }
}

export async function saveSiteSettingsAdmin(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const input = updateSiteSettingsSchema.parse(req.body);
    const settings = await updateSiteSettings(input);
    res.status(200).json({ settings });
  } catch (error) {
    next(error);
  }
}

export async function uploadSitePhotoAdmin(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  const uploadedFile = req.file;

  try {
    if (!uploadedFile) {
      throw new AppError('Photo file (JPG, PNG, or WebP) is required', 400);
    }

    const photoUrl = buildUploadedPhotoUrl(uploadedFile.filename);
    res.status(201).json({ photoUrl });
  } catch (error) {
    if (uploadedFile) {
      await removeUploadedFileQuietly(uploadedFile.path);
    }
    next(error);
  }
}

export function serveSitePhoto(
  req: Request,
  res: Response,
  next: NextFunction
): void {
  try {
    const { filename } = photoFilenameParamSchema.parse(req.params);
    const filePath = getSitePhotoFilePath(filename);

    res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
    res.setHeader('Cache-Control', 'public, max-age=86400');
    res.sendFile(filePath, (err) => {
      if (err && !res.headersSent) {
        next(new AppError('Photo not found', 404));
      }
    });
  } catch (error) {
    next(error);
  }
}
