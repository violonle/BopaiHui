import { ValidationPipe, type INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import cookieParser from 'cookie-parser';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { AppModule } from '../src/app.module.js';
import { PrismaService } from '../src/prisma/prisma.service.js';

const phone = '13800138021';
const verificationCode = '246810';

describe('profile and company API', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let browser: ReturnType<typeof request.agent>;

  beforeAll(async () => {
    process.env.SMS_FIXED_CODE = verificationCode;
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleRef.createNestApplication();
    app.use(cookieParser());
    app.useGlobalPipes(
      new ValidationPipe({ transform: true, whitelist: true, forbidNonWhitelisted: true }),
    );
    await app.init();
    prisma = app.get(PrismaService);
    await prisma.session.deleteMany();
    await prisma.verificationCode.deleteMany({ where: { phone } });
    await prisma.user.deleteMany({ where: { phone } });
    browser = request.agent(app.getHttpServer());
    await browser.post('/auth/request-code').send({ phone }).expect(201);
    await browser.post('/auth/login').send({ phone, code: verificationCode }).expect(201);
  });

  afterAll(async () => {
    await prisma.session.deleteMany();
    await prisma.verificationCode.deleteMany({ where: { phone } });
    await prisma.user.deleteMany({ where: { phone } });
    await app.close();
  });

  it('protects the current profile', async () => {
    await request(app.getHttpServer()).get('/profile/me').expect(401);
  });

  it('saves and restores an identity draft', async () => {
    await browser
      .put('/profile/me/identity')
      .send({
        identityType: 'INDIVIDUAL',
        name: '林澈',
        jobTitle: '星际座舱布道师',
        city: '上海',
        seniority: 'FIVE_TO_TEN',
        industryTags: ['智能座舱', '车联网'],
      })
      .expect(200)
      .expect(({ body }) => {
        expect(body).toMatchObject({
          identityType: 'INDIVIDUAL',
          name: '林澈',
          jobTitle: '星际座舱布道师',
          city: '上海',
          seniority: 'FIVE_TO_TEN',
          industryTags: ['智能座舱', '车联网'],
        });
      });

    await browser.get('/profile/me').expect(200).expect(({ body }) => {
      expect(body).toMatchObject({ identityType: 'INDIVIDUAL', name: '林澈' });
    });
  });

  it('rejects an unknown identity type', async () => {
    await browser
      .put('/profile/me/identity')
      .send({ identityType: 'UNKNOWN' })
      .expect(400);
  });

  it('creates and searches a pending company without blocking a custom title', async () => {
    const companyName = `博派会测试企业${Date.now()}`;
    const created = await browser
      .post('/companies')
      .send({ name: companyName, city: '上海', industryTags: ['智能座舱'] })
      .expect(201);
    expect(created.body).toMatchObject({ name: companyName, status: 'PENDING' });

    await browser
      .get(`/companies/search?q=${encodeURIComponent(companyName.slice(0, 8))}`)
      .expect(200)
      .expect(({ body }) => {
        expect(body.items).toEqual(
          expect.arrayContaining([expect.objectContaining({ id: created.body.id, name: companyName })]),
        );
      });

    await browser
      .put('/profile/me/identity')
      .send({
        identityType: 'BUSINESS',
        companyId: created.body.id,
        jobTitle: '星际座舱布道师',
      })
      .expect(200)
      .expect(({ body }) => {
        expect(body).toMatchObject({
          company: { id: created.body.id, name: companyName },
          jobTitle: '星际座舱布道师',
        });
      });
  });
});
