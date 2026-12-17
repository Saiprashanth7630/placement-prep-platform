import type { Request, Response } from 'express';
import { prisma } from '../config/prisma';

export async function getHealth(_req: Request, res: Response): Promise<void> {
  let database: 'connected' | 'disconnected' = 'disconnected';

  try {
    await prisma.round.count();
    database = 'connected';
  } catch {
    database = 'disconnected';
  }

  res.status(200).json({
    status: 'ok',
    database,
    timestamp: new Date().toISOString(),
  });
}
