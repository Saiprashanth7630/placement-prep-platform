import type { NextFunction, Request, Response } from 'express';
import { AppError } from '../middleware/errorHandler';
import {
  createResource,
  deleteResource,
  getAllResourcesAdmin,
  getPublishedResources,
  prepareResourceDownload,
  removeUploadedFileQuietly,
  updateResource,
} from '../services/resource.service';
import {
  createResourceSchema,
  listResourcesQuerySchema,
  resourceIdParamSchema,
  updateResourceSchema,
} from '../validators/resource.validator';

export async function listResources(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const query = listResourcesQuerySchema.parse(req.query);
    const data = await getPublishedResources(query);
    res.status(200).json(data);
  } catch (error) {
    next(error);
  }
}

export async function downloadResource(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { id } = resourceIdParamSchema.parse(req.params);
    const { filePath, downloadFilename } = await prepareResourceDownload(id, req.user?.id);

    res.download(filePath, downloadFilename, (err) => {
      if (err && !res.headersSent) {
        next(new AppError('Failed to stream resource file', 500));
      }
    });
  } catch (error) {
    next(error);
  }
}

export async function listResourcesAdmin(
  _req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const resources = await getAllResourcesAdmin();
    res.status(200).json({ resources });
  } catch (error) {
    next(error);
  }
}

export async function createResourceAdmin(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  const uploadedFile = req.file;

  try {
    if (!uploadedFile) {
      throw new AppError('Resource file (PDF, ZIP, or DOCX) is required', 400);
    }

    const input = createResourceSchema.parse(req.body);
    const resource = await createResource(input, uploadedFile.filename);
    res.status(201).json({ resource });
  } catch (error) {
    if (uploadedFile) {
      await removeUploadedFileQuietly(uploadedFile.path);
    }
    next(error);
  }
}

export async function updateResourceAdmin(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  const uploadedFile = req.file;

  try {
    const { id } = resourceIdParamSchema.parse(req.params);
    const input = updateResourceSchema.parse(req.body);

    if (Object.keys(input).length === 0 && !uploadedFile) {
      throw new AppError('Provide at least one field or file to update', 400);
    }

    const resource = await updateResource(id, input, uploadedFile?.filename);
    res.status(200).json({ resource });
  } catch (error) {
    if (uploadedFile) {
      await removeUploadedFileQuietly(uploadedFile.path);
    }
    next(error);
  }
}

export async function deleteResourceAdmin(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { id } = resourceIdParamSchema.parse(req.params);
    await deleteResource(id);
    res.status(200).json({ message: 'Resource deleted' });
  } catch (error) {
    next(error);
  }
}
