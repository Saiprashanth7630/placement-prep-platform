import crypto from 'crypto';
import type { NextFunction, Request, Response } from 'express';
import { env } from '../config/env';
import { AppError } from '../middleware/errorHandler';
import {
  createNewsSourceAdmin,
  deleteNewsItemAdmin,
  deleteNewsSourceAdmin,
  getEnabledNewsSourceNames,
  getNewsConfigAdmin,
  getPublicNews,
  listNewsItemsAdmin,
  listNewsSourcesAdmin,
  updateNewsConfigAdmin,
  updateNewsItemAdmin,
  updateNewsSourceAdmin,
} from '../services/news.service';
import { runNewsIngestion } from '../services/newsIngest';
import {
  createNewsSourceSchema,
  listAdminNewsItemsQuerySchema,
  listPublicNewsQuerySchema,
  newsIdParamSchema,
  updateNewsConfigSchema,
  updateNewsItemSchema,
  updateNewsSourceSchema,
} from '../validators/news.validator';

export async function listPublicNews(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const query = listPublicNewsQuerySchema.parse(req.query);
    const data = await getPublicNews(query);
    res.status(200).json(data);
  } catch (error) {
    next(error);
  }
}

export async function listPublicNewsSources(
  _req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const sources = await getEnabledNewsSourceNames();
    res.status(200).json({ sources });
  } catch (error) {
    next(error);
  }
}

export async function getNewsSourcesAdmin(
  _req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const sources = await listNewsSourcesAdmin();
    res.status(200).json({ sources });
  } catch (error) {
    next(error);
  }
}

export async function createSourceAdmin(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const input = createNewsSourceSchema.parse(req.body);
    const source = await createNewsSourceAdmin(input);
    res.status(201).json({ source });
  } catch (error) {
    next(error);
  }
}

export async function updateSourceAdmin(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { id } = newsIdParamSchema.parse(req.params);
    const input = updateNewsSourceSchema.parse(req.body);
    const source = await updateNewsSourceAdmin(id, input);
    res.status(200).json({ source });
  } catch (error) {
    next(error);
  }
}

export async function deleteSourceAdmin(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { id } = newsIdParamSchema.parse(req.params);
    await deleteNewsSourceAdmin(id);
    res.status(200).json({ message: 'News source deleted' });
  } catch (error) {
    next(error);
  }
}

export async function getConfigAdmin(
  _req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const config = await getNewsConfigAdmin();
    res.status(200).json({ config });
  } catch (error) {
    next(error);
  }
}

export async function updateConfigAdmin(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const input = updateNewsConfigSchema.parse(req.body);
    const config = await updateNewsConfigAdmin(input);
    res.status(200).json({ config });
  } catch (error) {
    next(error);
  }
}

export async function triggerIngestionAdmin(
  _req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const summary = await runNewsIngestion();
    res.status(200).json({ summary });
  } catch (error) {
    next(error);
  }
}

export async function getItemsAdmin(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const query = listAdminNewsItemsQuerySchema.parse(req.query);
    const result = await listNewsItemsAdmin(query);
    res.status(200).json(result);
  } catch (error) {
    next(error);
  }
}

export async function patchItemAdmin(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { id } = newsIdParamSchema.parse(req.params);
    const input = updateNewsItemSchema.parse(req.body);
    const item = await updateNewsItemAdmin(id, input);
    res.status(200).json({ item });
  } catch (error) {
    next(error);
  }
}

export async function deleteItemAdmin(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { id } = newsIdParamSchema.parse(req.params);
    await deleteNewsItemAdmin(id);
    res.status(200).json({ message: 'News item deleted' });
  } catch (error) {
    next(error);
  }
}

function timingSafeSecretMatch(provided: string, expected: string): boolean {
  if (!provided || !expected) {
    return false;
  }

  const providedBuf = Buffer.from(provided, 'utf8');
  const expectedBuf = Buffer.from(expected, 'utf8');

  if (providedBuf.length !== expectedBuf.length) {
    return false;
  }

  return crypto.timingSafeEqual(providedBuf, expectedBuf);
}

export async function triggerInternalIngest(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const providedSecret = req.header('x-ingest-secret') ?? '';
    if (!timingSafeSecretMatch(providedSecret, env.INGEST_SECRET)) {
      throw new AppError('Unauthorized', 401);
    }

    const summary = await runNewsIngestion();
    res.status(200).json({ summary });
  } catch (error) {
    next(error);
  }
}
