import { CanActivate, ExecutionContext, ForbiddenException, Injectable } from '@nestjs/common';
import type { Request } from 'express';
import { isTrustedWebOrigin } from './trusted-origin.js';

const safeMethods = new Set(['GET', 'HEAD', 'OPTIONS']);

@Injectable()
export class TrustedOriginGuard implements CanActivate {
  canActivate(context: ExecutionContext) {
    const request = context.switchToHttp().getRequest<Request>();
    if (safeMethods.has(request.method)) return true;
    const origin = request.headers.origin;
    if (!origin) return true;
    if (isTrustedWebOrigin(origin)) return true;
    throw new ForbiddenException('请求来源不受信任');
  }
}
