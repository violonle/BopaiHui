import { ValidationPipe, type INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import cookieParser from 'cookie-parser';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { AppModule } from '../src/app.module.js';
import { PrismaService } from '../src/prisma/prisma.service.js';

const adminPhone = '13800138991';
const userPhone = '13800138992';
const code = '246810';

describe('平台级运营后台 API', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let admin: ReturnType<typeof request.agent>;
  let user: ReturnType<typeof request.agent>;
  let adminId: string;
  let userId: string;
  let dynamicId: string;
  let topicId: string;
  let projectId: string;
  let integrationId: string;

  beforeAll(async () => {
    process.env.SMS_FIXED_CODE = code;
    process.env.INTEGRATION_ENCRYPTION_KEY = 'platform-admin-test-encryption-key';
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleRef.createNestApplication();
    app.use(cookieParser());
    app.useGlobalPipes(new ValidationPipe({ transform: true, whitelist: true, forbidNonWhitelisted: true }));
    await app.init();
    prisma = app.get(PrismaService);
    await prisma.verificationCode.deleteMany({ where: { phone: { in: [adminPhone, userPhone] } } });
    await prisma.integrationConfig.deleteMany({ where: { name: '测试大模型服务' } });
    await prisma.user.deleteMany({ where: { phone: { in: [adminPhone, userPhone] } } });
    admin = request.agent(app.getHttpServer());
    user = request.agent(app.getHttpServer());
    await admin.post('/auth/request-code').send({ phone: adminPhone }).expect(201);
    adminId = (await admin.post('/auth/login').send({ phone: adminPhone, code }).expect(201)).body.user.id;
    await prisma.userRole.create({ data: { userId: adminId, role: 'ADMIN' } });
    await admin.put('/profile/me/identity').send({ identityType: 'INDIVIDUAL', name: '平台超级管理员', city: '上海', industryTags: ['平台运营'] }).expect(200);
    await user.post('/auth/request-code').send({ phone: userPhone }).expect(201);
    userId = (await user.post('/auth/login').send({ phone: userPhone, code }).expect(201)).body.user.id;
    await user.put('/profile/me/identity').send({ identityType: 'INDIVIDUAL', name: '内容测试用户', city: '上海', industryTags: ['智能驾驶'] }).expect(200);
    dynamicId = (await prisma.dynamic.create({ data: { authorId: userId, content: '平台后台治理测试动态' } })).id;
    topicId = (await prisma.topic.create({ data: { slug: `admin-test-${Date.now()}`, title: '平台后台治理测试话题', description: '用于验证平台级内容治理。', createdById: userId } })).id;
  });

  afterAll(async () => {
    if (integrationId) await prisma.integrationConfig.deleteMany({ where: { id: integrationId } });
    if (projectId) await prisma.project.deleteMany({ where: { id: projectId } });
    if (dynamicId) await prisma.dynamic.deleteMany({ where: { id: dynamicId } });
    if (topicId) await prisma.topic.deleteMany({ where: { id: topicId } });
    await prisma.verificationCode.deleteMany({ where: { phone: { in: [adminPhone, userPhone] } } });
    await prisma.user.deleteMany({ where: { phone: { in: [adminPhone, userPhone] } } });
    await app.close();
  });

  it('仅管理员可以进入后台并读取平台运营概览', async () => {
    await user.get('/admin/me').expect(403);
    await admin.get('/admin/me').expect(200).expect(({ body }) => expect(body).toMatchObject({ id: adminId, superAdmin: true, permissions: ['*'] }));
    await admin.get('/admin/overview').expect(200).expect(({ body }) => {
      expect(body.metrics).toEqual(expect.objectContaining({ users: expect.any(Number), companies: expect.any(Number), projects: expect.any(Number) }));
      expect(body).toEqual(expect.objectContaining({ pending: expect.any(Object), growth: expect.any(Array), integrations: expect.any(Array) }));
    });
  });

  it('账号停用立即让既有会话失效，并可由管理员恢复', async () => {
    await admin.patch(`/admin/users/${userId}/status`).send({ status: 'SUSPENDED' }).expect(200);
    await user.get('/auth/me').expect(401);
    await admin.patch(`/admin/users/${userId}/status`).send({ status: 'ACTIVE' }).expect(200);
  });

  it('动态和话题可独立治理且写入审计日志', async () => {
    await admin.patch(`/admin/dynamics/${dynamicId}/status`).send({ status: 'HIDDEN' }).expect(200).expect(({ body }) => expect(body.status).toBe('HIDDEN'));
    await admin.patch(`/admin/topics/${topicId}/status`).send({ status: 'ARCHIVED' }).expect(200).expect(({ body }) => expect(body.status).toBe('ARCHIVED'));
    await admin.get('/admin/audit-logs?resource=DYNAMIC').expect(200).expect(({ body }) => expect(body.items[0]).toMatchObject({ actorId: adminId, action: 'DYNAMIC_STATUS_UPDATED', resourceId: dynamicId }));
  });

  it('创建平台项目并推进项目进度和风险', async () => {
    const created = await admin.post('/admin/projects').send({ name: '新能源汽车产业对接项目', ownerId: adminId, budget: 800000, startsAt: '2026-08-20' }).expect(201);
    projectId = created.body.id;
    expect(created.body.code).toMatch(/^BP-\d{4}-[A-F0-9]{6}$/);
    await admin.patch(`/admin/projects/${projectId}`).send({ status: 'ACTIVE', progress: 35, risk: 'MEDIUM' }).expect(200).expect(({ body }) => expect(body).toMatchObject({ status: 'ACTIVE', progress: 35, risk: 'MEDIUM' }));
    await admin.get('/admin/projects').expect(200).expect(({ body }) => expect(body.items).toEqual(expect.arrayContaining([expect.objectContaining({ id: projectId })])));
  });

  it('集成凭据加密落库且大模型目录可管理', async () => {
    const configured = await admin.put('/admin/integrations').send({ type: 'LLM', name: '测试大模型服务', provider: 'OpenAI', enabled: true, config: { baseUrl: 'https://api.openai.com/v1' }, secret: 'sk-platform-admin-secret' }).expect(200);
    integrationId = configured.body.id;
    expect(configured.body).toMatchObject({ type: 'LLM', hasSecret: true, secretHint: '••••cret' });
    expect(configured.body).not.toHaveProperty('encryptedSecret');
    const stored = await prisma.integrationConfig.findUniqueOrThrow({ where: { id: integrationId } });
    expect(stored.encryptedSecret).not.toContain('sk-platform-admin-secret');
    const model = await admin.post('/admin/ai-models').send({ integrationId, modelKey: 'gpt-platform', displayName: '平台运营模型', capabilities: ['文本生成', '工具调用'], contextWindow: 128000, isDefault: true }).expect(201);
    await admin.patch(`/admin/ai-models/${model.body.id}`).send({ enabled: false }).expect(200).expect(({ body }) => expect(body.enabled).toBe(false));
    await admin.get('/admin/integrations?type=LLM').expect(200).expect(({ body }) => expect(body.items[0]).not.toHaveProperty('encryptedSecret'));
  });
});
