import type { NextFunction, Request, Response } from 'express';
import {
  AUTH_COOKIE_NAME,
  authenticateWithGoogle,
  getAuthCookieOptions,
} from '../services/auth.service';
import { googleAuthSchema } from '../validators/auth.validator';

export async function googleLogin(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { idToken } = googleAuthSchema.parse(req.body);
    const { user, token } = await authenticateWithGoogle(idToken);

    res.cookie(AUTH_COOKIE_NAME, token, getAuthCookieOptions(true));
    res.status(200).json({ user });
  } catch (error) {
    next(error);
  }
}

export function getMe(req: Request, res: Response): void {
  res.status(200).json({ user: req.user });
}

export function logout(_req: Request, res: Response): void {
  res.clearCookie(AUTH_COOKIE_NAME, getAuthCookieOptions(false));
  res.status(200).json({ message: 'Logged out' });
}
