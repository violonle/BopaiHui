import { ValidationPipe, type INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import cookieParser from 'cookie-parser';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { AppModule } from '../src/app.module.js';
import { PrismaService } from '../src/prisma/prisma.service.js';

const ownerPhone = '13800138201';
const visitorPhone = '13800138202';
const code = '135790';

describe('topics and replies API', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let owner: ReturnType<typeof request.agent>;
  let visitor: ReturnType<typeof request.agent>;

  beforeAll(async () => {
    process.env.SMS_FIXED_CODE = code;
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleRef.createNestApplication();
    app.use(cookieParser());
    app.useGlobalPipes(new ValidationPipe({ transform: true, whitelist: true, forbidNonWhitelisted: true }));
    await app.init();
    prisma = app.get(PrismaService);
    await prisma.verificationCode.deleteMany({ where: { phone: { in: [ownerPhone, visitorPhone] } } });
    await prisma.user.deleteMany({ where: { phone: { in: [ownerPhone, visitorPhone] } } });
    owner = request.agent(app.getHttpServer());
    visitor = request.agent(app.getHttpServer());
    for (const agent of [owner, visitor]) {
      const phone = agent === owner ? ownerPhone : visitorPhone;
      await agent.post('/auth/request-code').send({ phone }).expect(201);
      await agent.post('/auth/login').send({ phone, code }).expect(201);
    }
    await owner.put('/profile/me/identity').send({ identityType: 'INDIVIDUAL', name: '张明宇', jobTitle: '商务拓展总监', city: '上海', industryTags: ['智能驾驶'] }).expect(200);
  });

  afterAll(async () => {
    await prisma.verificationCode.deleteMany({ where: { phone: { in: [ownerPhone, visitorPhone] } } });
    await prisma.user.deleteMany({ where: { phone: { in: [ownerPhone, visitorPhone] } } });
    await app.close();
  });

  it('allows anonymous browsing of seeded topic summaries and details', async () => {
    await request(app.getHttpServer()).get('/topics').expect(200).expect(({ body }) => {
      expect(body.items).toEqual(expect.arrayContaining([expect.objectContaining({ slug: 'autonomous-driving', title: '自动驾驶技术发展趋势', actionUrl: '/topics/autonomous-driving' })]));
    });
    await request(app.getHttpServer()).get('/topics/autonomous-driving').expect(200).expect(({ body }) => {
      expect(body).toMatchObject({ slug: 'autonomous-driving', replyCount: expect.any(Number), replies: expect.any(Array) });
    });
  });

  it('requires authentication to reply and exposes the created reply publicly', async () => {
    await request(app.getHttpServer()).post('/topics/autonomous-driving/replies').send({ content: '匿名回复不应成功' }).expect(401);
    await owner.post('/topics/autonomous-driving/replies').send({ content: '数据闭环与仿真验证会是自动驾驶持续落地的关键。' }).expect(201).expect(({ body }) => {
      expect(body).toMatchObject({ authorId: expect.any(String), content: '数据闭环与仿真验证会是自动驾驶持续落地的关键。' });
    });
    await visitor.get('/topics/autonomous-driving').expect(200).expect(({ body }) => {
      expect(body.replies).toEqual(expect.arrayContaining([expect.objectContaining({ content: '数据闭环与仿真验证会是自动驾驶持续落地的关键。' })]));
      expect(body.replyCount).toBeGreaterThan(0);
    });
    await owner.post('/topics/autonomous-driving/replies').send({ content: '' }).expect(400);
  });
});
