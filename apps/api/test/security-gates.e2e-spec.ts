import { ValidationPipe, type INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import cookieParser from 'cookie-parser';
import request from 'supertest';
import { afterAll, beforeAll, describe, it } from 'vitest';
import { AppModule } from '../src/app.module.js';
import { PrismaService } from '../src/prisma/prisma.service.js';

const phone = '13800138131';
const code = '246810';

describe('release security gates', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let user: ReturnType<typeof request.agent>;

  beforeAll(async () => {
    process.env.SMS_FIXED_CODE = code;
    process.env.WEB_ORIGIN = 'http://localhost:3010';
    const ref = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = ref.createNestApplication();
    app.use(cookieParser());
    app.useGlobalPipes(new ValidationPipe({ transform: true, whitelist: true, forbidNonWhitelisted: true }));
    await app.init();
    prisma = app.get(PrismaService);
    await prisma.verificationCode.deleteMany({ where: { phone } });
    await prisma.user.deleteMany({ where: { phone } });
    user = request.agent(app.getHttpServer());
    await user.post('/auth/request-code').send({ phone });
    await user.post('/auth/login').send({ phone, code });
  });

  afterAll(async () => {
    await prisma.verificationCode.deleteMany({ where: { phone } });
    await prisma.user.deleteMany({ where: { phone } });
    await app.close();
  });

  it('rejects cookie-authenticated mutations from an untrusted browser origin', () =>
    user.put('/profile/me/identity').set('Origin', 'https://evil.example').send({ identityType: 'INDIVIDUAL', name: '越权' }).expect(403));

  it('accepts the configured web origin', () =>
    user.put('/profile/me/identity').set('Origin', 'http://localhost:3010').send({ identityType: 'INDIVIDUAL', name: '安全用户', industryTags: [] }).expect(200));

  it('accepts the private-network web origin during development', () =>
    user.put('/profile/me/identity').set('Origin', 'http://192.168.0.105:3010').send({ identityType: 'INDIVIDUAL', name: '局域网用户', industryTags: [] }).expect(200));

  it('keeps private-network origins blocked in production', async () => {
    const previousNodeEnv = process.env.NODE_ENV;
    process.env.NODE_ENV = 'production';
    try {
      await user.put('/profile/me/identity').set('Origin', 'http://192.168.0.105:3010').send({ identityType: 'INDIVIDUAL', name: '生产环境越权' }).expect(403);
    } finally {
      if (previousNodeEnv === undefined) delete process.env.NODE_ENV;
      else process.env.NODE_ENV = previousNodeEnv;
    }
  });

  it('blocks normal users from admin functions', () => user.get('/admin/users').expect(403));

  it('rate limits repeated verification-code requests', async () => {
    const next = '13800138132';
    await request(app.getHttpServer()).post('/auth/request-code').send({ phone: next }).expect(201);
    await request(app.getHttpServer()).post('/auth/request-code').send({ phone: next }).expect(429);
    await prisma.verificationCode.deleteMany({ where: { phone: next } });
  });
});
