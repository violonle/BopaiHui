import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { AppModule } from '../src/app.module.js';
import { PrismaService } from '../src/prisma/prisma.service.js';
import cookieParser from 'cookie-parser';

const phone = '13800138000';
const email = 'email-code-login@example.com';
const emailKey = `email:${email}`;
const verificationCode = '246810';

describe('authentication API', () => {
  let app: INestApplication;
  let prisma: PrismaService;

  beforeAll(async () => {
    process.env.SMS_FIXED_CODE = verificationCode;
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = moduleRef.createNestApplication();
    app.use(cookieParser());
    await app.init();
    prisma = app.get(PrismaService);
    await prisma.session.deleteMany();
    await prisma.verificationCode.deleteMany({ where: { phone: { in: [phone, emailKey] } } });
    await prisma.user.deleteMany({ where: { OR: [{ phone }, { phone: emailKey }, { email }] } });
  });

  afterAll(async () => {
    await prisma.session.deleteMany();
    await prisma.verificationCode.deleteMany({ where: { phone: { in: [phone, emailKey] } } });
    await prisma.user.deleteMany({ where: { OR: [{ phone }, { phone: emailKey }, { email }] } });
    await app.close();
  });

  it('rejects protected access without a bearer token', async () => {
    await request(app.getHttpServer()).get('/auth/me').expect(401);
  });

  it('issues a one-time code challenge and signs in', async () => {
    const browser = request.agent(app.getHttpServer());
    const challenge = await request(app.getHttpServer())
      .post('/auth/request-code')
      .send({ phone })
      .expect(201);
    expect(challenge.body).toMatchObject({ retryAfterSeconds: 60 });

    const login = await browser
      .post('/auth/login')
      .send({ phone, code: verificationCode })
      .expect(201);
    expect(login.body.user).toMatchObject({ phone, roles: ['USER'] });
    expect(login.body).not.toHaveProperty('accessToken');
    expect(login.body).not.toHaveProperty('refreshToken');
    expect(login.headers['set-cookie']).toEqual(
      expect.arrayContaining([
        expect.stringContaining('bph_access='),
        expect.stringContaining('bph_refresh='),
      ]),
    );

    await browser
      .get('/auth/me')
      .expect(200)
      .expect(({ body }) => {
        expect(body).toMatchObject({ phone, roles: ['USER'] });
      });

    await request(app.getHttpServer())
      .post('/auth/login')
      .send({ phone, code: verificationCode })
      .expect(401);
  });

  it('signs in a new email account with the configured verification code', async () => {
    const browser = request.agent(app.getHttpServer());
    await browser
      .post('/auth/request-identifier-code')
      .send({ identifier: email })
      .expect(201);

    const login = await browser
      .post('/auth/code-login')
      .send({ identifier: email, code: verificationCode })
      .expect(201);

    expect(login.body.user).toMatchObject({
      phone: emailKey,
      email,
      roles: ['USER'],
    });
    expect(login.body.needsAccountSetup).toBe(true);
  });

  it('rejects an expired verification code', async () => {
    await prisma.verificationCode.create({
      data: {
        phone,
        codeHash: 'expired-code-hash',
        expiresAt: new Date(Date.now() - 1_000),
      },
    });

    await request(app.getHttpServer())
      .post('/auth/login')
      .send({ phone, code: '000000' })
      .expect(401);
  });

  it('rotates refresh tokens and revokes the session on logout', async () => {
    const browser = request.agent(app.getHttpServer());
    await prisma.verificationCode.deleteMany({ where: { phone } });
    await request(app.getHttpServer())
      .post('/auth/request-code')
      .send({ phone })
      .expect(201);
    const login = await browser
      .post('/auth/login')
      .send({ phone, code: verificationCode })
      .expect(201);
    const previousRefreshCookie = (login.headers['set-cookie'] as unknown as string[])
      .find((cookie) => cookie.startsWith('bph_refresh='))
      ?.split(';')[0];
    expect(previousRefreshCookie).toBeTruthy();

    const refresh = await browser
      .post('/auth/refresh')
      .send({})
      .expect(201);
    expect(refresh.headers['set-cookie']).toEqual(
      expect.arrayContaining([expect.stringContaining('bph_refresh=')]),
    );

    await request(app.getHttpServer())
      .post('/auth/refresh')
      .set('Cookie', previousRefreshCookie!)
      .send({})
      .expect(401);

    await browser
      .post('/auth/logout')
      .expect(204);

    await browser.get('/auth/me').expect(401);
  });
});
