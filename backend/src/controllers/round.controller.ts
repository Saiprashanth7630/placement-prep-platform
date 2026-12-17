import type { NextFunction, Request, Response } from 'express';
import {
  createRound,
  deleteRound,
  getAllRoundsAdmin,
  getPublishedRoundBySlug,
  getPublishedRounds,
  updateRound,
} from '../services/round.service';
import {
  createRoundSchema,
  roundIdParamSchema,
  roundSlugParamSchema,
  updateRoundSchema,
} from '../validators/round.validator';

export async function listRounds(
  _req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const rounds = await getPublishedRounds();
    res.status(200).json({ rounds });
  } catch (error) {
    next(error);
  }
}

export async function getRoundBySlug(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { slug } = roundSlugParamSchema.parse(req.params);
    const round = await getPublishedRoundBySlug(slug);
    res.status(200).json({ round });
  } catch (error) {
    next(error);
  }
}

export async function listRoundsAdmin(
  _req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const rounds = await getAllRoundsAdmin();
    res.status(200).json({ rounds });
  } catch (error) {
    next(error);
  }
}

export async function createRoundAdmin(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const input = createRoundSchema.parse(req.body);
    const round = await createRound(input);
    res.status(201).json({ round });
  } catch (error) {
    next(error);
  }
}

export async function updateRoundAdmin(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { id } = roundIdParamSchema.parse(req.params);
    const input = updateRoundSchema.parse(req.body);
    const round = await updateRound(id, input);
    res.status(200).json({ round });
  } catch (error) {
    next(error);
  }
}

export async function deleteRoundAdmin(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { id } = roundIdParamSchema.parse(req.params);
    await deleteRound(id);
    res.status(200).json({ message: 'Round deleted' });
  } catch (error) {
    next(error);
  }
}
