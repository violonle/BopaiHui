import { ValidationPipe, type INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import cookieParser from 'cookie-parser';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { AppModule } from '../src/app.module.js';
import { PrismaService } from '../src/prisma/prisma.service.js';

const phones = ['13800138061', '13800138062', '13800138063', '13800138064'];
const code = '246810';

describe('second-degree introduction API', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let requester: ReturnType<typeof request.agent>;
  let target: ReturnType<typeof request.agent>;
  let intermediary: ReturnType<typeof request.agent>;
  let requesterId: string;
  let targetId: string;
  let intermediaryId: string;
  let introductionId: string;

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
    [requester, target, intermediary] = phones.slice(0, 3).map(() => request.agent(app.getHttpServer()));
    const names = ['张明宇', '李想', '王磊'];
    const ids: string[] = [];
    for (const [index, browser] of [requester, target, intermediary].entries()) {
      await browser.post('/auth/request-code').send({ phone: phones[index] }).expect(201);
      const login = await browser.post('/auth/login').send({ phone: phones[index], code }).expect(201);
      ids.push(login.body.user.id);
      await browser.put('/profile/me/identity').send({ identityType: 'INDIVIDUAL', name: names[index], city: '北京', industryTags: ['人工智能'] }).expect(200);
    }
    [requesterId, targetId, intermediaryId] = ids;
    await prisma.connection.createMany({ data: [
      { requesterId, recipientId: intermediaryId, status: 'ACCEPTED', reason: '已有合作关系' },
      { requesterId: targetId, recipientId: intermediaryId, status: 'ACCEPTED', reason: '已有合作关系' },
    ] });
  });

  afterAll(async () => {
    await prisma.verificationCode.deleteMany({ where: { phone: { in: phones } } });
    await prisma.user.deleteMany({ where: { phone: { in: phones } } });
    await app.close();
  });

  it('lists only accepted common contacts as possible intermediaries', async () => {
    await requester.get(`/introductions/common/${targetId}`).expect(200).expect(({ body }) => {
      expect(body.items).toEqual([expect.objectContaining({ id: intermediaryId, name: '王磊' })]);
    });
  });

  it('creates an editable introduction request for a valid intermediary', async () => {
    const created = await requester.post('/introductions').send({
      targetId, intermediaryId, need: 'AI产品设计专家', reason: '希望寻找有3年以上AI产品设计经验的专家。',
      note: '希望安排线上交流。', generatedCopy: '王老师您好，想请您帮忙引荐李想老师。', urgency: 'NORMAL',
    }).expect(201);
    introductionId = created.body.id;
    expect(created.body).toMatchObject({ requesterId, targetId, intermediaryId, status: 'PENDING' });
    await requester.post('/introductions').send({ targetId, intermediaryId, need: '重复', reason: '重复请求不应该被创建。' }).expect(409);
  });

  it('does not expose or create a conversation before consent', async () => {
    await requester.get('/messages/conversations').expect(200).expect(({ body }) => expect(body.items).toHaveLength(0));
    await target.get('/introductions?scope=TARGET').expect(200).expect(({ body }) => expect(body.items).toHaveLength(0));
    await intermediary.get('/introductions?scope=INTERMEDIARY').expect(200).expect(({ body }) => expect(body.items[0]).toMatchObject({ id: introductionId }));
  });

  it('creates a three-party conversation only after the intermediary accepts', async () => {
    const accepted = await intermediary.post(`/introductions/${introductionId}/accept`).expect(201);
    expect(accepted.body.status).toBe('ACCEPTED');
    expect(accepted.body.conversationId).toBeTruthy();
    await requester.get(`/messages/conversations/${accepted.body.conversationId}`).expect(200).expect(({ body }) => {
      expect(body.participants.map(({ id }: { id: string }) => id).sort()).toEqual([requesterId, targetId, intermediaryId].sort());
    });
  });

  it('declines a separate request without creating another conversation', async () => {
    const fourth = await prisma.user.create({ data: { phone: phones[3], roles: { create: { role: 'USER' } }, profile: { create: { identityType: 'INDIVIDUAL', name: '陈雨桐', onboardingStep: 3 } } } });
    await prisma.connection.create({ data: { requesterId: fourth.id, recipientId: intermediaryId, status: 'ACCEPTED' } });
    const pending = await requester.post('/introductions').send({ targetId: fourth.id, intermediaryId, need: '算法专家', reason: '希望获得算法人才方面的引荐。' }).expect(201);
    await intermediary.post(`/introductions/${pending.body.id}/decline`).expect(201).expect(({ body }) => {
      expect(body.status).toBe('DECLINED');
      expect(body.conversationId).toBeNull();
    });
    await prisma.user.delete({ where: { id: fourth.id } });
  });

  it('forbids unrelated users from deciding an introduction', async () => {
    await target.post(`/introductions/${introductionId}/decline`).expect(403);
  });
});
