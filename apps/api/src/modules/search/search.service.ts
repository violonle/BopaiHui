import { Injectable } from '@nestjs/common';
import type { Prisma } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service.js';
import { SearchSort, SearchType, type SearchQueryDto } from './search.dtos.js';

@Injectable()
export class SearchService {
  constructor(private readonly prisma: PrismaService) {}

  async search(viewerId: string | undefined, query: SearchQueryDto) {
    if (query.type === SearchType.PROJECTS || query.type === SearchType.ARTICLES) {
      return { total: 0, items: [], facets: await this.facets() };
    }
    const viewer = viewerId ? await this.prisma.profile.findUnique({ where: { userId: viewerId } }) : null;
    const types = query.type === SearchType.ALL
      ? [SearchType.PEOPLE, SearchType.COMPANIES, SearchType.OPPORTUNITIES]
      : [query.type];
    const groups = await Promise.all(types.map((type) => {
      if (type === SearchType.PEOPLE) return this.people(viewerId, viewer, query);
      if (type === SearchType.COMPANIES) return this.companies(query);
      return this.opportunities(viewerId, query);
    }));
    const items = groups.flat().sort((left, right) => query.sort === SearchSort.RECENT
      ? right.updatedAt.getTime() - left.updatedAt.getTime()
      : right.matchScore - left.matchScore || right.updatedAt.getTime() - left.updatedAt.getTime());
    return { total: items.length, items: items.slice(0, query.limit).map((item) => this.publicItem(item)), facets: await this.facets() };
  }

  private async people(viewerId: string | undefined, viewer: { city: string | null; industryTags: string[] } | null, query: SearchQueryDto) {
    const q = query.q.trim();
    const where: Prisma.ProfileWhereInput = {
      ...(viewerId ? { userId: { not: viewerId } } : {}), identityType: { not: null },
      ...(query.city ? { city: query.city } : {}),
      ...(query.seniority ? { seniority: query.seniority } : {}),
      ...(query.industry ? { industryTags: { has: query.industry } } : {}),
      ...(query.function ? { function: query.function } : {}),
      ...(query.companyId ? { companyId: query.companyId } : {}),
      ...(query.verified ? { company: { status: 'VERIFIED' } } : {}),
      ...(q ? { OR: [
        { name: { contains: q, mode: 'insensitive' } },
        { jobTitle: { contains: q, mode: 'insensitive' } },
        { company: { name: { contains: q, mode: 'insensitive' } } },
        { industryTags: { has: q } },
      ] } : {}),
    };
    const profiles = await this.prisma.profile.findMany({ where, include: { company: true, experiences: { select: { startedAt: true } } }, take: query.limit * 2 });
    const viewerConnections = viewerId ? await this.connectionIds(viewerId) : [];
    const result = await Promise.all(profiles.map(async (profile) => {
      const targetConnections = viewerId ? await this.connectionIds(profile.userId) : [];
      const commonConnectionsCount = viewerConnections.filter((id) => targetConnections.includes(id)).length;
      const sharedTags = viewer?.industryTags.filter((tag) => profile.industryTags.includes(tag)) ?? [];
      const matchScore = viewerId
        ? Math.min(99, 62 + sharedTags.length * 12 + (viewer?.city && viewer.city === profile.city ? 6 : 0) + commonConnectionsCount * 4)
        : this.relevanceScore([profile.name, profile.jobTitle, profile.company?.name, ...profile.industryTags], q);
      const experienceYears = profile.experiences.length ? Math.max(0, Math.floor((Date.now() - Math.min(...profile.experiences.map(({ startedAt }) => startedAt.getTime()))) / (365.25 * 24 * 60 * 60 * 1000))) : null;
      return { type: 'PEOPLE', id: profile.userId, title: profile.name ?? '博派会用户', subtitle: [profile.jobTitle, profile.company?.name].filter(Boolean).join(' · '), city: profile.city, tags: profile.industryTags, avatarUrl: profile.avatarUrl, verified: profile.company?.status === 'VERIFIED', commonConnectionsCount, connectionCount: targetConnections.length, experienceYears, matchScore, updatedAt: profile.updatedAt };
    }));
    return query.hasCommonConnections ? result.filter(({ commonConnectionsCount }) => commonConnectionsCount > 0) : result;
  }

  private async companies(query: SearchQueryDto) {
    const q = query.q.trim();
    const companies = await this.prisma.company.findMany({ where: {
      ...(query.city ? { city: query.city } : {}), ...(query.industry ? { industryTags: { has: query.industry } } : {}),
      ...(query.verified ? { status: 'VERIFIED' } : {}),
      ...(q ? { OR: [{ name: { contains: q, mode: 'insensitive' } }, { description: { contains: q, mode: 'insensitive' } }, { industryTags: { has: q } }] } : {}),
    }, include: { _count: { select: { profiles: true, opportunities: true } } }, take: query.limit });
    return companies.map((company) => ({ type: 'COMPANIES', id: company.id, title: company.name, subtitle: company.description, city: company.city, tags: company.industryTags, verified: company.status === 'VERIFIED', memberCount: company._count.profiles, opportunityCount: company._count.opportunities, matchScore: this.relevanceScore([company.name, company.description, ...company.industryTags], q), updatedAt: company.updatedAt }));
  }

  private async opportunities(viewerId: string | undefined, query: SearchQueryDto) {
    const q = query.q.trim();
    const connectionIds = viewerId ? await this.connectionIds(viewerId) : [];
    const visibleOpportunity: Prisma.OpportunityWhereInput = viewerId
      ? { OR: [{ visibility: 'PUBLIC' }, { authorId: viewerId }, { visibility: 'CONNECTIONS', authorId: { in: connectionIds } }] }
      : { visibility: 'PUBLIC' };
    const opportunities = await this.prisma.opportunity.findMany({ where: {
      status: 'PUBLISHED',
      AND: [
        { OR: [{ expiresAt: null }, { expiresAt: { gt: new Date() } }] },
          visibleOpportunity,
      ],
      ...(query.city ? { city: query.city } : {}), ...(query.industry ? { tags: { has: query.industry } } : {}),
      ...(query.companyId ? { companyId: query.companyId } : {}),
      ...(q ? { OR: [{ title: { contains: q, mode: 'insensitive' } }, { description: { contains: q, mode: 'insensitive' } }, { tags: { has: q } }] } : {}),
    }, include: { company: true }, take: query.limit });
    return opportunities.map((opportunity) => ({ type: 'OPPORTUNITIES', id: opportunity.id, title: opportunity.title, subtitle: opportunity.company?.name ?? opportunity.description, city: opportunity.city, tags: opportunity.tags, verified: opportunity.company?.status === 'VERIFIED', matchScore: this.relevanceScore([opportunity.title, opportunity.description, opportunity.company?.name, ...opportunity.tags], q), updatedAt: opportunity.updatedAt }));
  }

  private async connectionIds(userId: string) {
    const rows = await this.prisma.connection.findMany({ where: { status: 'ACCEPTED', OR: [{ requesterId: userId }, { recipientId: userId }] }, select: { requesterId: true, recipientId: true } });
    return rows.map(({ requesterId, recipientId }) => requesterId === userId ? recipientId : requesterId);
  }

  private async facets() {
    const profiles = await this.prisma.profile.findMany({ where: { identityType: { not: null } }, select: { city: true, seniority: true, industryTags: true } });
    const companies = await this.prisma.company.findMany({ select: { city: true, industryTags: true } });
    return {
      industries: [...new Set([...profiles.flatMap(({ industryTags }) => industryTags), ...companies.flatMap(({ industryTags }) => industryTags)])].sort(),
      cities: [...new Set([...profiles.map(({ city }) => city), ...companies.map(({ city }) => city)].filter((city): city is string => Boolean(city)))].sort(),
      seniorities: [...new Set(profiles.map(({ seniority }) => seniority).filter((seniority): seniority is NonNullable<typeof seniority> => Boolean(seniority)))].sort(),
    };
  }

  private relevanceScore(values: Array<string | null | undefined>, query: string) {
    const normalized = query.trim().toLocaleLowerCase();
    if (!normalized) return 0;
    const text = values.filter(Boolean).join(' ').toLocaleLowerCase();
    if (text === normalized) return 99;
    if (values.some((value) => value?.toLocaleLowerCase().startsWith(normalized))) return 90;
    if (text.includes(normalized)) return 80;
    return 0;
  }

  private publicItem<T extends { updatedAt: Date }>(item: T): Omit<T, 'updatedAt'> {
    const copy = { ...item };
    delete (copy as Partial<T>).updatedAt;
    return copy;
  }
}
