import { ValidationPipe, type INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import cookieParser from 'cookie-parser';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { AppModule } from '../src/app.module.js';
import { PrismaService } from '../src/prisma/prisma.service.js';

const phones = ['13800138051', '13800138052'];
const code = '246810';

describe('connection state machine API', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let requester: ReturnType<typeof request.agent>;
  let recipient: ReturnType<typeof request.agent>;
  let requesterId: string;
  let recipientId: string;

  beforeAll(async () => {
    process.env.SMS_FIXED_CODE = code;
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleRef.createNestApplication();
    app.use(cookieParser());
    app.useGlobalPipes(new ValidationPipe({ transform: true, whitelist: true, forbidNonWhitelisted: true }));
    await app.init();
    prisma = app.get(PrismaService);
    await prisma.verificationCode.deleteMany({ where: { phone: { in: phones } } });
    await prisma.user.deleteMany({ where: { phone: { in: phones } } });
    requester = request.agent(app.getHttpServer());
    recipient = request.agent(app.getHttpServer());
    for (const [index, browser] of [requester, recipient].entries()) {
      await browser.post('/auth/request-code').send({ phone: phones[index] }).expect(201);
      const login = await browser.post('/auth/login').send({ phone: phones[index], code }).expect(201);
      if (index === 0) requesterId = login.body.user.id; else recipientId = login.body.user.id;
      await browser.put('/profile/me/identity').send({ identityType: 'INDIVIDUAL', name: index === 0 ? '张明宇' : '李想', city: '上海', industryTags: ['智能驾驶'] }).expect(200);
    }
  });

  afterAll(async () => {
    await prisma.verificationCode.deleteMany({ where: { phone: { in: phones } } });
    await prisma.user.deleteMany({ where: { phone: { in: phones } } });
    await app.close();
  });

  it('requires an editable reason and prevents duplicate requests', async () => {
    await requester.post(`/connections/${recipientId}`).send({ reason: '' }).expect(400);
    const opportunity = await prisma.opportunity.create({ data: { authorId: recipientId, title: '封测合作来源', description: '用于验证合作需求连接来源的完整业务口径。', type: 'COOPERATION', status: 'PUBLISHED', publishedAt: new Date() } });
    await requester.post(`/connections/${recipientId}`).send({ reason: '针对该合作机会进一步沟通', opportunityId: 'missing' }).expect(404);
    await requester.post(`/connections/${recipientId}`).send({ reason: '希望交流自动驾驶数据项目合作。', introduction: '李总您好，我是张明宇。', opportunityId: opportunity.id }).expect(201).expect(({ body }) => {
      expect(body).toMatchObject({ requesterId, recipientId, opportunityId: opportunity.id, status: 'PENDING', reason: '希望交流自动驾驶数据项目合作。' });
    });
    await requester.post(`/connections/${recipientId}`).send({ reason: '这是重复请求' }).expect(409);
    await recipient.get('/connections?scope=RECEIVED').expect(200).expect(({ body }) => expect(body.items[0]).toMatchObject({ requesterId, status: 'PENDING' }));
  });

  it('allows withdrawal and a new request after withdrawal', async () => {
    await requester.delete(`/connections/${recipientId}`).expect(204);
    await recipient.get(`/connections/${requesterId}/status`).expect(200).expect(({ body }) => expect(body.status).toBe('NONE'));
    await requester.post(`/connections/${recipientId}`).send({ reason: '希望重新发起合作交流。' }).expect(201);
  });

  it('allows recipient rejection and requester retry', async () => {
    await recipient.post(`/connections/${requesterId}/reject`).expect(201).expect(({ body }) => expect(body.status).toBe('REJECTED'));
    await requester.post(`/connections/${recipientId}`).send({ reason: '补充项目背景后再次申请连接。' }).expect(201).expect(({ body }) => expect(body.status).toBe('PENDING'));
  });

  it('accepts and only then exchanges connection-only contact details', async () => {
    await recipient.post(`/connections/${requesterId}/accept`).expect(201).expect(({ body }) => expect(body.status).toBe('ACCEPTED'));
    await requester.post(`/connections/${recipientId}/exchange-contact`).expect(201).expect(({ body }) => expect(body.status).toBe('EXCHANGED'));
    await requester.get(`/connections/${recipientId}/status`).expect(200).expect(({ body }) => expect(body.status).toBe('EXCHANGED'));
  });

  it('blocks further connection actions for both directions', async () => {
    await recipient.post(`/connections/${requesterId}/block`).expect(201).expect(({ body }) => expect(body.status).toBe('BLOCKED'));
    await requester.post(`/connections/${recipientId}`).send({ reason: '此时不应允许' }).expect(403);
  });
});
