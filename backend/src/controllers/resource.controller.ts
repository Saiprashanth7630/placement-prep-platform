import { pipeline } from 'stream';
import type { NextFunction, Request, Response } from 'express';
import {
  createResource,
  deleteResource,
  discardUnusedUpload,
  getAllResourcesAdmin,
  getPublishedResources,
  prepareResourceDownload,
  updateResource,
} from '../services/resource.service';
import { createResourceUploadTicket } from '../services/storage.service';
import {
  createResourceSchema,
  listResourcesQuerySchema,
  resourceIdParamSchema,
  resourceUploadTokenSchema,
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
    const { file, downloadFilename } = await prepareResourceDownload(id, req.user?.id);

    res.attachment(downloadFilename);
    res.type(file.contentType);
    res.setHeader('Cache-Control', 'private, no-store');
    pipeline(file.stream, res, (err) => {
      if (err) {
        console.error(`Download of resource ${id} did not finish:`, err);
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

export async function createResourceUploadTokenAdmin(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { filename } = resourceUploadTokenSchema.parse(req.body);
    const ticket = await createResourceUploadTicket(filename);
    res.status(201).json(ticket);
  } catch (error) {
    next(error);
  }
}

export async function createResourceAdmin(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const input = createResourceSchema.parse(req.body);
    const resource = await createResource(input);
    res.status(201).json({ resource });
  } catch (error) {
    await discardUnusedUpload(req.body?.pathname);
    next(error);
  }
}

export async function updateResourceAdmin(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { id } = resourceIdParamSchema.parse(req.params);
    const input = updateResourceSchema.parse(req.body);
    const resource = await updateResource(id, input);
    res.status(200).json({ resource });
  } catch (error) {
    await discardUnusedUpload(req.body?.pathname);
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
