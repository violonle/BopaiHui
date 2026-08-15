import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service.js';
import type { AuditQueryDto, CreateVerificationDto, ReviewVerificationDto, VerificationQueryDto } from './verification.dtos.js';
import { PrivateObjectStorageService } from './private-object-storage.service.js';

const detailed = { materials: { select: { id: true, createdAt: true } }, reviewer: { include: { profile: true } } } as const;

@Injectable()
export class VerificationService {
  constructor(private readonly prisma: PrismaService, private readonly storage: PrivateObjectStorageService) {}

  upload(userId: string, mimeType: string) { return this.storage.createUpload(userId, mimeType); }

  async canReview(userId: string, superAdmin: boolean) {
    if (superAdmin) return true;
    return Boolean(await this.prisma.adminRoleAssignment.findFirst({
      where: { userId, role: { active: true, permissions: { has: 'VERIFICATION_REVIEW' } } },
      select: { userId: true },
    }));
  }

  async create(userId: string, input: CreateVerificationDto) {
    if (input.type === 'CORPORATE_EMAIL' && !input.corporateEmail) throw new BadRequestException('企业邮箱认证需填写企业邮箱');
    if (input.type === 'BADGE_CARD' && !input.materialKeys.length) throw new BadRequestException('请上传名片或工牌材料');
    if (input.type === 'PEER_INVITATION' && !input.peerInviterId) throw new BadRequestException('同行邀请认证需选择邀请人');
    const active = await this.prisma.professionalVerification.findFirst({ where: { applicantId: userId, status: 'PENDING' } });
    if (active) throw new ConflictException('已有认证申请正在审核');
    for (const key of input.materialKeys) if (!key.startsWith(`verifications/${userId}/`)) throw new BadRequestException('认证材料无效');
    return this.prisma.professionalVerification.create({ data: {
      applicantId: userId, type: input.type, statement: input.statement,
      corporateEmail: input.corporateEmail, peerInviterId: input.peerInviterId,
      materials: { create: input.materialKeys.map((objectKey) => ({ objectKey })) },
    }, include: detailed });
  }

  listMine(userId: string) { return this.prisma.professionalVerification.findMany({ where: { applicantId: userId }, include: detailed, orderBy: { createdAt: 'desc' } }); }

  async getMine(userId: string, id: string) {
    const item = await this.prisma.professionalVerification.findFirst({ where: { id, applicantId: userId }, include: detailed });
    if (!item) throw new NotFoundException('认证申请不存在');
    return item;
  }

  async material(userId: string, id: string, index: number, canReview: boolean) {
    const item = await this.prisma.professionalVerification.findUnique({ where: { id }, include: { materials: { orderBy: { createdAt: 'asc' } } } });
    if (!item || (item.applicantId !== userId && !canReview)) throw new NotFoundException('认证材料不存在');
    const material = item.materials[index];
    if (!material) throw new NotFoundException('认证材料不存在');
    return this.storage.createAccess(material.objectKey);
  }

  async listAdmin(query: VerificationQueryDto) {
    const items = await this.prisma.professionalVerification.findMany({ where: query.status ? { status: query.status } : {}, include: { ...detailed, applicant: { include: { profile: true } } }, orderBy: { createdAt: 'desc' } });
    return { items };
  }

  async review(actorId: string, id: string, input: ReviewVerificationDto) {
    if (input.decision === 'REJECTED' && !input.reason?.trim()) throw new BadRequestException('驳回时必须填写原因');
    const item = await this.prisma.professionalVerification.findUnique({ where: { id } });
    if (!item) throw new NotFoundException('认证申请不存在');
    if (item.status !== 'PENDING') throw new ConflictException('该申请已处理');
    return this.prisma.$transaction(async (tx) => {
      const verification = await tx.professionalVerification.update({ where: { id }, data: { status: input.decision, rejectionReason: input.decision === 'REJECTED' ? input.reason!.trim() : null, reviewedById: actorId, reviewedAt: new Date() }, include: detailed });
      await tx.auditLog.create({ data: { actorId, action: `VERIFICATION_${input.decision}`, resource: 'VERIFICATION', resourceId: id, metadata: input.reason ? { reason: input.reason } : undefined } });
      return verification;
    });
  }

  async audit(query: AuditQueryDto) {
    const items = await this.prisma.auditLog.findMany({ where: query.resource ? { resource: query.resource } : {}, include: { actor: { include: { profile: true } } }, orderBy: { createdAt: 'desc' }, take: Math.min(Math.max(query.limit, 1), 100) });
    return { items: items.map(({ actor, ...item }) => ({ ...item, actorName: actor.profile?.name ?? '未完善用户' })) };
  }
}
