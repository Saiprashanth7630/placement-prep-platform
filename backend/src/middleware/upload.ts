import path from 'path';
import multer from 'multer';
import { AppError } from './errorHandler';

export const MAX_SITE_PHOTO_UPLOAD_BYTES = 2 * 1024 * 1024; // 2 MB

const IMAGE_MIME_TYPES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
]);

const IMAGE_EXTENSIONS = new Set(['.jpg', '.jpeg', '.png', '.webp']);

export const uploadSitePhoto = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_SITE_PHOTO_UPLOAD_BYTES,
    files: 1,
  },
  fileFilter: (_req, file, callback) => {
    const ext = path.extname(file.originalname).toLowerCase();
    const mimeAllowed = IMAGE_MIME_TYPES.has(file.mimetype.toLowerCase());
    const extAllowed = IMAGE_EXTENSIONS.has(ext);

    if (!mimeAllowed || !extAllowed) {
      callback(new AppError('Only JPG, PNG, and WebP images are allowed', 400));
      return;
    }

    callback(null, true);
  },
});
