import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service.js';
import type { InitialMatchingQueryDto, MatchingFeedbackDto } from './matching.dtos.js';

@Injectable()
export class MatchingService {
  constructor(private readonly prisma: PrismaService) {}

  async getInitial(userId: string, query: InitialMatchingQueryDto) {
    const [viewer, candidates, viewerConnections] = await Promise.all([
      this.prisma.user.findUnique({
        where: { id: userId },
        include: { profile: true, preferences: true },
      }),
      this.prisma.user.findMany({
        where: {
          id: { not: userId },
          profile: { is: { identityType: { not: null }, onboardingStep: { gte: 3 } } },
          recommendationFeedbackReceived: { none: { userId, type: 'HIDE' } },
        },
        include: { profile: { include: { company: true } }, preferences: true },
      }),
      this.acceptedConnectionIds(userId),
    ]);
    if (!viewer?.profile) return { total: 0, items: [] };
    const viewerProfile = viewer.profile;

    const scored = await Promise.all(candidates.map(async (candidate) => {
      const candidateConnections = await this.acceptedConnectionIds(candidate.id);
      const mutualIds = viewerConnections.filter((id) => candidateConnections.includes(id));
      const viewerInterests = viewer.preferences.filter(({ kind }) => kind === 'INTEREST').map(({ key }) => key);
      const candidateInterests = candidate.preferences.filter(({ kind }) => kind === 'INTEREST').map(({ key }) => key);
      const viewerDemands = viewer.preferences.filter(({ kind }) => kind === 'DEMAND').map(({ key }) => key);
      const candidateSupplies = candidate.preferences.filter(({ kind }) => kind === 'SUPPLY').map(({ key }) => key);
      const sharedInterests = viewerInterests.filter((key) => candidateInterests.includes(key));
      const complementary = viewerDemands.filter((key) => candidateSupplies.includes(key));
      const sameCity = Boolean(viewerProfile.city && viewerProfile.city === candidate.profile?.city);
      const commonIndustry = viewerProfile.industryTags.filter((tag) => candidate.profile?.industryTags.includes(tag));
      const score = Math.min(99, 45 + complementary.length * 20 + sharedInterests.length * 12 + commonIndustry.length * 8 + (sameCity ? 5 : 0) + mutualIds.length * 5);
      const reasons = [
        complementary.length ? '你正在寻找的方向与对方能够提供的资源相匹配' : null,
        commonIndustry.length ? `你们都关注${commonIndustry.slice(0, 2).join('、')}` : null,
        sameCity ? `你们都在${viewerProfile.city}` : null,
        mutualIds.length ? `你们有${mutualIds.length}位共同联系人` : null,
      ].filter((reason): reason is string => Boolean(reason));
      const category = mutualIds.length ? 'INTRODUCTION' : complementary.length ? 'COOPERATION' : 'PEER';
      return {
        userId: candidate.id,
        name: candidate.profile?.name ?? '博派会用户',
        avatarUrl: candidate.profile?.avatarUrl,
        company: candidate.profile?.company?.name,
        jobTitle: candidate.profile?.jobTitle,
        city: candidate.profile?.city,
        tags: candidate.profile?.industryTags ?? [],
        score,
        reasons,
        commonConnectionsCount: mutualIds.length,
        commonConnectionIds: mutualIds,
        category,
      };
    }));
    const visible = scored
      .filter((item) => query.category === 'ALL' || item.category === query.category)
      .sort((a, b) => b.score - a.score || a.userId.localeCompare(b.userId));
    const start = (query.batch * 6) % Math.max(visible.length, 1);
    return { total: visible.length, items: [...visible.slice(start), ...visible.slice(0, start)].slice(0, 6) };
  }

  async recordFeedback(userId: string, candidateId: string, input: MatchingFeedbackDto) {
    const candidate = await this.prisma.user.findUnique({ where: { id: candidateId } });
    if (!candidate || candidateId === userId) throw new NotFoundException('推荐对象不存在');
    return this.prisma.recommendationFeedback.upsert({
      where: { userId_candidateId: { userId, candidateId } },
      create: { userId, candidateId, type: input.type },
      update: { type: input.type },
      select: { candidateId: true, type: true, updatedAt: true },
    });
  }

  private async acceptedConnectionIds(userId: string) {
    const rows = await this.prisma.connection.findMany({
      where: {
        status: 'ACCEPTED',
        OR: [{ requesterId: userId }, { recipientId: userId }],
      },
      select: { requesterId: true, recipientId: true },
    });
    return rows.map(({ requesterId, recipientId }) => requesterId === userId ? recipientId : requesterId);
  }
}
