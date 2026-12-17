import type { CookieOptions } from 'express';
import { OAuth2Client } from 'google-auth-library';
import jwt from 'jsonwebtoken';
import { env } from '../config/env';
import { prisma } from '../config/prisma';
import { AppError } from '../middleware/errorHandler';
import type { AuthenticatedUser } from '../types/express';

export const AUTH_COOKIE_NAME = 'pp_token';

const googleClient = new OAuth2Client(env.GOOGLE_CLIENT_ID);

const USER_SELECT = {
  id: true,
  email: true,
  name: true,
  avatarUrl: true,
  role: true,
} as const;

function parseDurationToMs(duration: string): number | undefined {
  const match = /^(\d+)([smhd])$/.exec(duration.trim());
  if (!match) {
    return undefined;
  }

  const amount = Number(match[1]);
  const unit = match[2];

  const multipliers: Record<string, number> = {
    s: 1000,
    m: 60 * 1000,
    h: 60 * 60 * 1000,
    d: 24 * 60 * 60 * 1000,
  };

  const multiplier = unit ? multipliers[unit] : undefined;
  return multiplier ? amount * multiplier : undefined;
}

export function getAuthCookieOptions(includeMaxAge = true): CookieOptions {
  const isProd = env.NODE_ENV === 'production';
  const base: CookieOptions = {
    httpOnly: true,
    secure: isProd,
    sameSite: isProd ? 'none' : 'lax',
    path: '/',
  };

  if (includeMaxAge) {
    const maxAge = parseDurationToMs(env.JWT_EXPIRES_IN);
    if (maxAge !== undefined) {
      base.maxAge = maxAge;
    }
  }

  return base;
}

export async function authenticateWithGoogle(
  idToken: string
): Promise<{ user: AuthenticatedUser; token: string }> {
  let payload;
  try {
    const ticket = await googleClient.verifyIdToken({
      idToken,
      audience: env.GOOGLE_CLIENT_ID,
    });
    payload = ticket.getPayload();
  } catch {
    throw new AppError('Invalid or expired Google token', 401);
  }

  if (!payload || !payload.sub || !payload.email) {
    throw new AppError('Google account details are incomplete', 401);
  }

  if (!payload.email_verified) {
    throw new AppError('Google email is not verified', 401);
  }

  const displayName = payload.name?.trim() || payload.email.split('@')[0] || 'User';

  const user = await prisma.user.upsert({
    where: { googleId: payload.sub },
    update: {
      email: payload.email,
      name: displayName,
      avatarUrl: payload.picture ?? null,
      lastLoginAt: new Date(),
    },
    create: {
      googleId: payload.sub,
      email: payload.email,
      name: displayName,
      avatarUrl: payload.picture ?? null,
      lastLoginAt: new Date(),
    },
    select: USER_SELECT,
  });

  const token = jwt.sign({}, env.JWT_SECRET, {
    subject: String(user.id),
    expiresIn: env.JWT_EXPIRES_IN as jwt.SignOptions['expiresIn'],
  });

  return { user, token };
}

export function verifyAuthToken(token: string): number {
  try {
    const decoded = jwt.verify(token, env.JWT_SECRET);
    if (typeof decoded !== 'object' || decoded === null || typeof decoded.sub !== 'string') {
      throw new AppError('Invalid authentication token', 401);
    }

    const userId = Number(decoded.sub);
    if (!Number.isInteger(userId) || userId <= 0) {
      throw new AppError('Invalid authentication token', 401);
    }

    return userId;
  } catch (error) {
    if (error instanceof AppError) {
      throw error;
    }
    throw new AppError('Invalid or expired authentication token', 401);
  }
}

export async function getUserById(userId: number): Promise<AuthenticatedUser | null> {
  return prisma.user.findUnique({
    where: { id: userId },
    select: USER_SELECT,
  });
}
