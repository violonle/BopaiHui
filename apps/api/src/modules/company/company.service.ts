import { BadRequestException, ConflictException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { randomBytes } from 'node:crypto';
import { PrismaService } from '../../prisma/prisma.service.js';
import { PrivateObjectStorageService } from '../verification/private-object-storage.service.js';
import type {
  CompanyMemberReviewDto,
  CompanyMemberRoleDto,
  CompanyVerificationQueryDto,
  CreateCompanyDto,
  CreateCompanyInvitationDto,
  CreateCompanyVerificationDto,
  ReviewCompanyVerificationDto,
} from './company.dtos.js';

function normalizeName(name: string) {
  return name.trim().toLocaleLowerCase('zh-CN').replaceAll(/\s+/g, '');
}

@Injectable()
export class CompanyService {
  constructor(private readonly prisma: PrismaService, private readonly storage: PrivateObjectStorageService) {}

  async search(query: string) {
    const q = query.trim();
    const items = await this.prisma.company.findMany({
      where: { name: { contains: q, mode: 'insensitive' } },
      orderBy: [{ status: 'desc' }, { createdAt: 'desc' }],
      take: 10,
    });
    return { items };
  }

  async create(userId: string, input: CreateCompanyDto) {
    const name = input.name.trim();
    const normalizedName = normalizeName(name);
    const existing = await this.prisma.company.findUnique({ where: { normalizedName } });
    if (existing) throw new ConflictException('企业已存在，请直接申请加入或联系管理员');
    return this.prisma.$transaction(async (tx) => {
      const company = await tx.company.create({
        data: {
          name,
          normalizedName,
          city: input.city?.trim() || null,
          industryTags: input.industryTags ?? [],
          description: input.description?.trim() || null,
          employeeRange: input.employeeRange?.trim() || null,
          createdById: userId,
        },
      });
      const membership = await tx.companyMembership.create({ data: { companyId: company.id, userId, role: 'ADMIN', status: 'ACTIVE', approvedById: userId, approvedAt: new Date() } });
      await tx.profile.upsert({ where: { userId }, create: { userId, companyId: company.id, onboardingStep: 1 }, update: { companyId: company.id } });
      return { ...company, membership };
    });
  }

  async mine(userId: string) {
    const memberships = await this.prisma.companyMembership.findMany({
      where: { userId, status: { in: ['ACTIVE', 'PENDING'] } },
      include: { company: { include: { verifications: { orderBy: { createdAt: 'desc' }, take: 1, include: { materials: true } } } } },
      orderBy: { updatedAt: 'desc' },
    });
    return { items: memberships.map(({ company, ...membership }) => ({ ...company, membership, verification: company.verifications[0] ?? null })) };
  }

  async createVerificationUpload(userId: string, companyId: string, mimeType: string) {
    await this.requireCompanyAdmin(userId, companyId, false);
    return this.storage.createCompanyUpload(userId, companyId, mimeType);
  }

  async submitVerification(userId: string, companyId: string, input: CreateCompanyVerificationDto) {
    await this.requireCompanyAdmin(userId, companyId, false);
    const company = await this.prisma.company.findUnique({ where: { id: companyId }, select: { status: true } });
    if (!company) throw new NotFoundException('企业不存在');
    if (company.status === 'VERIFIED') throw new ConflictException('企业已认证');
    const active = await this.prisma.companyVerification.findFirst({ where: { companyId, status: 'PENDING' } });
    if (active) throw new ConflictException('企业认证申请正在审核中');
    const types = input.materials.map((material) => material.type);
    if (types.length !== 2 || new Set(types).size !== 2 || !types.includes('APPLICATION') || !types.includes('LICENSE')) throw new BadRequestException('请分别上传盖章申请书和营业执照');
    for (const material of input.materials) {
      if (!material.objectKey.startsWith(`company-verifications/${companyId}/${userId}/`)) throw new BadRequestException('认证材料无效');
    }
    return this.prisma.companyVerification.create({
      data: {
        companyId,
        applicantId: userId,
        statement: input.statement.trim(),
        materials: { create: input.materials.map(({ type, objectKey }) => ({ type, objectKey })) },
      },
      include: { materials: true },
    });
  }

  async requestJoin(userId: string, companyId: string) {
    const company = await this.prisma.company.findUnique({ where: { id: companyId }, select: { id: true, name: true, status: true } });
    if (!company) throw new NotFoundException('企业不存在');
    if (company.status !== 'VERIFIED') throw new ConflictException('企业认证通过后才可申请加入');
    const current = await this.prisma.companyMembership.findUnique({ where: { companyId_userId: { companyId, userId } } });
    if (current?.status === 'ACTIVE') throw new ConflictException('你已是该企业成员');
    if (current?.status === 'PENDING') return current;
    return this.prisma.companyMembership.upsert({
      where: { companyId_userId: { companyId, userId } },
      create: { companyId, userId, role: 'MEMBER', status: 'PENDING' },
      update: { role: 'MEMBER', status: 'PENDING', appliedAt: new Date(), approvedAt: null, approvedById: null },
    });
  }

  async manage(userId: string, companyId: string) {
    const membership = await this.requireCompanyMember(userId, companyId);
    const company = await this.prisma.company.findUnique({
      where: { id: companyId },
      include: { verifications: { orderBy: { createdAt: 'desc' }, take: 1, include: { materials: true } } },
    });
    if (!company) throw new NotFoundException('企业不存在');
    const [members, requests, invitations] = await Promise.all([
      this.prisma.companyMembership.findMany({ where: { companyId, status: 'ACTIVE' }, include: { user: { include: { profile: true } } }, orderBy: [{ role: 'asc' }, { createdAt: 'asc' }] }),
      membership.role === 'ADMIN' ? this.prisma.companyMembership.findMany({ where: { companyId, status: 'PENDING' }, include: { user: { include: { profile: true } } }, orderBy: { appliedAt: 'asc' } }) : Promise.resolve([]),
      membership.role === 'ADMIN' ? this.prisma.companyInvitation.findMany({ where: { companyId }, include: { invitee: { include: { profile: true } } }, orderBy: { createdAt: 'desc' }, take: 30 }) : Promise.resolve([]),
    ]);
    return { company, membership, members, requests, invitations };
  }

  async reviewMember(actorId: string, companyId: string, userId: string, input: CompanyMemberReviewDto) {
    await this.requireCompanyAdmin(actorId, companyId);
    const membership = await this.prisma.companyMembership.findUnique({ where: { companyId_userId: { companyId, userId } } });
    if (!membership || membership.status !== 'PENDING') throw new NotFoundException('待审批的加入申请不存在');
    if (input.decision === 'REJECT') return this.prisma.companyMembership.update({ where: { id: membership.id }, data: { status: 'REJECTED', approvedById: actorId, approvedAt: new Date() } });
    return this.prisma.$transaction(async (tx) => {
      const updated = await tx.companyMembership.update({ where: { id: membership.id }, data: { status: 'ACTIVE', role: input.role ?? 'MEMBER', approvedById: actorId, approvedAt: new Date() } });
      await tx.profile.upsert({ where: { userId }, create: { userId, companyId, onboardingStep: 1 }, update: { companyId } });
      return updated;
    });
  }

  async updateMemberRole(actorId: string, companyId: string, userId: string, input: CompanyMemberRoleDto) {
    await this.requireCompanyAdmin(actorId, companyId);
    const target = await this.prisma.companyMembership.findUnique({ where: { companyId_userId: { companyId, userId } } });
    if (!target || target.status !== 'ACTIVE') throw new NotFoundException('企业成员不存在');
    if (target.role === 'ADMIN' && input.role === 'MEMBER') {
      const admins = await this.prisma.companyMembership.count({ where: { companyId, role: 'ADMIN', status: 'ACTIVE' } });
      if (admins <= 1) throw new ConflictException('企业至少需要保留一名管理员');
    }
    return this.prisma.companyMembership.update({ where: { id: target.id }, data: { role: input.role } });
  }

  async invite(actorId: string, companyId: string, input: CreateCompanyInvitationDto) {
    await this.requireCompanyAdmin(actorId, companyId);
    const invitee = await this.prisma.user.findUnique({ where: { id: input.inviteeId }, select: { id: true } });
    if (!invitee) throw new NotFoundException('受邀用户不存在');
    const member = await this.prisma.companyMembership.findUnique({ where: { companyId_userId: { companyId, userId: input.inviteeId } } });
    if (member?.status === 'ACTIVE') throw new ConflictException('该用户已经是企业成员');
    const pending = await this.prisma.companyInvitation.findFirst({ where: { companyId, inviteeId: input.inviteeId, status: 'PENDING', expiresAt: { gt: new Date() } } });
    if (pending) throw new ConflictException('已向该用户发送过邀请');
    const days = Math.min(Math.max(input.expiresInDays ?? 7, 1), 30);
    return this.prisma.companyInvitation.create({ data: { companyId, inviteeId: input.inviteeId, invitedById: actorId, role: input.role ?? 'MEMBER', code: randomBytes(16).toString('hex'), expiresAt: new Date(Date.now() + days * 86400000) } });
  }

  async acceptInvitation(userId: string, code: string) {
    const invitation = await this.prisma.companyInvitation.findUnique({ where: { code }, include: { company: true } });
    if (!invitation) throw new NotFoundException('邀请不存在');
    if (invitation.status !== 'PENDING') throw new ConflictException('邀请已处理');
    if (invitation.expiresAt <= new Date()) {
      await this.prisma.companyInvitation.update({ where: { id: invitation.id }, data: { status: 'EXPIRED' } });
      throw new ConflictException('邀请已过期');
    }
    if (invitation.inviteeId && invitation.inviteeId !== userId) throw new ForbiddenException('该邀请不属于当前用户');
    if (invitation.company.status !== 'VERIFIED') throw new ConflictException('企业认证状态已变更');
    return this.prisma.$transaction(async (tx) => {
      const membership = await tx.companyMembership.upsert({
        where: { companyId_userId: { companyId: invitation.companyId, userId } },
        create: { companyId: invitation.companyId, userId, role: invitation.role, status: 'ACTIVE', invitedById: invitation.invitedById, approvedAt: new Date() },
        update: { role: invitation.role, status: 'ACTIVE', invitedById: invitation.invitedById, approvedAt: new Date(), approvedById: invitation.invitedById },
      });
      await tx.companyInvitation.update({ where: { id: invitation.id }, data: { status: 'ACCEPTED', acceptedById: userId } });
      await tx.profile.upsert({ where: { userId }, create: { userId, companyId: invitation.companyId, onboardingStep: 1 }, update: { companyId: invitation.companyId } });
      return membership;
    });
  }

  async listAdminVerifications(query: CompanyVerificationQueryDto) {
    const items = await this.prisma.companyVerification.findMany({ where: query.status ? { status: query.status } : {}, include: { company: true, applicant: { include: { profile: true } }, materials: true, reviewer: { include: { profile: true } } }, orderBy: { createdAt: 'desc' } });
    return { items };
  }

  async reviewAdminVerification(actorId: string, id: string, input: ReviewCompanyVerificationDto) {
    if (input.decision === 'REJECTED' && !input.reason?.trim()) throw new BadRequestException('驳回时必须填写原因');
    const item = await this.prisma.companyVerification.findUnique({ where: { id } });
    if (!item) throw new NotFoundException('企业认证申请不存在');
    if (item.status !== 'PENDING') throw new ConflictException('该申请已处理');
    return this.prisma.$transaction(async (tx) => {
      const verificationUpdate = await tx.companyVerification.updateMany({ where: { id, status: 'PENDING' }, data: { status: input.decision, rejectionReason: input.decision === 'REJECTED' ? input.reason!.trim() : null, reviewedById: actorId, reviewedAt: new Date() } });
      if (verificationUpdate.count !== 1) throw new ConflictException('该申请已被其他管理员处理，请刷新后重试');
      const verification = await tx.companyVerification.findUniqueOrThrow({ where: { id }, include: { company: true, materials: true } });
      if (input.decision === 'APPROVED') {
        await tx.company.update({ where: { id: item.companyId }, data: { status: 'VERIFIED' } });
        await tx.companyMembership.upsert({ where: { companyId_userId: { companyId: item.companyId, userId: item.applicantId } }, create: { companyId: item.companyId, userId: item.applicantId, role: 'ADMIN', status: 'ACTIVE', approvedById: item.applicantId, approvedAt: new Date() }, update: { role: 'ADMIN', status: 'ACTIVE', approvedById: actorId, approvedAt: new Date() } });
        await tx.profile.upsert({ where: { userId: item.applicantId }, create: { userId: item.applicantId, companyId: item.companyId, onboardingStep: 1 }, update: { companyId: item.companyId } });
      }
      await tx.auditLog.create({ data: { actorId, action: `COMPANY_VERIFICATION_${input.decision}`, resource: 'COMPANY_VERIFICATION', resourceId: id, metadata: input.reason ? { reason: input.reason } : undefined } });
      return verification;
    });
  }

  private async requireCompanyMember(userId: string, companyId: string) {
    const membership = await this.prisma.companyMembership.findUnique({ where: { companyId_userId: { companyId, userId } } });
    if (!membership || membership.status !== 'ACTIVE') throw new ForbiddenException('你不是该企业成员');
    return membership;
  }

  private async requireCompanyAdmin(userId: string, companyId: string, requireVerified = true) {
    const company = await this.prisma.company.findUnique({ where: { id: companyId }, select: { id: true, status: true, createdById: true } });
    if (!company) throw new NotFoundException('企业不存在');
    if (requireVerified && company.status !== 'VERIFIED') throw new ConflictException('企业认证通过后才可执行此操作');
    const membership = await this.prisma.companyMembership.findUnique({ where: { companyId_userId: { companyId, userId } } });
    if (!membership || membership.status !== 'ACTIVE' || membership.role !== 'ADMIN') {
      if (company.createdById !== userId) throw new ForbiddenException('仅企业管理员可执行此操作');
    }
    return company;
  }
}
