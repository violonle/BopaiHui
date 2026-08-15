import { BadRequestException, ForbiddenException, Injectable } from '@nestjs/common';
import type { DynamicType, Prisma } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service.js';
import type { CreateDynamicDto, DynamicsViewTypeDto } from './dynamics.dtos.js';

@Injectable()
export class DynamicsService {
  constructor(private readonly prisma: PrismaService) {}

  async list(viewerId: string | undefined, type?: DynamicsViewTypeDto) {
    const rows = await this.prisma.dynamic.findMany({
      where: { author: { OR: [{ privacySetting: null }, { privacySetting: { searchable: true } }] } },
      include: { author: { include: { profile: { include: { company: true } } } }, company: true, opportunity: true },
      orderBy: { createdAt: 'desc' },
      take: 50,
    });
    const topics = type === 'PERSONAL' || type === 'COMPANY' || type === 'OPPORTUNITY' ? [] : await this.prisma.topic.findMany({ include: { _count: { select: { replies: true } } }, orderBy: { updatedAt: 'desc' }, take: 50 });
    const blockedIds = viewerId ? new Set((await this.prisma.userBlock.findMany({ where: { OR: [{ blockerId: viewerId }, { blockedId: viewerId }] }, select: { blockerId: true, blockedId: true } })).map((block) => block.blockerId === viewerId ? block.blockedId : block.blockerId)) : new Set<string>();
    const dynamicItems = rows.filter((row) => !blockedIds.has(row.authorId) && this.matchesDynamicView(row.type, type)).map((row) => this.present(row));
    const topicItems = topics.filter((topic) => !topic.createdById || !blockedIds.has(topic.createdById)).map((topic) => ({ id: `topic-${topic.id}`, type: 'TOPIC', title: topic.title, subtitle: topic.type, label: '行业话题', content: topic.description, authorId: topic.createdById, topicId: topic.id, slug: topic.slug, replyCount: topic._count.replies, createdAt: topic.updatedAt.toISOString(), actionUrl: `/topics/${topic.slug}` }));
    const activePeople = await this.prisma.dynamic.groupBy({ by: ['authorId'], where: { author: { OR: [{ privacySetting: null }, { privacySetting: { searchable: true } }] } }, _count: { _all: true }, orderBy: { _count: { authorId: 'desc' } }, take: 5 });
    const activeProfiles = await this.prisma.profile.findMany({ where: { userId: { in: activePeople.map(({ authorId }) => authorId) } }, select: { userId: true, name: true } });
    const names = new Map(activeProfiles.map((profile) => [profile.userId, profile.name ?? '博派会用户']));
    return { items: [...dynamicItems, ...topicItems].sort((a, b) => b.createdAt.localeCompare(a.createdAt)), activePeople: activePeople.map(({ authorId, _count }) => ({ id: authorId, name: names.get(authorId) ?? '博派会用户', activityCount: _count._all })) };
  }

  async create(authorId: string, input: CreateDynamicDto) {
    if (input.type === 'COMPANY' && !input.companyId) throw new BadRequestException('公司动态需选择公司');
    if (input.type === 'OPPORTUNITY' && !input.opportunityId) throw new BadRequestException('合作发布需选择合作机会');
    if (input.companyId) await this.assertCompanyPublisher(authorId, input.companyId);
    if (input.opportunityId && !(await this.prisma.opportunity.findUnique({ where: { id: input.opportunityId }, select: { id: true } }))) throw new BadRequestException('合作机会不存在');
    const type = input.type ?? (input.companyId ? 'COMPANY' : input.opportunityId ? 'OPPORTUNITY' : 'TEXT');
    const row = await this.prisma.dynamic.create({ data: { authorId, type: type as DynamicType, content: input.content.trim(), companyId: input.companyId, opportunityId: input.opportunityId }, include: { author: { include: { profile: { include: { company: true } } } }, company: true, opportunity: true } });
    return this.present(row);
  }

  private matchesDynamicView(type: DynamicType, view?: DynamicsViewTypeDto) {
    if (!view || view === 'ALL') return true;
    if (view === 'PERSONAL') return type === 'TEXT';
    return type === view;
  }

  private async assertCompanyPublisher(authorId: string, companyId: string) {
    const company = await this.prisma.company.findUnique({ where: { id: companyId }, select: { id: true, status: true, createdById: true } });
    if (!company) throw new BadRequestException('公司不存在');
    if (company.status !== 'VERIFIED') throw new ForbiddenException('公司完成认证后才能发布公司动态');
    if (company.createdById === authorId) return;
    const membership = await this.prisma.companyMembership.findUnique({ where: { companyId_userId: { companyId, userId: authorId } }, select: { status: true } });
    if (membership?.status === 'ACTIVE') return;
    throw new ForbiddenException('只有公司创建者或已审批的公司成员可以发布公司动态');
  }

  private present(row: Prisma.DynamicGetPayload<{ include: { author: { include: { profile: { include: { company: true } } } }; company: true; opportunity: true } }>) {
    const profile = row.author.profile;
    const companyName = row.company?.name ?? profile?.company?.name;
    return {
      id: row.id,
      type: row.type,
      title: profile?.name ?? companyName ?? '行业伙伴',
      subtitle: [companyName, profile?.jobTitle].filter(Boolean).join(' · '),
      label: row.type === 'COMPANY' ? '公司动态' : row.type === 'OPPORTUNITY' ? '合作发布' : '个人动态',
      content: row.content,
      authorId: row.authorId,
      companyId: row.companyId,
      opportunityId: row.opportunityId,
      createdAt: row.createdAt.toISOString(),
      actionUrl: row.opportunityId ? `/opportunities/${row.opportunityId}` : row.companyId ? `/companies/${row.companyId}` : `/people/${row.authorId}`,
    };
  }
}
