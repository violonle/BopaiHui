import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service.js';
import type { DataVisibility } from '@prisma/client';
import type { UpdatePrivacyDto } from './privacy.dtos.js';

@Injectable()
export class PrivacyService {
  constructor(private readonly prisma: PrismaService) {}
  get(userId: string) { return this.prisma.privacySetting.upsert({ where: { userId }, create: { userId }, update: {} }); }
  update(userId: string, input: UpdatePrivacyDto) { return this.prisma.privacySetting.upsert({ where: { userId }, create: { userId, ...input }, update: input }); }
  async relationship(viewerId: string, ownerId: string) {
    if (viewerId === ownerId) return { owner: true, connected: true, blocked: false };
    const [connection, block] = await Promise.all([
      this.prisma.connection.findFirst({ where: { status: { in: ['ACCEPTED', 'EXCHANGED'] }, OR: [{ requesterId: viewerId, recipientId: ownerId }, { requesterId: ownerId, recipientId: viewerId }] } }),
      this.prisma.userBlock.findFirst({ where: { OR: [{ blockerId: viewerId, blockedId: ownerId }, { blockerId: ownerId, blockedId: viewerId }] } }),
    ]);
    return { owner: false, connected: Boolean(connection), blocked: Boolean(block) };
  }
  allowed(visibility: DataVisibility, relationship: { owner: boolean; connected: boolean }, isRegistered = true) {
    return relationship.owner || visibility === 'PUBLIC' || (visibility === 'REGISTERED' && isRegistered) || (visibility === 'CONNECTIONS' && relationship.connected);
  }
}
