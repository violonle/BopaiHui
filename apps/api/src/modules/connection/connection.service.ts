import { ConflictException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service.js';
import { ConnectionScope, type ConnectionQueryDto, type CreateConnectionDto } from './connection.dtos.js';

@Injectable()
export class ConnectionService {
  constructor(private readonly prisma: PrismaService) {}

  async create(requesterId: string, recipientId: string, input: CreateConnectionDto) {
    if (requesterId === recipientId) throw new ConflictException('不能连接自己');
    const target = await this.prisma.user.findUnique({ where: { id: recipientId } });
    if (!target) throw new NotFoundException('用户不存在');
    if (input.opportunityId) {
      const opportunity = await this.prisma.opportunity.findFirst({ where: { id: input.opportunityId, authorId: recipientId, status: 'PUBLISHED' } });
      if (!opportunity) throw new NotFoundException('合作机会不存在');
    }
    const explicitBlock = await this.prisma.userBlock.findFirst({ where: { OR: [{ blockerId: requesterId, blockedId: recipientId }, { blockerId: recipientId, blockedId: requesterId }] } });
    if (explicitBlock) throw new ForbiddenException('无法向该用户发起连接');
    const existing = await this.between(requesterId, recipientId);
    if (existing?.status === 'BLOCKED') throw new ForbiddenException('无法向该用户发起连接');
    if (existing?.status === 'PENDING' || existing?.status === 'ACCEPTED' || existing?.status === 'EXCHANGED') throw new ConflictException('连接关系已存在');
    if (existing) {
      return this.prisma.connection.update({ where: { id: existing.id }, data: {
        requesterId, recipientId, opportunityId: input.opportunityId, status: 'PENDING', reason: input.reason, introduction: input.introduction,
        respondedAt: null, exchangedAt: null,
      } });
    }
    return this.prisma.connection.create({ data: { requesterId, recipientId, opportunityId: input.opportunityId, reason: input.reason, introduction: input.introduction } });
  }

  async list(userId: string, query: ConnectionQueryDto) {
    const rows = await this.prisma.connection.findMany({ where: query.scope === ConnectionScope.SENT
      ? { requesterId: userId }
      : query.scope === ConnectionScope.RECEIVED ? { recipientId: userId } : { OR: [{ requesterId: userId }, { recipientId: userId }] },
      include: { requester: { include: { profile: true } }, recipient: { include: { profile: true } } }, orderBy: { updatedAt: 'desc' },
    });
    return { items: rows.map((row) => ({ ...row, requester: this.person(row.requester), recipient: this.person(row.recipient) })) };
  }

  async status(userId: string, otherId: string) {
    const row = await this.between(userId, otherId);
    if (!row) return { status: 'NONE' };
    return { ...row, direction: row.requesterId === userId ? 'SENT' : 'RECEIVED' };
  }

  async withdraw(requesterId: string, recipientId: string) {
    const row = await this.prisma.connection.findFirst({ where: { requesterId, recipientId, status: 'PENDING' } });
    if (!row) throw new ConflictException('没有可撤回的连接请求');
    await this.prisma.connection.delete({ where: { id: row.id } });
  }

  async respond(recipientId: string, requesterId: string, accept: boolean) {
    const row = await this.prisma.connection.findFirst({ where: { requesterId, recipientId, status: 'PENDING' } });
    if (!row) throw new ConflictException('没有待处理的连接请求');
    return this.prisma.connection.update({ where: { id: row.id }, data: { status: accept ? 'ACCEPTED' : 'REJECTED', respondedAt: new Date() } });
  }

  async exchange(userId: string, otherId: string) {
    const row = await this.between(userId, otherId);
    if (!row || (row.status !== 'ACCEPTED' && row.status !== 'EXCHANGED')) throw new ConflictException('建立连接后才能交换联系方式');
    return this.prisma.connection.update({ where: { id: row.id }, data: { status: 'EXCHANGED', exchangedAt: row.exchangedAt ?? new Date() } });
  }

  async block(userId: string, otherId: string) {
    if (userId === otherId) throw new ConflictException('不能屏蔽自己');
    const row = await this.between(userId, otherId);
    if (row) return this.prisma.connection.update({ where: { id: row.id }, data: { status: 'BLOCKED', respondedAt: new Date() } });
    return this.prisma.connection.create({ data: { requesterId: userId, recipientId: otherId, status: 'BLOCKED', respondedAt: new Date() } });
  }

  private between(firstId: string, secondId: string) {
    return this.prisma.connection.findFirst({ where: { OR: [{ requesterId: firstId, recipientId: secondId }, { requesterId: secondId, recipientId: firstId }] } });
  }

  private person(user: { id: string; profile: { name: string | null; avatarUrl: string | null; jobTitle: string | null } | null }) {
    return { id: user.id, name: user.profile?.name ?? '博派会用户', avatarUrl: user.profile?.avatarUrl, jobTitle: user.profile?.jobTitle };
  }
}
