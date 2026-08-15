import { ValidationPipe, type INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import cookieParser from 'cookie-parser';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { AppModule } from '../src/app.module.js';
import { PrismaService } from '../src/prisma/prisma.service.js';

const ownerPhone = '13800138921';
const outsiderPhone = '13800138922';
const code = '246810';

describe('dynamics API', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let owner: ReturnType<typeof request.agent>;
  let outsider: ReturnType<typeof request.agent>;
  let ownerId: string;
  let companyId: string;

  beforeAll(async () => {
    process.env.SMS_FIXED_CODE = code;
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleRef.createNestApplication();
    app.use(cookieParser());
    app.useGlobalPipes(new ValidationPipe({ transform: true, whitelist: true, forbidNonWhitelisted: true }));
    await app.init();
    prisma = app.get(PrismaService);
    await prisma.verificationCode.deleteMany({ where: { phone: { in: [ownerPhone, outsiderPhone] } } });
    await prisma.user.deleteMany({ where: { phone: { in: [ownerPhone, outsiderPhone] } } });
    owner = request.agent(app.getHttpServer());
    await owner.post('/auth/request-code').send({ phone: ownerPhone }).expect(201);
    ownerId = (await owner.post('/auth/login').send({ phone: ownerPhone, code }).expect(201)).body.user.id;
    await owner.put('/profile/me/identity').send({ identityType: 'INDIVIDUAL', name: '动态测试用户', jobTitle: '合作负责人', city: '上海', industryTags: ['智能驾驶'] }).expect(200);
    const company = await prisma.company.create({ data: { name: `动态测试企业${Date.now()}`, normalizedName: `dynamic-${Date.now()}`, status: 'VERIFIED', createdById: ownerId, industryTags: ['智能驾驶'] } });
    companyId = company.id;
    outsider = request.agent(app.getHttpServer());
    await outsider.post('/auth/request-code').send({ phone: outsiderPhone }).expect(201);
    await outsider.post('/auth/login').send({ phone: outsiderPhone, code }).expect(201);
  });

  afterAll(async () => {
    await prisma.verificationCode.deleteMany({ where: { phone: { in: [ownerPhone, outsiderPhone] } } });
    await prisma.user.deleteMany({ where: { phone: { in: [ownerPhone, outsiderPhone] } } });
    await prisma.company.deleteMany({ where: { id: companyId } });
    await app.close();
  });

  it('allows anonymous users to read public dynamics but not publish', async () => {
    await request(app.getHttpServer()).get('/dynamics').expect(200).expect(({ body }) => expect(body).toHaveProperty('items'));
    await request(app.getHttpServer()).post('/dynamics').send({ content: '匿名发布不应成功' }).expect(401);
  });

  it('publishes typed dynamics, filters them and keeps users isolated from blocks', async () => {
    await owner.post('/dynamics').send({ content: '今天完成了智能驾驶数据闭环方案评审。' }).expect(201).expect(({ body }) => expect(body).toMatchObject({ type: 'TEXT', authorId: ownerId, label: '个人动态', actionUrl: `/people/${ownerId}` }));
    await owner.post('/dynamics').send({ type: 'COMPANY', companyId, content: '公司新增一项智能驾驶合作能力。' }).expect(201).expect(({ body }) => expect(body).toMatchObject({ type: 'COMPANY', companyId, actionUrl: `/companies/${companyId}` }));
    await owner.get('/dynamics?type=COMPANY').expect(200).expect(({ body }) => {
      expect(body.items).toEqual(expect.arrayContaining([expect.objectContaining({ type: 'COMPANY', companyId })]));
      expect(body.items.every((item: { type: string }) => item.type === 'COMPANY')).toBe(true);
    });
    await outsider.get('/dynamics').expect(200).expect(({ body }) => expect(body.items).toEqual(expect.arrayContaining([expect.objectContaining({ authorId: ownerId })])));
    await outsider.post('/dynamics').send({ type: 'COMPANY', companyId, content: '非公司账号不应发布' }).expect(403);
    await owner.post('/dynamics').send({ content: '' }).expect(400);
    await owner.post('/dynamics').send({ type: 'COMPANY', companyId: 'missing-company', content: '无效公司' }).expect(400);
    await owner.get('/dynamics?type=TOPIC').expect(200).expect(({ body }) => expect(body.items.every((item: { type: string }) => item.type === 'TOPIC')).toBe(true));
    await owner.post('/topics').send({ title: '测试行业话题', description: '测试话题描述', tags: ['测试'] }).expect(201);
  });
});
