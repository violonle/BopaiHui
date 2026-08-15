import { ValidationPipe, type INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import cookieParser from 'cookie-parser';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { AppModule } from '../src/app.module.js';
import { PrismaService } from '../src/prisma/prisma.service.js';

const phone = '13800138023';
const candidatePhone = '13800138024';
const mutualPhone = '13800138025';
const verificationCode = '246810';

describe('initial matching API', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let browser: ReturnType<typeof request.agent>;
  let userId: string;
  let candidateId: string;

  beforeAll(async () => {
    process.env.SMS_FIXED_CODE = verificationCode;
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleRef.createNestApplication();
    app.use(cookieParser());
    app.useGlobalPipes(new ValidationPipe({ transform: true, whitelist: true, forbidNonWhitelisted: true }));
    await app.init();
    prisma = app.get(PrismaService);
    await prisma.verificationCode.deleteMany({ where: { phone } });
    await prisma.user.deleteMany({ where: { phone: { in: [phone, candidatePhone, mutualPhone] } } });
    browser = request.agent(app.getHttpServer());
    await browser.post('/auth/request-code').send({ phone }).expect(201);
    const login = await browser.post('/auth/login').send({ phone, code: verificationCode }).expect(201);
    userId = login.body.user.id;
    await browser.put('/profile/me/identity').send({
      identityType: 'INDIVIDUAL', city: '上海', industryTags: ['智能驾驶'],
    }).expect(200);
    await browser.put('/profile/me/preferences').send({
      supplies: [{ key: 'expertise' }],
      demands: [{ key: 'technology' }],
      interests: [{ key: 'autonomous-driving' }],
    }).expect(200);

    const candidate = await prisma.user.create({
      data: {
        phone: candidatePhone,
        roles: { create: { role: 'USER' } },
        profile: {
          create: {
            identityType: 'INDIVIDUAL', name: '陈宇', jobTitle: '智能驾驶平台产品负责人',
            city: '上海', industryTags: ['智能驾驶', '量产项目'], onboardingStep: 3,
          },
        },
        preferences: {
          create: [
            { kind: 'SUPPLY', key: 'technology', position: 0 },
            { kind: 'INTEREST', key: 'autonomous-driving', position: 0 },
          ],
        },
      },
    });
    candidateId = candidate.id;
    const mutual = await prisma.user.create({
      data: {
        phone: mutualPhone,
        roles: { create: { role: 'USER' } },
        profile: { create: { identityType: 'INDIVIDUAL', name: '王璐', onboardingStep: 3 } },
      },
    });
    await prisma.connection.createMany({
      data: [
        { requesterId: userId, recipientId: mutual.id, status: 'ACCEPTED' },
        { requesterId: candidateId, recipientId: mutual.id, status: 'ACCEPTED' },
      ],
    });
  });

  afterAll(async () => {
    await prisma.verificationCode.deleteMany({ where: { phone } });
    await prisma.user.deleteMany({ where: { phone: { in: [phone, candidatePhone, mutualPhone] } } });
    await app.close();
  });

  it('returns deterministic recommendations with explanations and mutual contacts', async () => {
    await browser.get('/matching/initial?category=ALL&batch=0').expect(200).expect(({ body }) => {
      expect(body.items[0]).toMatchObject({
        userId: candidateId,
        name: '陈宇',
        commonConnectionsCount: 1,
      });
      expect(body.items[0].score).toBeGreaterThan(0);
      expect(body.items[0].reasons.length).toBeGreaterThan(0);
    });
  });

  it('records recommendation feedback', async () => {
    await browser
      .post(`/matching/${candidateId}/feedback`)
      .send({ type: 'NOT_RELEVANT' })
      .expect(201)
      .expect(({ body }) => {
        expect(body).toMatchObject({ candidateId, type: 'NOT_RELEVANT' });
      });
    expect(await prisma.recommendationFeedback.count({ where: { userId, candidateId } })).toBe(1);
  });

  it('rejects an invalid category', async () => {
    await browser.get('/matching/initial?category=UNKNOWN').expect(400);
  });
});
