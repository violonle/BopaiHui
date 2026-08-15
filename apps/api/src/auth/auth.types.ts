import type { Request } from 'express';

export interface AuthUser {
  id: string;
  phone: string;
  email?: string | null;
  roles: Array<'USER' | 'ADMIN'>;
}

export interface AuthenticatedRequest extends Request {
  auth: {
    sessionId: string;
    user: AuthUser;
  };
}

export interface CookieRequest extends Request {
  cookies: Record<string, string | undefined>;
}
