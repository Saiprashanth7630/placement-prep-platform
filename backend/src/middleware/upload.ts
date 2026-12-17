import path from 'path';
import multer from 'multer';
import {
  UPLOADS_DIR,
  buildStoredFilename,
  ensureUploadsDir,
} from '../services/storage.service';
import { AppError } from './errorHandler';

export const MAX_RESOURCE_UPLOAD_BYTES = 10 * 1024 * 1024; // 10 MB
export const MAX_SITE_PHOTO_UPLOAD_BYTES = 2 * 1024 * 1024; // 2 MB

const RESOURCE_MIME_TYPES = new Set([
  'application/pdf',
  'application/zip',
  'application/x-zip-compressed',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
]);

const RESOURCE_EXTENSIONS = new Set(['.pdf', '.zip', '.docx']);

const IMAGE_MIME_TYPES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
]);

const IMAGE_EXTENSIONS = new Set(['.jpg', '.jpeg', '.png', '.webp']);

const storage = multer.diskStorage({
  destination: (_req, _file, callback) => {
    ensureUploadsDir();
    callback(null, UPLOADS_DIR);
  },
  filename: (_req, file, callback) => {
    callback(null, buildStoredFilename(file.originalname));
  },
});

export const uploadResourceFile = multer({
  storage,
  limits: {
    fileSize: MAX_RESOURCE_UPLOAD_BYTES,
    files: 1,
  },
  fileFilter: (_req, file, callback) => {
    const ext = path.extname(file.originalname).toLowerCase();
    const mimeAllowed = RESOURCE_MIME_TYPES.has(file.mimetype.toLowerCase());
    const extAllowed = RESOURCE_EXTENSIONS.has(ext);

    if (!mimeAllowed || !extAllowed) {
      callback(new AppError('Only PDF, ZIP, and DOCX files are allowed', 400));
      return;
    }

    callback(null, true);
  },
});

export const uploadSitePhoto = multer({
  storage,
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
