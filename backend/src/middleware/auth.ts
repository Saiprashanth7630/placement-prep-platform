import type { NextFunction, Request, Response } from 'express';
import {
  AUTH_COOKIE_NAME,
  getUserById,
  verifyAuthToken,
} from '../services/auth.service';
import { AppError } from './errorHandler';

export async function requireAuth(
  req: Request,
  _res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const token: unknown = req.cookies?.[AUTH_COOKIE_NAME];
    if (typeof token !== 'string' || !token) {
      next(new AppError('Authentication required', 401));
      return;
    }

    const userId = verifyAuthToken(token);
    const user = await getUserById(userId);

    if (!user) {
      next(new AppError('Authentication required', 401));
      return;
    }

    req.user = user;
    next();
  } catch (error) {
    next(error);
  }
}

export async function optionalAuth(
  req: Request,
  _res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const token: unknown = req.cookies?.[AUTH_COOKIE_NAME];
    if (typeof token !== 'string' || !token) {
      next();
      return;
    }

    const userId = verifyAuthToken(token);
    const user = await getUserById(userId);
    if (user) {
      req.user = user;
    }
    next();
  } catch {
    // Invalid/expired optional token simply leaves req.user undefined
    next();
  }
}

export function requireAdmin(req: Request, _res: Response, next: NextFunction): void {
  if (!req.user) {
    next(new AppError('Authentication required', 401));
    return;
  }

  if (req.user.role !== 'ADMIN') {
    next(new AppError('Admin access required', 403));
    return;
  }

  next();
}
