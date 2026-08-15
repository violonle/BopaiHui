import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service.js';
import type { CompleteProfileDto, UpdateIdentityDto } from './profile.dtos.js';
import type { PreferenceKind, Prisma } from '@prisma/client';
import type { PreferenceItemDto, UpdatePreferencesDto } from './profile.dtos.js';

const profileInclude = { company: true } as const;

@Injectable()
export class ProfileService {
  constructor(private readonly prisma: PrismaService) {}

  getCurrent(userId: string) {
    return this.prisma.profile.findUnique({ where: { userId }, include: profileInclude });
  }

  async getOverview(userId: string) {
    const [profile, connections, opportunities, introductions, saved, recentVisits, dynamics, records, experiences] = await Promise.all([
      this.prisma.profile.findUnique({ where: { userId }, include: { ...profileInclude, experiences: { orderBy: { startedAt: 'desc' } } } }),
      this.prisma.connection.findMany({
        where: { status: { in: ['ACCEPTED', 'EXCHANGED'] }, OR: [{ requesterId: userId }, { recipientId: userId }] },
        select: { requesterId: true, recipientId: true, updatedAt: true }, orderBy: { updatedAt: 'desc' }, take: 100,
      }),
      this.prisma.opportunity.findMany({ where: { authorId: userId }, select: { id: true, title: true, status: true, updatedAt: true }, orderBy: { updatedAt: 'desc' }, take: 5 }),
      this.prisma.introduction.count({ where: { OR: [{ requesterId: userId }, { intermediaryId: userId }, { targetId: userId }], status: 'PENDING' } }),
      this.prisma.savedItem.count({ where: { userId } }),
      this.prisma.recentVisit.findMany({ where: { userId }, orderBy: { visitedAt: 'desc' }, take: 5 }),
      this.prisma.dynamic.findMany({ where: { authorId: userId }, select: { id: true, content: true, createdAt: true }, orderBy: { createdAt: 'desc' }, take: 5 }),
      this.prisma.crmRecord.count({ where: { ownerId: userId } }),
      this.prisma.experience.count({ where: { profile: { userId } } }),
    ]);

    const connectionIds = [...new Set(connections.map(({ requesterId, recipientId }) => requesterId === userId ? recipientId : requesterId))];
    const connectedProfiles = connectionIds.length
      ? await this.prisma.profile.findMany({ where: { userId: { in: connectionIds } }, select: { userId: true, name: true, avatarUrl: true } })
      : [];
    const connectionCounts = new Map<string, number>();
    if (connectionIds.length) {
      const allConnections = await this.prisma.connection.findMany({
        where: { status: { in: ['ACCEPTED', 'EXCHANGED'] }, OR: [{ requesterId: { in: connectionIds } }, { recipientId: { in: connectionIds } }] },
        select: { requesterId: true, recipientId: true },
      });
      for (const connection of allConnections) {
        connectionCounts.set(connection.requesterId, (connectionCounts.get(connection.requesterId) ?? 0) + 1);
        connectionCounts.set(connection.recipientId, (connectionCounts.get(connection.recipientId) ?? 0) + 1);
      }
    }
    const profileByUserId = new Map(connectedProfiles.map((item) => [item.userId, item]));
    const topPeople = connectionIds
      .map((id) => ({ profile: profileByUserId.get(id), score: connectionCounts.get(id) ?? 0 }))
      .filter(({ profile }) => Boolean(profile))
      .sort((left, right) => right.score - left.score)
      .slice(0, 5)
      .map(({ profile, score }) => ({ id: profile!.userId, name: profile!.name ?? '博派会用户', avatarUrl: profile!.avatarUrl, score }));

    const visits = await this.resolveRecentVisits(recentVisits);
    const activities = [
      ...dynamics.map((item) => ({ id: `dynamic-${item.id}`, title: '发布行业动态', description: item.content, createdAt: item.createdAt.toISOString(), actionUrl: '/dynamics' })),
      ...opportunities.map((item) => ({ id: `opportunity-${item.id}`, title: item.status === 'PUBLISHED' ? '发布合作机会' : '编辑合作机会', description: item.title || '未命名合作机会', createdAt: item.updatedAt.toISOString(), actionUrl: `/opportunities/${item.id}` })),
      ...connections.slice(0, 5).map((item) => ({ id: `connection-${item.requesterId}-${item.recipientId}`, title: '维护行业连接', description: '你与行业伙伴保持了连接关系。', createdAt: item.updatedAt.toISOString(), actionUrl: '/discover?type=PEOPLE' })),
    ].sort((left, right) => right.createdAt.localeCompare(left.createdAt)).slice(0, 5);

    const completenessFields = [profile?.name, profile?.jobTitle, profile?.companyId, profile?.city, profile?.bio, profile?.industryTags.length ? true : null, experiences > 0];
    const completeness = Math.round(completenessFields.filter(Boolean).length / completenessFields.length * 100);
    const acceptedConnections = connections.length;
    return {
      profile,
      stats: { connections: acceptedConnections, qualityConnections: acceptedConnections, opportunities: opportunities.filter(({ status }) => status === 'PUBLISHED').length, introductions, saved, recentVisits: recentVisits.length, crmRecords: records, influence: acceptedConnections + dynamics.length },
      completeness,
      topPeople,
      recentVisits: visits,
      activities,
    };
  }

  private async resolveRecentVisits(visits: Array<{ id: string; targetType: 'PERSON' | 'COMPANY' | 'OPPORTUNITY'; targetId: string; visitedAt: Date }>) {
    const peopleIds = visits.filter(({ targetType }) => targetType === 'PERSON').map(({ targetId }) => targetId);
    const companyIds = visits.filter(({ targetType }) => targetType === 'COMPANY').map(({ targetId }) => targetId);
    const opportunityIds = visits.filter(({ targetType }) => targetType === 'OPPORTUNITY').map(({ targetId }) => targetId);
    const [people, companies, opportunities] = await Promise.all([
      this.prisma.profile.findMany({ where: { userId: { in: peopleIds } }, select: { userId: true, name: true } }),
      this.prisma.company.findMany({ where: { id: { in: companyIds } }, select: { id: true, name: true } }),
      this.prisma.opportunity.findMany({ where: { id: { in: opportunityIds } }, select: { id: true, title: true } }),
    ]);
    const peopleById = new Map(people.map((item) => [item.userId, item.name ?? '博派会用户']));
    const companiesById = new Map(companies.map((item) => [item.id, item.name]));
    const opportunitiesById = new Map(opportunities.map((item) => [item.id, item.title]));
    return visits.flatMap((visit) => {
      const title = visit.targetType === 'PERSON' ? peopleById.get(visit.targetId) : visit.targetType === 'COMPANY' ? companiesById.get(visit.targetId) : opportunitiesById.get(visit.targetId);
      return title ? [{ ...visit, title }] : [];
    });
  }

  async updateIdentity(userId: string, input: UpdateIdentityDto) {
    if (input.companyId) {
      const company = await this.prisma.company.findUnique({ where: { id: input.companyId } });
      if (!company) throw new NotFoundException('企业不存在');
      const membership = await this.prisma.companyMembership.findUnique({ where: { companyId_userId: { companyId: input.companyId, userId } } });
      if (!membership || membership.status !== 'ACTIVE') throw new ForbiddenException('请先申请加入企业并通过管理员审批');
    }
    return this.prisma.profile.upsert({
      where: { userId },
      create: { userId, ...input, onboardingStep: 2 },
      update: { ...input, onboardingStep: 2 },
      include: profileInclude,
    });
  }

  async complete(userId: string, input: CompleteProfileDto) {
    const normalizedName = input.companyName.trim().toLocaleLowerCase('zh-CN').replaceAll(/\s+/g, '');
    return this.prisma.$transaction(async (tx) => {
      let company = await tx.company.findUnique({ where: { normalizedName } });
      let companyId: string | null = null;
      if (!company) {
        company = await tx.company.create({ data: { name: input.companyName.trim(), normalizedName, createdById: userId } });
        await tx.companyMembership.create({ data: { companyId: company.id, userId, role: 'ADMIN', status: 'ACTIVE', approvedById: userId, approvedAt: new Date() } });
        companyId = company.id;
      } else {
        const membership = await tx.companyMembership.findUnique({ where: { companyId_userId: { companyId: company.id, userId } } });
        if (membership?.status === 'ACTIVE') companyId = company.id;
        else if (company.status === 'VERIFIED' && !membership) await tx.companyMembership.create({ data: { companyId: company.id, userId, role: 'MEMBER', status: 'PENDING' } });
      }
      const profile = await tx.profile.upsert({
        where: { userId },
        create: { userId, name: input.name.trim(), companyId, jobTitle: input.jobTitle.trim(), function: input.function.trim(), industryTags: input.skills, onboardingStep: 3 },
        update: { name: input.name.trim(), companyId, jobTitle: input.jobTitle.trim(), function: input.function.trim(), industryTags: input.skills, onboardingStep: 3 },
        include: profileInclude,
      });
      return profile;
    });
  }

  async getPreferences(userId: string) {
    const [profile, items] = await Promise.all([
      this.prisma.profile.findUnique({ where: { userId } }),
      this.prisma.profilePreference.findMany({
        where: { userId },
        orderBy: [{ kind: 'asc' }, { position: 'asc' }],
      }),
    ]);
    return {
      supplies: this.mapPreferenceItems(items.filter(({ kind }) => kind === 'SUPPLY')),
      demands: this.mapPreferenceItems(items.filter(({ kind }) => kind === 'DEMAND')),
      interests: this.mapPreferenceItems(items.filter(({ kind }) => kind === 'INTEREST')),
      skipped: Boolean(profile?.preferencesSkippedAt),
    };
  }

  async updatePreferences(userId: string, input: UpdatePreferencesDto) {
    const data = [
      ...this.preferenceData(userId, 'SUPPLY', input.supplies),
      ...this.preferenceData(userId, 'DEMAND', input.demands),
      ...this.preferenceData(userId, 'INTEREST', input.interests),
    ];
    await this.prisma.$transaction(async (tx) => {
      await tx.profilePreference.deleteMany({ where: { userId } });
      if (data.length) await tx.profilePreference.createMany({ data });
      await tx.profile.upsert({
        where: { userId },
        create: { userId, onboardingStep: 3 },
        update: { onboardingStep: 3, preferencesSkippedAt: null },
      });
    });
    return this.getPreferences(userId);
  }

  async skipPreferences(userId: string) {
    await this.prisma.profile.upsert({
      where: { userId },
      create: { userId, onboardingStep: 3, preferencesSkippedAt: new Date() },
      update: { onboardingStep: 3, preferencesSkippedAt: new Date() },
    });
    return this.getPreferences(userId);
  }

  private preferenceData(
    userId: string,
    kind: PreferenceKind,
    items: PreferenceItemDto[],
  ): Prisma.ProfilePreferenceCreateManyInput[] {
    return items.map((item, position) => ({
      userId,
      kind,
      key: item.key,
      label: item.label,
      isCustom: item.isCustom ?? false,
      position,
    }));
  }

  private mapPreferenceItems(items: Array<{ key: string; label: string | null; isCustom: boolean }>) {
    return items.map(({ key, label, isCustom }) => ({
      key,
      ...(label ? { label } : {}),
      ...(isCustom ? { isCustom } : {}),
    }));
  }
}
