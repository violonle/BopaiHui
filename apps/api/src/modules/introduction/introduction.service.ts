import { ConflictException, ForbiddenException, Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service.js';
import { IntroductionScope, type CreateIntroductionDto, type IntroductionQueryDto } from './introduction.dtos.js';

@Injectable()
export class IntroductionService {
  constructor(private readonly prisma: PrismaService) {}

  async common(requesterId: string, targetId: string) {
    const [requesterConnections, targetConnections] = await Promise.all([this.connectionIds(requesterId), this.connectionIds(targetId)]);
    const ids = requesterConnections.filter((id) => targetConnections.includes(id));
    const profiles = await this.prisma.profile.findMany({ where: { userId: { in: ids } } });
    return { items: profiles.map((profile) => ({ id: profile.userId, name: profile.name ?? '博派会用户', avatarUrl: profile.avatarUrl, jobTitle: profile.jobTitle })) };
  }

  async create(requesterId: string, input: CreateIntroductionDto) {
    if (new Set([requesterId, input.targetId, input.intermediaryId]).size !== 3) throw new ConflictException('引荐三方必须是不同用户');
    const common = await this.common(requesterId, input.targetId);
    if (!common.items.some(({ id }) => id === input.intermediaryId)) throw new ForbiddenException('所选用户不是双方共同联系人');
    const existing = await this.prisma.introduction.findFirst({ where: { requesterId, targetId: input.targetId, intermediaryId: input.intermediaryId, status: 'PENDING' } });
    if (existing) throw new ConflictException('已有待处理的引荐请求');
    return this.prisma.introduction.create({ data: { requesterId, ...input } });
  }

  async list(userId: string, query: IntroductionQueryDto) {
    const where = query.scope === IntroductionScope.REQUESTED ? { requesterId: userId }
      : query.scope === IntroductionScope.TARGET ? { targetId: userId, status: 'ACCEPTED' as const }
        : query.scope === IntroductionScope.INTERMEDIARY ? { intermediaryId: userId }
          : { OR: [{ requesterId: userId }, { intermediaryId: userId }, { targetId: userId, status: 'ACCEPTED' as const }] };
    const items = await this.prisma.introduction.findMany({ where, include: { requester: { include: { profile: true } }, target: { include: { profile: true } }, intermediary: { include: { profile: true } }, conversation: true }, orderBy: { createdAt: 'desc' } });
    return { items: items.map((item) => ({ ...item, requester: this.person(item.requester), target: this.person(item.target), intermediary: this.person(item.intermediary), conversationId: item.conversation?.id ?? null, conversation: undefined })) };
  }

  async respond(intermediaryId: string, id: string, accept: boolean) {
    const row = await this.prisma.introduction.findUnique({ where: { id }, include: { conversation: true } });
    if (!row) throw new ConflictException('引荐请求不存在');
    if (row.intermediaryId !== intermediaryId) throw new ForbiddenException('仅中间人可以处理引荐请求');
    if (row.status !== 'PENDING') throw new ConflictException('引荐请求已处理');
    if (!accept) return this.prisma.introduction.update({ where: { id }, data: { status: 'DECLINED', respondedAt: new Date() } }).then((result) => ({ ...result, conversationId: null }));
    return this.prisma.$transaction(async (tx) => {
      const conversation = await tx.conversation.create({ data: {
        type: 'INTRODUCTION', introductionId: row.id,
        participants: { create: [row.requesterId, row.targetId, row.intermediaryId].map((userId) => ({ userId })) },
        messages: { create: { senderId: intermediaryId, kind: 'SYSTEM', content: '引荐人已同意请求，三方会话已创建。' } },
      } });
      const result = await tx.introduction.update({ where: { id }, data: { status: 'ACCEPTED', respondedAt: new Date() } });
      return { ...result, conversationId: conversation.id };
    });
  }

  private async connectionIds(userId: string) {
    const rows = await this.prisma.connection.findMany({ where: { status: { in: ['ACCEPTED', 'EXCHANGED'] }, OR: [{ requesterId: userId }, { recipientId: userId }] }, select: { requesterId: true, recipientId: true } });
    return rows.map(({ requesterId, recipientId }) => requesterId === userId ? recipientId : requesterId);
  }

  private person(user: { id: string; profile: { name: string | null; avatarUrl: string | null; jobTitle: string | null } | null }) {
    return { id: user.id, name: user.profile?.name ?? '博派会用户', avatarUrl: user.profile?.avatarUrl, jobTitle: user.profile?.jobTitle };
  }
}
