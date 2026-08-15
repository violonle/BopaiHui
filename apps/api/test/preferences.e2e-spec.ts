import { ValidationPipe, type INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import cookieParser from 'cookie-parser';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { AppModule } from '../src/app.module.js';
import { PrismaService } from '../src/prisma/prisma.service.js';

const phone = '13800138022';
const verificationCode = '246810';

describe('onboarding preferences API', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let browser: ReturnType<typeof request.agent>;

  beforeAll(async () => {
    process.env.SMS_FIXED_CODE = verificationCode;
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleRef.createNestApplication();
    app.use(cookieParser());
    app.useGlobalPipes(new ValidationPipe({ transform: true, whitelist: true, forbidNonWhitelisted: true }));
    await app.init();
    prisma = app.get(PrismaService);
    await prisma.verificationCode.deleteMany({ where: { phone } });
    await prisma.user.deleteMany({ where: { phone } });
    browser = request.agent(app.getHttpServer());
    await browser.post('/auth/request-code').send({ phone }).expect(201);
    await browser.post('/auth/login').send({ phone, code: verificationCode }).expect(201);
    await browser.put('/profile/me/identity').send({ identityType: 'INDIVIDUAL' }).expect(200);
  });

  afterAll(async () => {
    await prisma.verificationCode.deleteMany({ where: { phone } });
    await prisma.user.deleteMany({ where: { phone } });
    await app.close();
  });

  it('returns the onboarding taxonomy', async () => {
    await browser.get('/taxonomy/onboarding').expect(200).expect(({ body }) => {
      expect(body.supplies).toEqual(expect.arrayContaining([expect.objectContaining({ key: 'expertise' })]));
      expect(body.interests).toEqual(expect.arrayContaining([expect.objectContaining({ key: 'autonomous-driving' })]));
    });
  });

  it('saves and restores selected and custom entries', async () => {
    const input = {
      supplies: [{ key: 'expertise' }, { key: 'custom:sea-channel', label: '东南亚汽车渠道', isCustom: true }],
      demands: [{ key: 'talent' }],
      interests: [{ key: 'autonomous-driving' }, { key: 'cockpit' }],
    };
    await browser.put('/profile/me/preferences').send(input).expect(200);
    await browser.get('/profile/me/preferences').expect(200).expect(({ body }) => {
      expect(body).toMatchObject(input);
      expect(body.skipped).toBe(false);
    });
  });

  it('enforces the supply and demand limits', async () => {
    await browser
      .put('/profile/me/preferences')
      .send({
        supplies: Array.from({ length: 6 }, (_, index) => ({ key: `supply-${index}` })),
        demands: Array.from({ length: 4 }, (_, index) => ({ key: `demand-${index}` })),
        interests: [],
      })
      .expect(400);
  });

  it('allows skipping and later completion', async () => {
    await browser.post('/profile/me/preferences/skip').expect(201).expect(({ body }) => {
      expect(body.skipped).toBe(true);
    });
    await browser
      .put('/profile/me/preferences')
      .send({ supplies: [{ key: 'solution' }], demands: [], interests: [] })
      .expect(200)
      .expect(({ body }) => {
        expect(body.skipped).toBe(false);
      });
  });
});
