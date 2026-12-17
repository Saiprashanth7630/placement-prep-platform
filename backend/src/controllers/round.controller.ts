import type { NextFunction, Request, Response } from 'express';
import { getPublishedRounds } from '../services/round.service';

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
