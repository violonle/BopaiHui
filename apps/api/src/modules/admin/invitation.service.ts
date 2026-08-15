import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { randomBytes } from 'node:crypto';
import { PrismaService } from '../../prisma/prisma.service.js';
import type { CreateInvitationDto } from './admin.dtos.js';

@Injectable()
export class InvitationService {
  constructor(private readonly prisma: PrismaService) {}
  create(actorId: string, input: CreateInvitationDto) { return this.prisma.invitation.create({ data: { code: randomBytes(6).toString('base64url').toUpperCase(), source: input.source, maxUses: input.maxUses, expiresAt: new Date(Date.now() + input.expiresInDays * 86400000), createdById: actorId } }); }
  list() { return this.prisma.invitation.findMany({ orderBy: { createdAt: 'desc' }, include: { _count: { select: { attributions: true } } } }).then((items) => ({ items: items.map((item) => ({ ...item, uses: item._count.attributions, _count: undefined })) })); }
  async accept(userId: string, code: string) {
    const invitation = await this.prisma.invitation.findUnique({ where: { code }, include: { _count: { select: { attributions: true } } } });
    if (!invitation || invitation.expiresAt <= new Date()) throw new NotFoundException('邀请码无效或已过期');
    if (invitation._count.attributions >= invitation.maxUses) throw new ConflictException('邀请码使用次数已达上限');
    if (await this.prisma.invitationAttribution.findUnique({ where: { userId } })) throw new ConflictException('已接受过邀请');
    await this.prisma.invitationAttribution.create({ data: { userId, invitationId: invitation.id } });
    return { code: invitation.code, source: invitation.source, acceptedAt: new Date() };
  }
  async createByUser(userId: string) {
    const existing = await this.prisma.invitation.findFirst({
      where: { createdById: userId, source: 'USER_REFERRAL', expiresAt: { gt: new Date() } },
      orderBy: { createdAt: 'desc' },
    });
    if (existing) return existing;
    return this.prisma.invitation.create({
      data: { code: randomBytes(6).toString('base64url').toUpperCase(), source: 'USER_REFERRAL', maxUses: 20, expiresAt: new Date(Date.now() + 30 * 86400000), createdById: userId },
    });
  }
}
