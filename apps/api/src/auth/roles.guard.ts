import { CanActivate, ExecutionContext, ForbiddenException, Injectable, SetMetadata } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { Role } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service.js';
import type { AuthenticatedRequest } from './auth.types.js';

export const ROLES_KEY = 'roles';
export const PERMISSIONS_KEY = 'permissions';

export const Roles = (...roles: Role[]) => SetMetadata(ROLES_KEY, roles);
export const Permissions = (...permissions: string[]) => SetMetadata(PERMISSIONS_KEY, permissions);

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly prisma: PrismaService,
  ) {}

  async canActivate(context: ExecutionContext) {
    const requiredRoles = this.reflector.getAllAndOverride<Role[]>(ROLES_KEY, [
      context.getHandler(),
      context.getClass(),
    ]) ?? [];
    const requiredPermissions = this.reflector.getAllAndOverride<string[]>(PERMISSIONS_KEY, [
      context.getHandler(),
      context.getClass(),
    ]) ?? [];
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();

    if (!requiredRoles.length && !requiredPermissions.length) return true;
    if (request.auth.user.roles.includes('ADMIN')) return true;

    const assignments = await this.prisma.adminRoleAssignment.findMany({
      where: { userId: request.auth.user.id, role: { active: true } },
      select: { role: { select: { permissions: true } } },
    });
    const isOperationsAdmin = assignments.length > 0;
    const hasRequiredRole = !requiredRoles.length || (
      requiredRoles.includes('ADMIN') && isOperationsAdmin
    ) || requiredRoles.some((role) => request.auth.user.roles.includes(role));
    if (!hasRequiredRole) throw new ForbiddenException('无后台访问权限');

    const effectivePermissions = new Set(assignments.flatMap(({ role }) => role.permissions));
    if (!requiredPermissions.every((permission) => effectivePermissions.has(permission))) {
      throw new ForbiddenException('权限不足');
    }
    return true;
  }
}
