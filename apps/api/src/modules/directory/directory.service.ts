import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import type { Prisma } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service.js';
import { PrivacyService } from '../privacy/privacy.service.js';

@Injectable()
export class DirectoryService {
  constructor(private readonly prisma: PrismaService, private readonly privacy: PrivacyService) {}

  async profile(viewerId: string | undefined, targetId: string) {
    const profile = await this.prisma.profile.findUnique({
      where: { userId: targetId }, include: { company: true, experiences: { orderBy: { startedAt: 'desc' } }, user: { select: { createdAt: true, privacySetting: true } } },
    });
    if (!profile?.identityType) throw new NotFoundException('人物不存在');
    const [connected, targetConnectionIds, viewerConnectionIds, relationship, viewerProfile] = await Promise.all([
      viewerId ? this.isConnected(viewerId, targetId) : false,
      this.connectionIds(targetId),
      viewerId ? this.connectionIds(viewerId) : [],
      viewerId ? this.privacy.relationship(viewerId, targetId) : { owner: false, connected: false, blocked: false },
      viewerId ? this.prisma.profile.findUnique({ where: { userId: viewerId }, select: { city: true, industryTags: true } }) : null,
    ]);
    const commonConnectionsCount = viewerId ? viewerConnectionIds.filter((id) => targetConnectionIds.includes(id)).length : 0;
    const sharedTags = viewerProfile?.industryTags.filter((tag) => profile.industryTags.includes(tag)) ?? [];
    const matchScore = viewerProfile && viewerId !== targetId
      ? Math.min(99, 62 + sharedTags.length * 12 + (viewerProfile.city && viewerProfile.city === profile.city ? 6 : 0) + commonConnectionsCount * 4)
      : null;
    if (relationship.blocked) throw new ForbiddenException('无权查看该用户');
    const settings = profile.user.privacySetting;
    const isRegistered = Boolean(viewerId);
    if (settings && !this.privacy.allowed(settings.profileVisibility, relationship, isRegistered)) throw new ForbiddenException('无权查看该用户');
    const contactVisibility = settings?.contactVisibility ?? (profile.contactVisibility === 'PRIVATE' ? 'SELF' : profile.contactVisibility);
    const canViewContact = this.privacy.allowed(contactVisibility, relationship, isRegistered);
    const canViewCareer = !settings || this.privacy.allowed(settings.careerVisibility, relationship, isRegistered);
    const canViewCompany = !settings || this.privacy.allowed(settings.currentCompanyVisibility, relationship, isRegistered);
    const [dynamicsCount, cooperationCount] = await Promise.all([
      this.prisma.dynamic.count({ where: { authorId: targetId, author: { OR: [{ privacySetting: null }, { privacySetting: { searchable: true } }] } } }),
      viewerId ? this.prisma.crmRecord.count({ where: { ownerId: viewerId, contactId: targetId } }) : Promise.resolve(0),
    ]);
    return {
      id: profile.userId, name: profile.name ?? '博派会用户', avatarUrl: profile.avatarUrl,
      jobTitle: canViewCareer ? profile.jobTitle : null, company: canViewCompany && profile.company ? { id: profile.company.id, name: profile.company.name, verified: profile.company.status === 'VERIFIED' } : null,
      city: profile.city, seniority: profile.seniority, function: profile.function, tags: profile.industryTags,
      bio: profile.bio, experiences: canViewCareer ? profile.experiences : [], commonConnectionsCount, connectionCount: targetConnectionIds.length,
      experienceYears: canViewCareer ? this.experienceYears(profile.experiences) : null, sharedTags, matchScore,
      dynamicsCount, cooperationCount, updatedAt: profile.updatedAt.toISOString(),
      connectionStatus: viewerId === targetId ? 'SELF' : connected ? 'ACCEPTED' : 'NONE',
      contact: canViewContact ? { email: profile.contactEmail, wechat: profile.contactWechat } : null,
      joinedAt: profile.user.createdAt,
    };
  }

  async company(viewerId: string | undefined, id: string) {
    const connectionIds = viewerId ? await this.connectionIds(viewerId) : [];
    const visibleOpportunity: Prisma.OpportunityWhereInput = viewerId
      ? { OR: [{ visibility: 'PUBLIC' }, { authorId: viewerId }, { visibility: 'CONNECTIONS', authorId: { in: connectionIds } }] }
      : { visibility: 'PUBLIC' };
    const company = await this.prisma.company.findUnique({ where: { id }, include: {
      profiles: { where: { identityType: { not: null } }, take: 8, orderBy: { updatedAt: 'desc' } },
      opportunities: { where: {
        status: 'PUBLISHED',
        AND: [
          { OR: [{ expiresAt: null }, { expiresAt: { gt: new Date() } }] },
          visibleOpportunity,
        ],
      }, take: 8, orderBy: { createdAt: 'desc' } },
      dynamics: { where: { author: { OR: [{ privacySetting: null }, { privacySetting: { searchable: true } }] } }, include: { author: { include: { profile: true } } }, orderBy: { createdAt: 'desc' }, take: 8 },
    } });
    if (!company) throw new NotFoundException('公司不存在');
    return {
      ...company,
      members: company.profiles.map((profile) => ({ id: profile.userId, name: profile.name ?? '博派会用户', avatarUrl: profile.avatarUrl, jobTitle: profile.jobTitle })),
      dynamics: company.dynamics.map((dynamic) => ({ id: dynamic.id, content: dynamic.content, createdAt: dynamic.createdAt, author: dynamic.author.profile?.name ?? '博派会用户', actionUrl: `/companies/${company.id}` })),
      profiles: undefined,
    };
  }

  private async isConnected(firstId: string, secondId: string) {
    return Boolean(await this.prisma.connection.findFirst({ where: { status: 'ACCEPTED', OR: [{ requesterId: firstId, recipientId: secondId }, { requesterId: secondId, recipientId: firstId }] } }));
  }

  private async connectionIds(userId: string) {
    const rows = await this.prisma.connection.findMany({ where: { status: 'ACCEPTED', OR: [{ requesterId: userId }, { recipientId: userId }] }, select: { requesterId: true, recipientId: true } });
    return rows.map(({ requesterId, recipientId }) => requesterId === userId ? recipientId : requesterId);
  }

  private experienceYears(experiences: Array<{ startedAt: Date }>) {
    const earliest = experiences.reduce<Date | null>((value, experience) => value && value < experience.startedAt ? value : experience.startedAt, null);
    if (!earliest) return null;
    return Math.max(0, Math.floor((Date.now() - earliest.getTime()) / (365.25 * 24 * 60 * 60 * 1000)));
  }
}
