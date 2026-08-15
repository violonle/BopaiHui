import { ValidationPipe, type INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import cookieParser from 'cookie-parser';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { AppModule } from '../src/app.module.js';
import { PrismaService } from '../src/prisma/prisma.service.js';

const phones = ['13800138611', '13800138612', '13800138613'];
const code = '246810';

describe('隐私、举报与屏蔽 API', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let owner: ReturnType<typeof request.agent>;
  let viewer: ReturnType<typeof request.agent>;
  let operator: ReturnType<typeof request.agent>;
  let ownerId: string;
  let viewerId: string;
  let reportId: string;
  let opportunityId: string;
  let roleId: string;

  beforeAll(async () => {
    process.env.SMS_FIXED_CODE = code;
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleRef.createNestApplication(); app.use(cookieParser());
    app.useGlobalPipes(new ValidationPipe({ transform: true, whitelist: true, forbidNonWhitelisted: true })); await app.init();
    prisma = app.get(PrismaService);
    await prisma.verificationCode.deleteMany({ where: { phone: { in: phones } } });
    await prisma.user.deleteMany({ where: { phone: { in: phones } } });
    [owner, viewer, operator] = [request.agent(app.getHttpServer()), request.agent(app.getHttpServer()), request.agent(app.getHttpServer())];
    for (const [index, browser] of [owner, viewer, operator].entries()) {
      await browser.post('/auth/request-code').send({ phone: phones[index] }).expect(201);
      const login = await browser.post('/auth/login').send({ phone: phones[index], code }).expect(201);
      if (index === 0) ownerId = login.body.user.id; if (index === 1) viewerId = login.body.user.id;
      if (index === 2) {
        const role = await prisma.adminRole.create({ data: { code: `MODERATION_${login.body.user.id}`, name: '治理运营', permissions: ['MODERATION_REVIEW', 'AUDIT_READ'] } });
        roleId = role.id;
        await prisma.adminRoleAssignment.create({ data: { userId: login.body.user.id, roleId, assignedById: login.body.user.id } });
      }
      await browser.put('/profile/me/identity').send({ identityType: 'INDIVIDUAL', name: ['资料所有者', '查看者', '治理运营'][index], city: '上海', industryTags: ['智能驾驶'] }).expect(200);
    }
    await prisma.profile.update({ where: { userId: ownerId }, data: { contactEmail: 'owner@example.com', contactWechat: 'owner-wechat', jobTitle: '研发负责人' } });
  });

  afterAll(async () => {
    await prisma.verificationCode.deleteMany({ where: { phone: { in: phones } } });
    await prisma.user.deleteMany({ where: { phone: { in: phones } } });
    await prisma.adminRole.deleteMany({ where: { id: roleId } });
    await app.close();
  });

  it('在 API 层执行可见性并拒绝直接读取仅本人资料', async () => {
    await owner.put('/privacy/me').send({ profileVisibility: 'SELF', contactVisibility: 'SELF', currentCompanyVisibility: 'CONNECTIONS', historyCompanyVisibility: 'REGISTERED', jobSeekingVisibility: 'SELF', opportunityVisibility: 'PUBLIC', visitHistoryVisibility: 'SELF', hideOnlineStatus: true, hideVisitHistory: true, searchable: false, allowDataExport: true }).expect(200);
    await viewer.get(`/profiles/${ownerId}`).expect(403);
    await owner.get(`/profiles/${ownerId}`).expect(200).expect(({ body }) => expect(body.contact.email).toBe('owner@example.com'));
  });

  it('屏蔽后双向禁止连接和私信，即使旧连接仍存在', async () => {
    await prisma.connection.create({ data: { requesterId: ownerId, recipientId: viewerId, status: 'ACCEPTED', reason: '旧连接' } });
    await owner.post(`/moderation/blocks/${viewerId}`).expect(201);
    await viewer.post(`/connections/${ownerId}`).send({ reason: '尝试绕过屏蔽' }).expect(403);
    await viewer.post('/messages/conversations/direct').send({ userId: ownerId }).expect(403);
    await owner.get('/moderation/blocks').expect(200).expect(({ body }) => expect(body.items[0].blockedId).toBe(viewerId));
  });

  it('举报进入运营队列，内容下架与处理动作均留审计记录', async () => {
    const draft = await owner.post('/opportunities').send({ type: 'COOPERATION' }).expect(201);
    opportunityId = draft.body.id;
    await owner.put(`/opportunities/${opportunityId}`).send({ title: '待举报合作机会', description: '这是一条用于验证举报与内容治理流程的合作机会详情。' }).expect(200);
    await owner.post(`/opportunities/${opportunityId}/publish`).expect(201);
    const report = await viewer.post('/moderation/reports').send({ targetType: 'OPPORTUNITY', targetId: opportunityId, reason: 'MISLEADING', description: '信息疑似不真实，请平台核验。' }).expect(201);
    reportId = report.body.id;
    await operator.get('/admin/reports?status=PENDING').expect(200).expect(({ body }) => expect(body.items[0].id).toBe(reportId));
    await operator.post(`/admin/reports/${reportId}/resolve`).send({ status: 'RESOLVED', action: 'CONTENT_REMOVED', note: '核验后确认违规' }).expect(201);
    await viewer.get(`/opportunities/${opportunityId}`).expect(404);
    await operator.get('/admin/audit-logs?resource=REPORT').expect(200).expect(({ body }) => expect(body.items[0]).toMatchObject({ action: 'REPORT_RESOLVED', resourceId: reportId }));
  });
});
