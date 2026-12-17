import type { NextFunction, Request, Response } from 'express';
import {
  getOverviewStats,
  getSignupsPerDay,
  getTopResources,
  getUsersPaginated,
} from '../services/admin.service';
import {
  listUsersQuerySchema,
  signupsQuerySchema,
  topResourcesQuerySchema,
} from '../validators/admin.validator';

export async function getStatsOverview(
  _req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const overview = await getOverviewStats();
    res.status(200).json({ overview });
  } catch (error) {
    next(error);
  }
}

export async function getStatsSignups(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const query = signupsQuerySchema.parse(req.query);
    const data = await getSignupsPerDay(query);
    res.status(200).json(data);
  } catch (error) {
    next(error);
  }
}

export async function getStatsTopResources(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const query = topResourcesQuerySchema.parse(req.query);
    const resources = await getTopResources(query);
    res.status(200).json({ resources });
  } catch (error) {
    next(error);
  }
}

export async function listUsersAdmin(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const query = listUsersQuerySchema.parse(req.query);
    const result = await getUsersPaginated(query);
    res.status(200).json(result);
  } catch (error) {
    next(error);
  }
}
