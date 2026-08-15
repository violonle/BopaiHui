import { ValidationPipe, type INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import cookieParser from 'cookie-parser';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { AppModule } from '../src/app.module.js';
import { PrismaService } from '../src/prisma/prisma.service.js';

const phones = ['13800138071', '13800138072', '13800138073'];
const code = '246810';

describe('message center and direct messaging API', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let first: ReturnType<typeof request.agent>;
  let second: ReturnType<typeof request.agent>;
  let stranger: ReturnType<typeof request.agent>;
  let firstId: string;
  let secondId: string;
  let conversationId: string;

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
    [first, second, stranger] = phones.map(() => request.agent(app.getHttpServer()));
    const names = ['张明宇', '李想', '陌生用户'];
    const ids: string[] = [];
    for (const [index, browser] of [first, second, stranger].entries()) {
      await browser.post('/auth/request-code').send({ phone: phones[index] }).expect(201);
      const login = await browser.post('/auth/login').send({ phone: phones[index], code }).expect(201);
      ids.push(login.body.user.id);
      await browser.put('/profile/me/identity').send({ identityType: 'INDIVIDUAL', name: names[index], city: '上海', industryTags: ['智能驾驶'] }).expect(200);
    }
    [firstId, secondId] = ids;
  });

  afterAll(async () => {
    await prisma.verificationCode.deleteMany({ where: { phone: { in: phones } } });
    await prisma.user.deleteMany({ where: { phone: { in: phones } } });
    await app.close();
  });

  it('requires an accepted connection before starting a direct conversation', async () => {
    await first.post('/messages/conversations/direct').send({ userId: secondId }).expect(403);
    await prisma.connection.create({ data: { requesterId: firstId, recipientId: secondId, status: 'ACCEPTED', reason: '项目合作' } });
    const created = await first.post('/messages/conversations/direct').send({ userId: secondId }).expect(201);
    conversationId = created.body.id;
    await first.post('/messages/conversations/direct').send({ userId: secondId }).expect(201).expect(({ body }) => expect(body.id).toBe(conversationId));
  });

  it('sends messages and returns newest conversation first', async () => {
    await first.post(`/messages/conversations/${conversationId}`).send({ content: '您好，想进一步沟通项目合作。' }).expect(201);
    await second.get('/messages/conversations').expect(200).expect(({ body }) => {
      expect(body.items[0]).toMatchObject({ id: conversationId, unreadCount: 1 });
      expect(body.items[0].lastMessage.content).toBe('您好，想进一步沟通项目合作。');
    });
  });

  it('marks a conversation read and updates unread counts', async () => {
    await second.post(`/messages/conversations/${conversationId}/read`).expect(201);
    await second.get('/messages/summary').expect(200).expect(({ body }) => expect(body).toMatchObject({ totalUnread: 0, conversations: 0 }));
  });

  it('forbids strangers from reading or writing the conversation', async () => {
    await stranger.get(`/messages/conversations/${conversationId}`).expect(403);
    await stranger.post(`/messages/conversations/${conversationId}`).send({ content: '越权消息' }).expect(403);
  });

  it('stores notification preferences and supports categorized center items', async () => {
    await first.put('/messages/preferences').send({ interactions: true, contacts: true, opportunities: false, system: true }).expect(200).expect(({ body }) => expect(body.opportunities).toBe(false));
    await first.get('/messages/center?category=ALL').expect(200).expect(({ body }) => {
      expect(body.categories).toEqual(expect.arrayContaining([expect.objectContaining({ key: 'INTERACTIONS' }), expect.objectContaining({ key: 'CONTACTS' }), expect.objectContaining({ key: 'OPPORTUNITIES' }), expect.objectContaining({ key: 'SYSTEM' })]));
    });
  });

  it('marks notification items read in bulk and clears only read items', async () => {
    const notice = await prisma.messageCenterItem.create({ data: { userId: firstId, category: 'SYSTEM', title: '系统通知', body: '欢迎使用博派会', important: true } });
    await first.get('/messages/center?category=SYSTEM').expect(200).expect(({ body }) => expect(body.items[0]).toMatchObject({ id: notice.id, unreadCount: 1 }));
    await first.post('/messages/center/read-all').send({ category: 'SYSTEM' }).expect(201);
    await first.get('/messages/center?category=SYSTEM').expect(200).expect(({ body }) => expect(body.categories.find(({ key }: { key: string }) => key === 'SYSTEM').unread).toBe(0));
    await first.post('/messages/center/clear-read').send({ category: 'SYSTEM' }).expect(201);
    expect(await prisma.messageCenterItem.count({ where: { id: notice.id } })).toBe(0);
  });
});
