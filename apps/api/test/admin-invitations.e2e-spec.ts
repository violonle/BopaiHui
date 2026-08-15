import { ValidationPipe, type INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import cookieParser from 'cookie-parser';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { AppModule } from '../src/app.module.js';
import { PrismaService } from '../src/prisma/prisma.service.js';

const phones = ['13800138621', '13800138622', '13800138623', '13800138624', '13800138625'];
const code = '246810';

describe('运营后台、RBAC 与邀请 API', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let admin: ReturnType<typeof request.agent>;
  let operator: ReturnType<typeof request.agent>;
  let invited: ReturnType<typeof request.agent>;
  let adminId: string;
  let operatorId: string;
  let operatorRoleId: string;
  let invitationCode: string;

  beforeAll(async () => {
    process.env.SMS_FIXED_CODE = code;
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleRef.createNestApplication(); app.use(cookieParser());
    app.useGlobalPipes(new ValidationPipe({ transform: true, whitelist: true, forbidNonWhitelisted: true })); await app.init();
    prisma = app.get(PrismaService);
    await prisma.verificationCode.deleteMany({ where: { phone: { in: phones } } });
    await prisma.adminRole.deleteMany({ where: { code: 'TEST_OPERATIONS' } });
    await prisma.user.deleteMany({ where: { phone: { in: phones } } });
    [admin, operator, invited] = [request.agent(app.getHttpServer()), request.agent(app.getHttpServer()), request.agent(app.getHttpServer())];
    for (const [index, browser] of [admin, operator, invited].entries()) {
      await browser.post('/auth/request-code').send({ phone: phones[index] }).expect(201);
      const login = await browser.post('/auth/login').send({ phone: phones[index], code }).expect(201);
      if (index === 0) { adminId = login.body.user.id; await prisma.userRole.create({ data: { userId: adminId, role: 'ADMIN' } }); }
      if (index === 1) operatorId = login.body.user.id;
    }
  });

  afterAll(async () => {
    await prisma.verificationCode.deleteMany({ where: { phone: { in: phones } } });
    await prisma.adminRole.deleteMany({ where: { code: 'TEST_OPERATIONS' } });
    await prisma.user.deleteMany({ where: { phone: { in: phones } } });
    await app.close();
  });

  it('超级管理员可创建动态运营角色并给管理员分配权限', async () => {
    await operator.get('/admin/roles').expect(403);
    const created = await admin.post('/admin/roles').send({ code: 'test-operations', name: '测试运营', permissions: ['USER_READ', 'COMPANY_READ', 'TAG_MANAGE', 'OPPORTUNITY_READ', 'VERIFICATION_REVIEW', 'MODERATION_REVIEW', 'AUDIT_READ'] }).expect(201);
    operatorRoleId = created.body.id;
    await admin.put(`/admin/administrators/${operatorId}/roles`).send({ roleIds: [operatorRoleId] }).expect(200);
    await operator.get('/admin/me').expect(200).expect(({ body }) => expect(body.permissions).toContain('USER_READ'));
    await admin.get('/admin/audit-logs?resource=ADMIN_ROLE').expect(200).expect(({ body }) => expect(body.items[0]).toMatchObject({ actorId: adminId, action: 'ADMIN_ROLE_CREATED', resourceId: operatorRoleId }));
  });

  it('管理员创建邀请码，受邀用户接受后可追踪归因', async () => {
    const invitation = await admin.post('/admin/invitations').send({ source: '上海新能源闭门会', maxUses: 3, expiresInDays: 7 }).expect(201);
    invitationCode = invitation.body.code;
    await invited.post(`/invitations/${invitationCode}/accept`).expect(201).expect(({ body }) => expect(body.source).toBe('上海新能源闭门会'));
    await invited.post(`/invitations/${invitationCode}/accept`).expect(409);
    await admin.get('/admin/invitations').expect(200).expect(({ body }) => expect(body.items[0]).toMatchObject({ code: invitationCode, uses: 1 }));
  });

  it('普通用户可创建幂等的个人邀请链接，供封测邀请率统计', async () => {
    const first = await invited.post('/invitations').expect(201);
    const second = await invited.post('/invitations').expect(201);
    expect(second.body).toMatchObject({ code: first.body.code, source: 'USER_REFERRAL', maxUses: 20 });
  });

  it('种子用户导入幂等，并可统一查看用户、公司、标签、需求和认证治理对象', async () => {
    const rows = [
      { phone: phones[3], name: '种子专家甲', city: '上海', jobTitle: '电池研发专家', companyName: '新能源种子企业', tags: ['动力电池'] },
      { phone: phones[4], name: '种子专家乙', city: '深圳', jobTitle: '智能驾驶专家', companyName: '新能源种子企业', tags: ['智能驾驶'] },
    ];
    await admin.post('/admin/users/import').send({ invitationCode, rows }).expect(201).expect(({ body }) => expect(body).toMatchObject({ created: 2, updated: 0 }));
    await admin.post('/admin/users/import').send({ invitationCode, rows }).expect(201).expect(({ body }) => expect(body).toMatchObject({ created: 0, updated: 2 }));
    const overview = await admin.get('/admin/overview').expect(200);
    expect(overview.body).toEqual(expect.objectContaining({ metrics: expect.objectContaining({ users: expect.any(Number), companies: expect.any(Number), opportunities: expect.any(Number) }), pending: expect.any(Object), growth: expect.any(Array) }));
    await operator.get('/admin/users').expect(200).expect(({ body }) => expect(body.items.some((item: { name: string }) => item.name === '种子专家甲')).toBe(true));
    await operator.get('/admin/companies').expect(200).expect(({ body }) => expect(body.items.some((item: { name: string }) => item.name === '新能源种子企业')).toBe(true));
    await operator.get('/admin/tags').expect(200).expect(({ body }) => expect(body.items.some((item: { name: string }) => item.name === '智能驾驶')).toBe(true));
    await operator.get('/admin/opportunities').expect(200).expect(({ body }) => expect(Array.isArray(body.items)).toBe(true));
  });
});
