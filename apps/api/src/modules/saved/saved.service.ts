import { BadRequestException, Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service.js';
import type { CreateSavedItemDto } from './saved.dtos.js';

@Injectable()
export class SavedService {
  constructor(private readonly prisma: PrismaService) {}

  async list(userId: string) {
    const items = await this.prisma.savedItem.findMany({ where: { userId }, orderBy: { createdAt: 'desc' } });
    const [profiles, companies, opportunities] = await Promise.all([
      this.prisma.profile.findMany({ where: { userId: { in: items.filter((item) => item.targetType === 'PERSON').map((item) => item.targetId) } }, include: { company: true } }),
      this.prisma.company.findMany({ where: { id: { in: items.filter((item) => item.targetType === 'COMPANY').map((item) => item.targetId) } } }),
      this.prisma.opportunity.findMany({ where: { id: { in: items.filter((item) => item.targetType === 'OPPORTUNITY').map((item) => item.targetId) } }, include: { company: true } }),
    ]);
    const peopleByUserId = new Map(profiles.map((profile) => [profile.userId, profile]));
    const companiesById = new Map(companies.map((company) => [company.id, company]));
    const opportunitiesById = new Map(opportunities.map((opportunity) => [opportunity.id, opportunity]));
    return { items: items.flatMap((item) => {
      if (item.targetType === 'PERSON') {
        const profile = peopleByUserId.get(item.targetId);
        if (!profile) return [];
        return [{ ...item, title: profile.name ?? '博派会用户', description: [profile.jobTitle, profile.company?.name].filter(Boolean).join(' · '), meta: profile.city ?? '', tags: profile.industryTags, avatarUrl: profile.avatarUrl }];
      }
      if (item.targetType === 'COMPANY') {
        const company = companiesById.get(item.targetId);
        if (!company) return [];
        return [{ ...item, title: company.name, description: company.description ?? '', meta: [company.employeeRange, company.city].filter(Boolean).join(' · '), tags: company.industryTags }];
      }
      const opportunity = opportunitiesById.get(item.targetId);
      if (!opportunity) return [];
      return [{ ...item, title: opportunity.title, description: opportunity.description, meta: opportunity.city ?? '', tags: opportunity.tags }];
    }) };
  }

  async create(userId: string, input: CreateSavedItemDto) {
    await this.assertTarget(input.targetType, input.targetId);
    return this.prisma.savedItem.upsert({ where: { userId_targetType_targetId: { userId, targetType: input.targetType, targetId: input.targetId } }, create: { userId, targetType: input.targetType, targetId: input.targetId }, update: {} });
  }

  remove(userId: string, targetType: CreateSavedItemDto['targetType'], targetId: string) {
    return this.prisma.savedItem.deleteMany({ where: { userId, targetType, targetId } });
  }

  private async assertTarget(type: CreateSavedItemDto['targetType'], id: string) {
    const found = type === 'PERSON' ? await this.prisma.profile.findUnique({ where: { userId: id }, select: { id: true } }) : type === 'COMPANY' ? await this.prisma.company.findUnique({ where: { id }, select: { id: true } }) : await this.prisma.opportunity.findUnique({ where: { id }, select: { id: true } });
    if (!found) throw new BadRequestException('收藏对象不存在');
  }
}
