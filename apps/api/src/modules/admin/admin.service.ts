import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  ContentStatus,
  CrmStage,
  IntegrationType,
  ProjectStatus,
  UserStatus,
  type Prisma,
} from '@prisma/client';
import { createCipheriv, createHash, randomBytes } from 'node:crypto';
import { PrismaService } from '../../prisma/prisma.service.js';
import type {
  CreateAdminRoleDto,
  CreateAiModelDto,
  CreateProjectDto,
  ImportSeedUsersDto,
  UpdateAdminRoleDto,
  UpdateAiModelDto,
  UpdateProjectDto,
  UpsertIntegrationDto,
} from './admin.dtos.js';
import { permissionGroups, permissionKeys } from './admin.permissions.js';

const projectInclude = {
  company: { select: { id: true, name: true } },
  opportunity: { select: { id: true, title: true } },
  owner: { select: { id: true, phone: true, profile: { select: { name: true } } } },
} as const;

function omitEncryptedSecret<T extends { encryptedSecret: unknown }>(item: T) {
  const safe = { ...item } as Partial<T>;
  delete safe.encryptedSecret;
  return safe as Omit<T, 'encryptedSecret'>;
}

@Injectable()
export class AdminService {
  constructor(private readonly prisma: PrismaService) {}

  async me(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: {
        profile: { select: { name: true, jobTitle: true } },
        roles: true,
        adminRoleAssignments: {
          where: { role: { active: true } },
          include: { role: true },
        },
      },
    });
    if (!user) throw new NotFoundException('管理员不存在');
    const superAdmin = user.roles.some(({ role }) => role === 'ADMIN');
    const permissions = superAdmin
      ? ['*']
      : [...new Set(user.adminRoleAssignments.flatMap(({ role }) => role.permissions))];
    return {
      id: user.id,
      name: user.profile?.name ?? '平台管理员',
      jobTitle: user.profile?.jobTitle,
      phone: user.phone,
      email: user.email,
      superAdmin,
      permissions,
      adminRoles: user.adminRoleAssignments.map(({ role }) => ({ id: role.id, code: role.code, name: role.name })),
    };
  }

  async overview() {
    const now = new Date();
    const start = new Date(now);
    start.setHours(0, 0, 0, 0);
    start.setDate(start.getDate() - 6);
    const [
      users,
      activeUsers,
      newUsers,
      companies,
      pendingCompanies,
      opportunities,
      activeOpportunities,
      projects,
      activeProjects,
      pendingVerifications,
      pendingReports,
      administrators,
      recentUsers,
      recentOpportunities,
      integrations,
      recentAudits,
    ] = await Promise.all([
      this.prisma.user.count(),
      this.prisma.user.count({ where: { status: 'ACTIVE' } }),
      this.prisma.user.count({ where: { createdAt: { gte: start } } }),
      this.prisma.company.count(),
      this.prisma.company.count({ where: { status: 'PENDING' } }),
      this.prisma.opportunity.count(),
      this.prisma.opportunity.count({ where: { status: 'PUBLISHED', removedAt: null } }),
      this.prisma.project.count(),
      this.prisma.project.count({ where: { status: { in: ['ACTIVE', 'BLOCKED'] } } }),
      this.prisma.professionalVerification.count({ where: { status: 'PENDING' } }),
      this.prisma.report.count({ where: { status: { in: ['PENDING', 'REVIEWING'] } } }),
      this.prisma.user.count({ where: { OR: [{ roles: { some: { role: 'ADMIN' } } }, { adminRoleAssignments: { some: { role: { active: true } } } }] } }),
      this.prisma.user.findMany({ where: { createdAt: { gte: start } }, select: { createdAt: true } }),
      this.prisma.opportunity.findMany({ where: { createdAt: { gte: start } }, select: { createdAt: true } }),
      this.prisma.integrationConfig.findMany({ select: { type: true, name: true, enabled: true, health: true, lastCheckedAt: true } }),
      this.prisma.auditLog.findMany({ include: { actor: { include: { profile: true } } }, orderBy: { createdAt: 'desc' }, take: 8 }),
    ]);
    const growth = Array.from({ length: 7 }, (_, offset) => {
      const date = new Date(start);
      date.setDate(date.getDate() + offset);
      const day = date.toISOString().slice(0, 10);
      return {
        date: day,
        users: recentUsers.filter(({ createdAt }) => createdAt.toISOString().startsWith(day)).length,
        opportunities: recentOpportunities.filter(({ createdAt }) => createdAt.toISOString().startsWith(day)).length,
      };
    });
    return {
      metrics: { users, activeUsers, newUsers, companies, opportunities, activeOpportunities, projects, activeProjects, administrators },
      pending: { companies: pendingCompanies, verifications: pendingVerifications, reports: pendingReports, total: pendingCompanies + pendingVerifications + pendingReports },
      growth,
      integrations,
      recentAudits: recentAudits.map(({ actor, ...item }) => ({ ...item, actorName: actor.profile?.name ?? actor.phone })),
    };
  }

  async users(search?: string, status?: string) {
    const normalizedSearch = search?.trim();
    const validStatus = Object.values(UserStatus).includes(status as UserStatus) ? status as UserStatus : undefined;
    const items = await this.prisma.user.findMany({
      where: {
        status: validStatus,
        OR: normalizedSearch ? [
          { phone: { contains: normalizedSearch } },
          { email: { contains: normalizedSearch, mode: 'insensitive' } },
          { profile: { is: { name: { contains: normalizedSearch, mode: 'insensitive' } } } },
        ] : undefined,
      },
      include: {
        profile: { include: { company: true } },
        roles: true,
        adminRoleAssignments: { where: { role: { active: true } }, include: { role: true } },
      },
      orderBy: { createdAt: 'desc' },
      take: 200,
    });
    return { items: items.map((user) => ({
      id: user.id,
      phone: user.phone,
      email: user.email,
      name: user.profile?.name ?? '未完善用户',
      jobTitle: user.profile?.jobTitle,
      city: user.profile?.city,
      company: user.profile?.company?.name,
      status: user.status,
      roles: user.roles.map(({ role }) => role),
      adminRoles: user.adminRoleAssignments.map(({ role }) => ({ id: role.id, name: role.name })),
      profileCompleted: (user.profile?.onboardingStep ?? 0) >= 3,
      createdAt: user.createdAt,
    })) };
  }

  async updateUserStatus(actorId: string, id: string, status: UserStatus) {
    if (actorId === id && status !== 'ACTIVE') throw new BadRequestException('不能停用当前登录账号');
    const item = await this.prisma.user.update({ where: { id }, data: { status } });
    await this.audit(actorId, 'USER_STATUS_UPDATED', 'USER', id, { status });
    return item;
  }

  async companies(search?: string, status?: string) {
    const validStatus = status === 'PENDING' || status === 'VERIFIED' ? status : undefined;
    return this.prisma.company.findMany({
      where: { status: validStatus, name: search?.trim() ? { contains: search.trim(), mode: 'insensitive' } : undefined },
      include: { _count: { select: { profiles: true, opportunities: true, projects: true } } },
      orderBy: { updatedAt: 'desc' },
      take: 200,
    }).then((items) => ({ items }));
  }

  async updateCompany(actorId: string, id: string, status: 'PENDING' | 'VERIFIED') {
    const item = await this.prisma.$transaction(async (tx) => {
      const company = await tx.company.update({ where: { id }, data: { status } });
      const now = new Date();
      const latestVerification = await tx.companyVerification.findFirst({ where: { companyId: id }, orderBy: { createdAt: 'desc' } });
      if (status === 'VERIFIED' && latestVerification?.status === 'REJECTED') {
        throw new ConflictException('该企业最近一次认证申请已驳回，请在认证审核页处理新的申请');
      }
      if (status === 'VERIFIED' && latestVerification?.status === 'PENDING') {
        const verification = await tx.companyVerification.updateMany({
          where: { id: latestVerification.id, status: 'PENDING' },
          data: { status: 'APPROVED', rejectionReason: null, reviewedById: actorId, reviewedAt: now },
        });
        if (verification.count !== 1) throw new ConflictException('认证申请已被其他管理员处理，请刷新后重试');
        await tx.auditLog.create({ data: { actorId, action: 'COMPANY_VERIFICATION_APPROVED', resource: 'COMPANY_VERIFICATION', resourceId: latestVerification.id } });
      }
      if (status === 'VERIFIED' && company.createdById) {
        await tx.companyMembership.upsert({
          where: { companyId_userId: { companyId: id, userId: company.createdById } },
          create: { companyId: id, userId: company.createdById, role: 'ADMIN', status: 'ACTIVE', approvedById: actorId, approvedAt: new Date() },
          update: { role: 'ADMIN', status: 'ACTIVE', approvedById: actorId, approvedAt: new Date() },
        });
        await tx.profile.upsert({ where: { userId: company.createdById }, create: { userId: company.createdById, companyId: id, onboardingStep: 1 }, update: { companyId: id } });
      }
      await tx.auditLog.create({ data: { actorId, action: 'COMPANY_STATUS_UPDATED', resource: 'COMPANY', resourceId: id, metadata: { status } } });
      return company;
    });
    return item;
  }

  async tags() {
    const [profiles, companies] = await Promise.all([
      this.prisma.profile.findMany({ select: { industryTags: true } }),
      this.prisma.company.findMany({ select: { industryTags: true } }),
    ]);
    const counts = new Map<string, number>();
    for (const tag of [...profiles, ...companies].flatMap(({ industryTags }) => industryTags)) counts.set(tag, (counts.get(tag) ?? 0) + 1);
    return { items: [...counts].map(([name, usage]) => ({ name, usage })).sort((a, b) => b.usage - a.usage) };
  }

  async dynamics(search?: string, status?: string) {
    const validStatus = Object.values(ContentStatus).includes(status as ContentStatus) ? status as ContentStatus : undefined;
    const items = await this.prisma.dynamic.findMany({
      where: { status: validStatus, content: search?.trim() ? { contains: search.trim(), mode: 'insensitive' } : undefined },
      include: { author: { include: { profile: true } }, company: true, opportunity: true },
      orderBy: { createdAt: 'desc' }, take: 200,
    });
    return { items: items.map(({ author, ...item }) => ({ ...item, author: { id: author.id, name: author.profile?.name ?? '博派会用户', phone: author.phone } })) };
  }

  async updateDynamic(actorId: string, id: string, status: ContentStatus) {
    const item = await this.prisma.dynamic.update({ where: { id }, data: { status, reviewedById: actorId, reviewedAt: new Date() } });
    await this.audit(actorId, 'DYNAMIC_STATUS_UPDATED', 'DYNAMIC', id, { status });
    return item;
  }

  async topics(search?: string, status?: string) {
    const validStatus = Object.values(ContentStatus).includes(status as ContentStatus) ? status as ContentStatus : undefined;
    const items = await this.prisma.topic.findMany({
      where: {
        status: validStatus,
        OR: search?.trim() ? [{ title: { contains: search.trim(), mode: 'insensitive' } }, { description: { contains: search.trim(), mode: 'insensitive' } }] : undefined,
      },
      include: { _count: { select: { replies: true } }, createdBy: { include: { profile: true } } },
      orderBy: { updatedAt: 'desc' }, take: 200,
    });
    return { items: items.map(({ createdBy, ...item }) => ({ ...item, creatorName: createdBy?.profile?.name ?? '平台运营' })) };
  }

  async updateTopic(actorId: string, id: string, status: ContentStatus) {
    const item = await this.prisma.topic.update({ where: { id }, data: { status, reviewedById: actorId, reviewedAt: new Date() } });
    await this.audit(actorId, 'TOPIC_STATUS_UPDATED', 'TOPIC', id, { status });
    return item;
  }

  async opportunities(search?: string) {
    const items = await this.prisma.opportunity.findMany({
      where: search?.trim() ? { OR: [{ title: { contains: search.trim(), mode: 'insensitive' } }, { description: { contains: search.trim(), mode: 'insensitive' } }] } : undefined,
      include: { company: true, author: { include: { profile: true } }, _count: { select: { crmRecords: true, projects: true } } },
      orderBy: { updatedAt: 'desc' }, take: 200,
    });
    return { items };
  }

  async updateOpportunity(actorId: string, id: string, removed: boolean) {
    const item = await this.prisma.opportunity.update({ where: { id }, data: { removedAt: removed ? new Date() : null } });
    await this.audit(actorId, removed ? 'OPPORTUNITY_REMOVED' : 'OPPORTUNITY_RESTORED', 'OPPORTUNITY', id);
    return item;
  }

  async cooperations(search?: string, stage?: string) {
    const validStage = Object.values(CrmStage).includes(stage as CrmStage) ? stage as CrmStage : undefined;
    const items = await this.prisma.crmRecord.findMany({
      where: {
        stage: validStage,
        OR: search?.trim() ? [
          { title: { contains: search.trim(), mode: 'insensitive' } },
          { company: { is: { name: { contains: search.trim(), mode: 'insensitive' } } } },
        ] : undefined,
      },
      include: {
        owner: { include: { profile: true } }, company: true,
        contact: { include: { profile: true } }, opportunity: true,
        _count: { select: { followUps: true } },
      },
      orderBy: { updatedAt: 'desc' }, take: 200,
    });
    return { items: items.map(({ owner, contact, ...item }) => ({
      ...item,
      owner: { id: owner.id, name: owner.profile?.name ?? owner.phone },
      contact: contact ? { id: contact.id, name: contact.profile?.name ?? contact.phone } : null,
    })) };
  }

  async projects(search?: string, status?: string) {
    const validStatus = Object.values(ProjectStatus).includes(status as ProjectStatus) ? status as ProjectStatus : undefined;
    const items = await this.prisma.project.findMany({
      where: { status: validStatus, OR: search?.trim() ? [{ name: { contains: search.trim(), mode: 'insensitive' } }, { code: { contains: search.trim(), mode: 'insensitive' } }] : undefined },
      include: projectInclude,
      orderBy: { updatedAt: 'desc' }, take: 200,
    });
    return { items };
  }

  async createProject(actorId: string, input: CreateProjectDto) {
    const item = await this.prisma.project.create({
      data: {
        ...input,
        code: `BP-${new Date().getFullYear()}-${randomBytes(3).toString('hex').toUpperCase()}`,
        startsAt: input.startsAt ? this.date(input.startsAt) : undefined,
        endsAt: input.endsAt ? this.date(input.endsAt) : undefined,
      },
      include: projectInclude,
    });
    await this.audit(actorId, 'PROJECT_CREATED', 'PROJECT', item.id, { code: item.code });
    return item;
  }

  async updateProject(actorId: string, id: string, input: UpdateProjectDto) {
    const item = await this.prisma.project.update({
      where: { id },
      data: {
        ...input,
        startsAt: input.startsAt ? this.date(input.startsAt) : undefined,
        endsAt: input.endsAt ? this.date(input.endsAt) : undefined,
      },
      include: projectInclude,
    });
    await this.audit(actorId, 'PROJECT_UPDATED', 'PROJECT', id, { status: item.status, progress: item.progress, risk: item.risk });
    return item;
  }

  async roles() {
    const roles = await this.prisma.adminRole.findMany({ include: { _count: { select: { assignments: true } } }, orderBy: [{ active: 'desc' }, { name: 'asc' }] });
    return { roles, permissionGroups };
  }

  async createRole(actorId: string, input: CreateAdminRoleDto) {
    const code = input.code.trim().toUpperCase().replaceAll(/[^A-Z0-9_]/g, '_');
    const permissions = this.validPermissions(input.permissions);
    if (await this.prisma.adminRole.findUnique({ where: { code } })) throw new ConflictException('角色编码已存在');
    const role = await this.prisma.adminRole.create({ data: { ...input, code, permissions } });
    await this.audit(actorId, 'ADMIN_ROLE_CREATED', 'ADMIN_ROLE', role.id, { code, permissions });
    return role;
  }

  async updateRole(actorId: string, id: string, input: UpdateAdminRoleDto) {
    const permissions = input.permissions ? this.validPermissions(input.permissions) : undefined;
    const role = await this.prisma.adminRole.update({ where: { id }, data: { ...input, permissions } });
    await this.audit(actorId, 'ADMIN_ROLE_UPDATED', 'ADMIN_ROLE', id, { active: role.active, permissions: role.permissions });
    return role;
  }

  async administrators(search?: string) {
    const items = await this.prisma.user.findMany({
      where: {
        OR: [{ roles: { some: { role: 'ADMIN' } } }, { adminRoleAssignments: { some: {} } }],
        AND: search?.trim() ? [{ OR: [
          { phone: { contains: search.trim() } },
          { email: { contains: search.trim(), mode: 'insensitive' } },
          { profile: { is: { name: { contains: search.trim(), mode: 'insensitive' } } } },
        ] }] : undefined,
      },
      include: { profile: true, roles: true, adminRoleAssignments: { include: { role: true, assignedBy: { include: { profile: true } } } } },
      orderBy: { updatedAt: 'desc' }, take: 200,
    });
    return { items: items.map((user) => ({
      id: user.id, name: user.profile?.name ?? '未完善用户', phone: user.phone, email: user.email, status: user.status,
      superAdmin: user.roles.some(({ role }) => role === 'ADMIN'),
      roles: user.adminRoleAssignments.map(({ role, assignedBy, createdAt }) => ({ id: role.id, name: role.name, code: role.code, active: role.active, assignedBy: assignedBy.profile?.name ?? assignedBy.phone, createdAt })),
      lastActiveAt: user.updatedAt,
    })) };
  }

  async assignRoles(actorId: string, userId: string, roleIds: string[]) {
    const uniqueRoleIds = [...new Set(roleIds)];
    if (actorId === userId && uniqueRoleIds.length === 0) throw new BadRequestException('不能移除自己的全部运营角色');
    const [user, roles] = await Promise.all([
      this.prisma.user.findUnique({ where: { id: userId } }),
      this.prisma.adminRole.findMany({ where: { id: { in: uniqueRoleIds }, active: true } }),
    ]);
    if (!user) throw new NotFoundException('用户不存在');
    if (roles.length !== uniqueRoleIds.length) throw new BadRequestException('包含不存在或已停用的角色');
    await this.prisma.$transaction(async (tx) => {
      await tx.adminRoleAssignment.deleteMany({ where: { userId } });
      if (uniqueRoleIds.length) await tx.adminRoleAssignment.createMany({ data: uniqueRoleIds.map((roleId) => ({ userId, roleId, assignedById: actorId })) });
      await tx.auditLog.create({ data: { actorId, action: 'ADMIN_ROLES_ASSIGNED', resource: 'USER', resourceId: userId, metadata: { roleIds: uniqueRoleIds } } });
    });
    return this.me(userId);
  }

  async integrations(type?: string) {
    const validType = Object.values(IntegrationType).includes(type as IntegrationType) ? type as IntegrationType : undefined;
    const items = await this.prisma.integrationConfig.findMany({ where: { type: validType }, include: { _count: { select: { models: true } } }, orderBy: [{ type: 'asc' }, { name: 'asc' }] });
    return { items: items.map((item) => ({ ...omitEncryptedSecret(item), hasSecret: Boolean(item.secretHint) })) };
  }

  async upsertIntegration(actorId: string, input: UpsertIntegrationDto) {
    const existing = await this.prisma.integrationConfig.findUnique({ where: { type_name: { type: input.type, name: input.name } } });
    const encryptedSecret = input.secret ? this.encrypt(input.secret) : existing?.encryptedSecret;
    const secretHint = input.secret ? `••••${input.secret.slice(-4)}` : existing?.secretHint;
    const item = await this.prisma.integrationConfig.upsert({
      where: { type_name: { type: input.type, name: input.name } },
      create: { type: input.type, name: input.name, provider: input.provider, enabled: input.enabled, config: input.config as Prisma.InputJsonObject, encryptedSecret, secretHint, health: input.enabled ? 'HEALTHY' : 'UNCONFIGURED', lastCheckedAt: input.enabled ? new Date() : null, updatedById: actorId },
      update: { provider: input.provider, enabled: input.enabled, config: input.config as Prisma.InputJsonObject, encryptedSecret, secretHint, health: input.enabled ? 'HEALTHY' : 'UNCONFIGURED', lastCheckedAt: input.enabled ? new Date() : null, updatedById: actorId },
    });
    await this.audit(actorId, 'INTEGRATION_UPDATED', 'INTEGRATION', item.id, { type: item.type, provider: item.provider, enabled: item.enabled });
    return { ...omitEncryptedSecret(item), hasSecret: Boolean(item.secretHint) };
  }

  async aiModels() {
    const items = await this.prisma.aiModel.findMany({ include: { integration: { select: { id: true, name: true, provider: true, enabled: true } } }, orderBy: [{ isDefault: 'desc' }, { displayName: 'asc' }] });
    return { items };
  }

  async createAiModel(actorId: string, input: CreateAiModelDto) {
    const integration = await this.prisma.integrationConfig.findFirst({ where: { id: input.integrationId, type: 'LLM' } });
    if (!integration) throw new BadRequestException('请选择有效的大模型服务');
    const item = await this.prisma.$transaction(async (tx) => {
      if (input.isDefault) await tx.aiModel.updateMany({ where: { integrationId: input.integrationId }, data: { isDefault: false } });
      return tx.aiModel.create({ data: input, include: { integration: { select: { id: true, name: true, provider: true, enabled: true } } } });
    });
    await this.audit(actorId, 'AI_MODEL_CREATED', 'AI_MODEL', item.id, { modelKey: item.modelKey });
    return item;
  }

  async updateAiModel(actorId: string, id: string, input: UpdateAiModelDto) {
    const current = await this.prisma.aiModel.findUnique({ where: { id } });
    if (!current) throw new NotFoundException('模型不存在');
    const item = await this.prisma.$transaction(async (tx) => {
      if (input.isDefault) await tx.aiModel.updateMany({ where: { integrationId: current.integrationId }, data: { isDefault: false } });
      return tx.aiModel.update({ where: { id }, data: input, include: { integration: { select: { id: true, name: true, provider: true, enabled: true } } } });
    });
    await this.audit(actorId, 'AI_MODEL_UPDATED', 'AI_MODEL', id, { enabled: item.enabled, isDefault: item.isDefault });
    return item;
  }

  async importUsers(actorId: string, input: ImportSeedUsersDto) {
    const invitation = input.invitationCode ? await this.prisma.invitation.findUnique({ where: { code: input.invitationCode } }) : null;
    if (input.invitationCode && !invitation) throw new NotFoundException('邀请码不存在');
    let created = 0;
    let updated = 0;
    await this.prisma.$transaction(async (tx) => {
      for (const row of input.rows) {
        const existing = await tx.user.findUnique({ where: { phone: row.phone } });
        const normalizedName = row.companyName.toLocaleLowerCase('zh-CN').replaceAll(/\s+/g, '');
        const company = await tx.company.upsert({ where: { normalizedName }, create: { name: row.companyName, normalizedName, city: row.city, industryTags: row.tags }, update: { city: row.city, industryTags: row.tags } });
        const user = await tx.user.upsert({ where: { phone: row.phone }, create: { phone: row.phone, roles: { create: { role: 'USER' } } }, update: {} });
        if (existing) updated++; else created++;
        await tx.profile.upsert({ where: { userId: user.id }, create: { userId: user.id, identityType: 'INDIVIDUAL', name: row.name, city: row.city, jobTitle: row.jobTitle, companyId: company.id, industryTags: row.tags, onboardingStep: 3 }, update: { name: row.name, city: row.city, jobTitle: row.jobTitle, companyId: company.id, industryTags: row.tags } });
        await tx.companyMembership.upsert({ where: { companyId_userId: { companyId: company.id, userId: user.id } }, create: { companyId: company.id, userId: user.id, role: company.createdById === user.id ? 'ADMIN' : 'MEMBER', status: 'ACTIVE', approvedById: actorId, approvedAt: new Date() }, update: { status: 'ACTIVE' } });
        if (invitation) await tx.invitationAttribution.upsert({ where: { userId: user.id }, create: { userId: user.id, invitationId: invitation.id }, update: { invitationId: invitation.id } });
      }
      await tx.auditLog.create({ data: { actorId, action: 'SEED_USERS_IMPORTED', resource: 'USER', resourceId: 'BATCH', metadata: { created, updated, total: input.rows.length } } });
    });
    return { created, updated, total: input.rows.length };
  }

  private validPermissions(permissions: string[]) {
    const unique = [...new Set(permissions)];
    const invalid = unique.filter((permission) => !permissionKeys.has(permission as never));
    if (invalid.length) throw new BadRequestException(`未知权限：${invalid.join('、')}`);
    return unique;
  }

  private date(value: string) {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) throw new BadRequestException('日期格式不正确');
    return date;
  }

  private encrypt(secret: string) {
    const configuredKey = process.env.INTEGRATION_ENCRYPTION_KEY;
    if (!configuredKey) throw new BadRequestException('服务端未配置集成加密密钥');
    const key = createHash('sha256').update(configuredKey).digest();
    const iv = randomBytes(12);
    const cipher = createCipheriv('aes-256-gcm', key, iv);
    const encrypted = Buffer.concat([cipher.update(secret, 'utf8'), cipher.final()]);
    return [iv, cipher.getAuthTag(), encrypted].map((value) => value.toString('base64url')).join('.');
  }

  private audit(actorId: string, action: string, resource: string, resourceId: string, metadata?: Prisma.InputJsonObject) {
    return this.prisma.auditLog.create({ data: { actorId, action, resource, resourceId, metadata } });
  }
}
