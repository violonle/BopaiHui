import { BadRequestException, Injectable } from '@nestjs/common';
import type { CreateRecentVisitDto } from './recent-visits.dtos.js';
import { PrismaService } from '../../prisma/prisma.service.js';

@Injectable()
export class RecentVisitsService {
  constructor(private readonly prisma: PrismaService) {}

  async list(userId: string) {
    const visits = await this.prisma.recentVisit.findMany({ where: { userId }, orderBy: { visitedAt: 'desc' }, take: 50 });
    const [profiles, companies, opportunities] = await Promise.all([
      this.prisma.profile.findMany({ where: { userId: { in: visits.filter((visit) => visit.targetType === 'PERSON').map((visit) => visit.targetId) } }, include: { company: true } }),
      this.prisma.company.findMany({ where: { id: { in: visits.filter((visit) => visit.targetType === 'COMPANY').map((visit) => visit.targetId) } } }),
      this.prisma.opportunity.findMany({ where: { id: { in: visits.filter((visit) => visit.targetType === 'OPPORTUNITY').map((visit) => visit.targetId) } }, include: { company: true } }),
    ]);
    const peopleByUserId = new Map(profiles.map((profile) => [profile.userId, profile]));
    const companiesById = new Map(companies.map((company) => [company.id, company]));
    const opportunitiesById = new Map(opportunities.map((opportunity) => [opportunity.id, opportunity]));
    return { items: visits.flatMap((visit) => {
      if (visit.targetType === 'PERSON') {
        const profile = peopleByUserId.get(visit.targetId);
        if (!profile) return [];
        return [{ ...visit, title: profile.name ?? '博派会用户', description: [profile.jobTitle, profile.company?.name].filter(Boolean).join(' · '), meta: profile.city ?? '', tags: profile.industryTags, avatarUrl: profile.avatarUrl }];
      }
      if (visit.targetType === 'COMPANY') {
        const company = companiesById.get(visit.targetId);
        if (!company) return [];
        return [{ ...visit, title: company.name, description: company.description ?? '', meta: [company.employeeRange, company.city].filter(Boolean).join(' · '), tags: company.industryTags, avatarUrl: null }];
      }
      const opportunity = opportunitiesById.get(visit.targetId);
      if (!opportunity) return [];
      return [{ ...visit, title: opportunity.title, description: opportunity.description, meta: opportunity.city ?? '', tags: opportunity.tags, avatarUrl: null }];
    }) };
  }

  async create(userId: string, input: CreateRecentVisitDto) {
    await this.assertTarget(input.targetType, input.targetId);
    return this.prisma.recentVisit.upsert({
      where: { userId_targetType_targetId: { userId, targetType: input.targetType, targetId: input.targetId } },
      create: { userId, targetType: input.targetType, targetId: input.targetId },
      update: { visitedAt: new Date() },
    });
  }

  remove(userId: string, targetType: CreateRecentVisitDto['targetType'], targetId: string) {
    return this.prisma.recentVisit.deleteMany({ where: { userId, targetType, targetId } });
  }

  private async assertTarget(type: CreateRecentVisitDto['targetType'], id: string) {
    const found = type === 'PERSON'
      ? await this.prisma.profile.findUnique({ where: { userId: id }, select: { id: true } })
      : type === 'COMPANY'
        ? await this.prisma.company.findUnique({ where: { id }, select: { id: true } })
        : await this.prisma.opportunity.findUnique({ where: { id }, select: { id: true } });
    if (!found) throw new BadRequestException('访问对象不存在');
  }
}
