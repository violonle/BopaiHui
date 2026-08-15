import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service.js';
import { HomeFeedType } from './home.dtos.js';


@Injectable()
export class HomeService {
  constructor(private readonly prisma: PrismaService) {}

  private async topicList() {
    return this.prisma.topic.findMany({ orderBy: { updatedAt: 'desc' }, take: 10 });
  }

  async aggregate(userId: string | undefined) {
    const [profile, excludedIds, people, opportunities, dynamics] = await Promise.all([
      userId ? this.prisma.profile.findUnique({ where: { userId } }) : null,
      userId ? this.excludedUserIds(userId) : new Set<string>(),
      this.people(userId),
      this.opportunities(userId),
      this.prisma.dynamic.findMany({
        where: { author: { OR: [{ privacySetting: null }, { privacySetting: { searchable: true } }] } },
        include: { author: { include: { profile: { include: { company: true } } } }, company: true, opportunity: true },
        orderBy: { createdAt: 'desc' },
        take: 3,
      }),
    ]);
    const visiblePeople = people.filter(({ userId: id }) => !excludedIds.has(id));
    const visibleOpportunities = opportunities.filter(({ authorId }) => !excludedIds.has(authorId));
    const peopleDynamics = await Promise.all(dynamics.filter((dynamic) => !excludedIds.has(dynamic.authorId)).map(async (dynamic) => ({
      id: dynamic.id,
      type: 'PEOPLE',
      actorId: dynamic.authorId,
      actorName: dynamic.author.profile?.name ?? '行业伙伴',
      actorTitle: [dynamic.author.profile?.company?.name, dynamic.author.profile?.jobTitle].filter(Boolean).join(' · '),
      label: dynamic.type === 'COMPANY' ? '公司动态' : dynamic.type === 'OPPORTUNITY' ? '合作发布' : '个人动态',
      content: dynamic.content,
      mutualCount: userId ? await this.mutualCount(userId, dynamic.authorId) : 0,
      createdAt: dynamic.createdAt.toISOString(),
      actionUrl: dynamic.opportunityId ? `/opportunities/${dynamic.opportunityId}` : dynamic.companyId ? `/companies/${dynamic.companyId}` : `/people/${dynamic.authorId}`,
    })));
    const opportunityItems = visibleOpportunities.slice(0, 4).map((opportunity) => ({
      id: opportunity.id,
      title: opportunity.title,
      type: opportunity.type,
      companyName: opportunity.company?.name ?? opportunity.author.profile?.company?.name ?? '行业合作方',
      tags: opportunity.tags,
      budgetMin: opportunity.budgetMin,
      budgetMax: opportunity.budgetMax,
      publishedAt: opportunity.publishedAt?.toISOString() ?? opportunity.createdAt.toISOString(),
      actionUrl: `/opportunities/${opportunity.id}`,
    }));
    const topicList = await this.topicList();
    return {
      onboarding: { incomplete: !profile?.name, actionUrl: '/onboarding/identity' },
      radar: {
        peopleCount: visiblePeople.length,
        opportunityCount: visibleOpportunities.length,
        actionUrl: '/discover',
      },
      recommendedPeople: await Promise.all(visiblePeople.slice(0, 3).map(async (person) => ({
        id: person.userId,
        name: person.name ?? '行业伙伴',
        jobTitle: person.jobTitle,
        companyName: person.company?.name,
        tags: person.industryTags,
        mutualCount: userId ? await this.mutualCount(userId, person.userId) : 0,
        actionUrl: `/people/${person.userId}`,
      }))),
      peopleDynamics,
      opportunities: opportunityItems,
      topics: topicList.map(({ slug, title, type }) => ({ id: slug, title, type, actionUrl: `/topics/${slug}` })),
      emptyActions: [
        { label: '完善职业身份', actionUrl: '/onboarding/identity' },
        { label: '发现行业伙伴', actionUrl: '/discover' },
        { label: '发布合作需求', actionUrl: '/opportunities/new' },
      ],
    };
  }

  async feed(userId: string | undefined, type: HomeFeedType) {
    const [excludedIds, people, companies, opportunities, dynamics] = await Promise.all([
      userId ? this.excludedUserIds(userId) : new Set<string>(),
      this.people(userId),
      this.prisma.company.findMany({ where: { status: 'VERIFIED' }, orderBy: { updatedAt: 'desc' }, take: 20 }),
      this.opportunities(userId),
      this.prisma.dynamic.findMany({ where: { author: { OR: [{ privacySetting: null }, { privacySetting: { searchable: true } }] } }, include: { author: { include: { profile: { include: { company: true } } } }, company: true, opportunity: true }, orderBy: { createdAt: 'desc' }, take: 20 }),
    ]);
    const peopleItems = people.filter(({ userId: id }) => !excludedIds.has(id)).map((person) => ({
      id: `person-${person.userId}`,
      type: 'PEOPLE',
      actorId: person.userId,
      title: person.name ?? '行业伙伴',
      subtitle: [person.company?.name, person.jobTitle].filter(Boolean).join(' · '),
      label: '人脉更新',
      content: person.bio || '更新了职业信息。',
      createdAt: person.updatedAt.toISOString(),
      actionUrl: `/people/${person.userId}`,
    }));
    const companyItems = companies.map((company) => ({
      id: `company-${company.id}`,
      type: 'COMPANY',
      companyId: company.id,
      title: company.name,
      subtitle: company.industryTags.slice(0, 3).join(' · '),
      label: '公司动态',
      content: company.description || '查看公司信息和正在推进的合作机会。',
      createdAt: company.updatedAt.toISOString(),
      actionUrl: `/companies/${company.id}`,
    }));
    const opportunityItems = opportunities.filter(({ authorId }) => !excludedIds.has(authorId)).map((opportunity) => ({
      id: `opportunity-${opportunity.id}`,
      type: 'OPPORTUNITY',
      opportunityId: opportunity.id,
      title: opportunity.author.profile?.name ?? opportunity.company?.name ?? '行业合作方',
      subtitle: opportunity.company?.name ?? opportunity.author.profile?.jobTitle ?? '',
      label: '合作发布',
      content: opportunity.title,
      createdAt: (opportunity.publishedAt ?? opportunity.createdAt).toISOString(),
      actionUrl: `/opportunities/${opportunity.id}`,
    }));
    const dynamicItems = dynamics.filter((dynamic) => !excludedIds.has(dynamic.authorId)).map((dynamic) => ({
      id: dynamic.id,
      type: dynamic.type === 'TEXT' ? 'PEOPLE' : dynamic.type,
      title: dynamic.author.profile?.name ?? dynamic.company?.name ?? '行业伙伴',
      subtitle: [dynamic.author.profile?.company?.name, dynamic.author.profile?.jobTitle].filter(Boolean).join(' · '),
      label: dynamic.type === 'COMPANY' ? '公司动态' : dynamic.type === 'OPPORTUNITY' ? '合作发布' : '人脉动态',
      content: dynamic.content,
      createdAt: dynamic.createdAt.toISOString(),
      actionUrl: dynamic.opportunityId ? `/opportunities/${dynamic.opportunityId}` : dynamic.companyId ? `/companies/${dynamic.companyId}` : `/people/${dynamic.authorId}`,
    }));
    const topicList = await this.topicList();
    const topicItems = topicList.filter((topic) => !topic.createdById || !excludedIds.has(topic.createdById)).map((topic) => ({
      id: `topic-${topic.id}`,
      type: 'TOPIC',
      title: topic.title,
      subtitle: topic.type,
      label: '行业话题',
      content: topic.description,
      createdAt: topic.updatedAt.toISOString(),
      actionUrl: `/topics/${topic.slug}`,
    }));
    const items = [...dynamicItems, ...peopleItems, ...companyItems, ...opportunityItems, ...topicItems]
      .filter((item) => type === HomeFeedType.ALL || item.type === type)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    return { items, topics: topicList.map(({ slug, title }) => ({ id: slug, title, actionUrl: `/topics/${slug}` })) };
  }

  private people(userId: string | undefined) {
    return this.prisma.profile.findMany({
      where: {
        ...(userId ? { userId: { not: userId } } : {}),
        name: { not: null },
        OR: userId
          ? [{ user: { privacySetting: null } }, { user: { privacySetting: { searchable: true } } }]
          : [{ user: { privacySetting: null } }, { user: { privacySetting: { profileVisibility: 'PUBLIC' } } }],
      },
      include: { company: true },
      orderBy: { updatedAt: 'desc' },
      take: 20,
    });
  }

  private opportunities(userId: string | undefined) {
    return this.prisma.opportunity.findMany({
      where: {
        status: 'PUBLISHED',
        removedAt: null,
        OR: [{ visibility: 'PUBLIC' }, ...(userId ? [{ authorId: userId }] : [])],
        AND: [{ OR: [{ expiresAt: null }, { expiresAt: { gt: new Date() } }] }],
      },
      include: { company: true, author: { include: { profile: { include: { company: true } } } } },
      orderBy: { publishedAt: 'desc' },
      take: 20,
    });
  }

  private async excludedUserIds(userId: string) {
    const blocks = await this.prisma.userBlock.findMany({
      where: { OR: [{ blockerId: userId }, { blockedId: userId }] },
    });
    return new Set(blocks.map((block) => block.blockerId === userId ? block.blockedId : block.blockerId));
  }

  private async mutualCount(firstId: string, secondId: string) {
    const [first, second] = await Promise.all([this.connectionIds(firstId), this.connectionIds(secondId)]);
    return first.filter((id) => second.includes(id)).length;
  }

  private async connectionIds(userId: string) {
    const rows = await this.prisma.connection.findMany({ where: { status: 'ACCEPTED', OR: [{ requesterId: userId }, { recipientId: userId }] }, select: { requesterId: true, recipientId: true } });
    return rows.map(({ requesterId, recipientId }) => requesterId === userId ? recipientId : requesterId);
  }
}
