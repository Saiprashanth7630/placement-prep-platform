import { pipeline } from 'stream';
import type { NextFunction, Request, Response } from 'express';
import { AppError } from '../middleware/errorHandler';
import {
  buildUploadedPhotoUrl,
  getSiteSettings,
  openSitePhoto,
  updateSiteSettings,
} from '../services/siteSettings.service';
import { saveSitePhoto } from '../services/storage.service';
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
  try {
    if (!req.file) {
      throw new AppError('Photo file (JPG, PNG, or WebP) is required', 400);
    }

    const filename = await saveSitePhoto(req.file.originalname, req.file.buffer);
    const photoUrl = buildUploadedPhotoUrl(filename);
    res.status(201).json({ photoUrl });
  } catch (error) {
    next(error);
  }
}

export async function serveSitePhoto(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { filename } = photoFilenameParamSchema.parse(req.params);
    const photo = await openSitePhoto(filename);

    res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
    res.setHeader('Cache-Control', 'public, max-age=86400');
    res.type(photo.contentType);
    pipeline(photo.stream, res, (err) => {
      if (err) {
        console.error(`Photo ${filename} was not fully sent:`, err);
      }
    });
  } catch (error) {
    next(error);
  }
}
