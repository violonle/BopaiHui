import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { AuthService } from './auth.service.js';
import type { AuthenticatedRequest, AuthUser } from './auth.types.js';

export function getOptionalAuth(request: AuthenticatedRequest) {
  const authorization = request.headers.authorization;
  const cookieToken = request.cookies?.bph_access as string | undefined;
  const token = authorization?.startsWith('Bearer ')
    ? authorization.slice('Bearer '.length)
    : cookieToken;
  return token;
}

export async function getOptionalAuthUser(request: AuthenticatedRequest, authService: AuthService): Promise<AuthUser | undefined> {
  const token = getOptionalAuth(request);
  if (!token) return undefined;
  try {
    return (await authService.authenticate(token)).user;
  } catch {
    return undefined;
  }
}

@Injectable()
export class AuthGuard implements CanActivate {
  constructor(private readonly authService: AuthService) {}

  async canActivate(context: ExecutionContext) {
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const token = getOptionalAuth(request);
    if (!token) {
      throw new UnauthorizedException();
    }
    request.auth = await this.authService.authenticate(token);
    return true;
  }
}
