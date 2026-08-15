import { BadRequestException, ConflictException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import type { Opportunity, Prisma } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service.js';
import {
  MatchTarget,
  OpportunityScope,
  type CreateOpportunityDto,
  type OpportunityMatchQueryDto,
  type OpportunityQueryDto,
  type UpdateOpportunityDto,
} from './opportunity.dtos.js';

@Injectable()
export class OpportunityService {
  constructor(private readonly prisma: PrismaService) {}

  create(authorId: string, input: CreateOpportunityDto) {
    return this.prisma.opportunity.create({ data: { authorId, type: input.type, title: '', description: '' } });
  }

  async list(viewerId: string | undefined, query: OpportunityQueryDto) {
    if (!viewerId && query.scope !== OpportunityScope.RECOMMENDED) return { items: [], total: 0 };
    await this.expireElapsed();
    const connectionIds = viewerId ? await this.connectionIds(viewerId) : [];
    const where: Prisma.OpportunityWhereInput = query.scope === OpportunityScope.MINE
        ? { authorId: viewerId!, status: { in: ['DRAFT', 'PUBLISHED'] } }
      : query.scope === OpportunityScope.ARCHIVED
        ? { authorId: viewerId!, status: { in: ['CLOSED', 'EXPIRED'] } }
        : {
            status: 'PUBLISHED',
            OR: [
              { visibility: 'PUBLIC' },
              ...(viewerId ? [{ authorId: viewerId }, { visibility: 'CONNECTIONS' as const, authorId: { in: connectionIds } }] : []),
            ],
          };
    if (query.type) where.type = query.type;
    if (query.city) where.city = query.city;
    const items = await this.prisma.opportunity.findMany({
      where,
      include: { author: { include: { profile: true } }, company: true },
      take: query.limit,
      orderBy: [{ publishedAt: 'desc' }, { createdAt: 'desc' }],
    });
    return { items: items.map((item) => this.present(item)), total: items.length };
  }

  async get(viewerId: string | undefined, id: string) {
    await this.expireOne(id);
    const opportunity = await this.findDetailed(id);
    if (!opportunity || opportunity.removedAt || !(await this.canView(viewerId, opportunity))) throw new NotFoundException('合作机会不存在');
    return this.present(opportunity);
  }

  async update(authorId: string, id: string, input: UpdateOpportunityDto) {
    const opportunity = await this.owned(authorId, id);
    await this.ensureMutable(opportunity);
    if (input.budgetMin != null && input.budgetMax != null && input.budgetMin > input.budgetMax) {
      throw new BadRequestException('最低预算不能高于最高预算');
    }
    return this.prisma.opportunity.update({
      where: { id },
      data: {
        ...input,
        expiresAt: input.expiresAt === undefined ? undefined : input.expiresAt === null ? null : new Date(input.expiresAt),
      },
      include: { author: { include: { profile: true } }, company: true },
    }).then((item) => this.present(item));
  }

  async publish(authorId: string, id: string) {
    const opportunity = await this.owned(authorId, id);
    await this.ensureMutable(opportunity);
    const errors: string[] = [];
    if (!opportunity.title.trim()) errors.push('机会标题');
    if (opportunity.description.trim().length < 20) errors.push('至少 20 字的详细描述');
    if (opportunity.expiresAt && opportunity.expiresAt <= new Date()) errors.push('有效期必须晚于当前时间');
    if (errors.length) throw new BadRequestException(`请补充：${errors.join('、')}`);
    return this.prisma.opportunity.update({
      where: { id }, data: { status: 'PUBLISHED', publishedAt: opportunity.publishedAt ?? new Date() },
      include: { author: { include: { profile: true } }, company: true },
    }).then((item) => this.present(item));
  }

  async close(authorId: string, id: string) {
    const opportunity = await this.owned(authorId, id);
    await this.ensureMutable(opportunity);
    return this.prisma.opportunity.update({
      where: { id }, data: { status: 'CLOSED', closedAt: new Date() },
      include: { author: { include: { profile: true } }, company: true },
    }).then((item) => this.present(item));
  }

  async matches(authorId: string, id: string, query: OpportunityMatchQueryDto) {
    await this.expireOne(id);
    const opportunity = await this.owned(authorId, id);
    if (opportunity.status !== 'PUBLISHED') throw new ConflictException('仅已发布机会可生成匹配结果');
    const connectedIds = await this.connectionIds(authorId);
    const [profiles, companies] = await Promise.all([
      query.target === MatchTarget.COMPANIES ? [] : this.prisma.profile.findMany({
        where: {
          userId: { not: authorId }, identityType: { not: null },
          ...(query.connected === true ? { userId: { in: connectedIds } } : {}),
          ...(query.verified === true ? { company: { status: 'VERIFIED' } } : {}),
        }, include: { company: true }, take: 80,
      }),
      query.target === MatchTarget.PEOPLE ? [] : this.prisma.company.findMany({
        where: query.verified === true ? { status: 'VERIFIED' } : {}, take: 80,
      }),
    ]);
    const people = profiles.map((profile) => {
      const overlap = this.overlap(opportunity.tags, profile.industryTags);
      const reasons = [
        ...overlap.map((tag) => `关注领域与机会标签“${tag}”一致`),
        ...(opportunity.city && profile.city === opportunity.city ? [`同在${opportunity.city}，便于线下协作`] : []),
        ...(profile.jobTitle && opportunity.targetRoles.some((role) => profile.jobTitle?.includes(role) || role.includes(profile.jobTitle!)) ? ['岗位职责符合期望合作角色'] : []),
        ...(connectedIds.includes(profile.userId) ? ['已建立人脉关系'] : []),
      ];
      const score = Math.min(98, 58 + overlap.length * 9 + (profile.city === opportunity.city ? 8 : 0) + (connectedIds.includes(profile.userId) ? 5 : 0));
      return { id: profile.userId, name: profile.name ?? '博派会用户', avatarUrl: profile.avatarUrl, jobTitle: profile.jobTitle, city: profile.city, company: profile.company?.name ?? null, tags: profile.industryTags, connected: connectedIds.includes(profile.userId), score, reasons: reasons.length ? reasons : ['职业方向与合作需求具有潜在关联'] };
    }).filter(({ score }) => score >= query.minScore).sort((a, b) => b.score - a.score);
    const companyMatches = companies.map((company) => {
      const overlap = this.overlap(opportunity.tags, company.industryTags);
      const typeHit = opportunity.targetCompanyTypes.some((type) => company.description?.includes(type) || company.name.includes(type));
      const reasons = [...overlap.map((tag) => `公司能力标签覆盖“${tag}”`), ...(company.city === opportunity.city ? [`公司位于${company.city}`] : []), ...(typeHit ? ['公司类型符合目标合作方'] : [])];
      const score = Math.min(98, 60 + overlap.length * 10 + (company.city === opportunity.city ? 7 : 0) + (company.status === 'VERIFIED' ? 5 : 0));
      return { id: company.id, name: company.name, city: company.city, description: company.description, tags: company.industryTags, employeeRange: company.employeeRange, verified: company.status === 'VERIFIED', score, reasons: reasons.length ? reasons : ['公司业务与合作需求具有潜在关联'] };
    }).filter(({ score }) => score >= query.minScore).sort((a, b) => b.score - a.score);
    return { opportunity: this.present(opportunity), people, companies: companyMatches };
  }

  private async owned(authorId: string, id: string) {
    const opportunity = await this.prisma.opportunity.findUnique({ where: { id } });
    if (!opportunity) throw new NotFoundException('合作机会不存在');
    if (opportunity.authorId !== authorId) throw new ForbiddenException('无权管理该合作机会');
    return opportunity;
  }

  private async ensureMutable(opportunity: Opportunity) {
    if (opportunity.status === 'CLOSED' || opportunity.status === 'EXPIRED') throw new ConflictException('已结束的合作机会不可修改');
    if (opportunity.expiresAt && opportunity.expiresAt <= new Date()) {
      await this.expireOne(opportunity.id);
      throw new ConflictException('已过期的合作机会不可修改');
    }
  }

  private async canView(viewerId: string | undefined, opportunity: Opportunity) {
    if (opportunity.authorId === viewerId) return true;
    if (opportunity.status !== 'PUBLISHED') return false;
    if (opportunity.visibility === 'PUBLIC') return true;
    if (opportunity.visibility === 'PRIVATE') return false;
    return viewerId ? (await this.connectionIds(viewerId)).includes(opportunity.authorId) : false;
  }

  private findDetailed(id: string) {
    return this.prisma.opportunity.findUnique({ where: { id }, include: { author: { include: { profile: true } }, company: true } });
  }

  private expireElapsed() {
    return this.prisma.opportunity.updateMany({ where: { status: 'PUBLISHED', expiresAt: { lte: new Date() } }, data: { status: 'EXPIRED' } });
  }

  private expireOne(id: string) {
    return this.prisma.opportunity.updateMany({ where: { id, status: 'PUBLISHED', expiresAt: { lte: new Date() } }, data: { status: 'EXPIRED' } });
  }

  private async connectionIds(userId: string) {
    const rows = await this.prisma.connection.findMany({ where: { status: 'ACCEPTED', OR: [{ requesterId: userId }, { recipientId: userId }] }, select: { requesterId: true, recipientId: true } });
    return rows.map(({ requesterId, recipientId }) => requesterId === userId ? recipientId : requesterId);
  }

  private overlap(left: string[], right: string[]) {
    return left.filter((tag) => right.some((candidate) => candidate.includes(tag) || tag.includes(candidate)));
  }

  private present<T extends Opportunity & { author?: { profile: { name: string | null; avatarUrl: string | null; jobTitle: string | null } | null }; company?: { id: string; name: string; status: string } | null }>(item: T) {
    return {
      ...item,
      author: item.author ? { id: item.authorId, name: item.author.profile?.name ?? '博派会用户', avatarUrl: item.author.profile?.avatarUrl ?? null, jobTitle: item.author.profile?.jobTitle ?? null } : undefined,
      company: item.company ? { id: item.company.id, name: item.company.name, verified: item.company.status === 'VERIFIED' } : null,
    };
  }
}
