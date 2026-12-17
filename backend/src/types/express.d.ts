import type { Role } from '@prisma/client';

export interface AuthenticatedUser {
  id: number;
  email: string;
  name: string;
  avatarUrl: string | null;
  role: Role;
}

declare module 'express-serve-static-core' {
  interface Request {
    user?: AuthenticatedUser;
  }
}
