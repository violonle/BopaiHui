import { ValidationPipe, type INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import cookieParser from 'cookie-parser';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { AppModule } from '../src/app.module.js';
import { PrismaService } from '../src/prisma/prisma.service.js';

const ownerPhone = '13800138901';
const outsiderPhone = '13800138902';
const code = '246810';

describe('saved items API', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let owner: ReturnType<typeof request.agent>;
  let outsider: ReturnType<typeof request.agent>;
  let ownerId: string;
  let personId: string;
  let companyId: string;
  let opportunityId: string;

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
    await owner.put('/profile/me/identity').send({ identityType: 'INDIVIDUAL', name: '收藏测试用户', jobTitle: '合作负责人', city: '上海', industryTags: ['智能驾驶'] }).expect(200);
    personId = ownerId;

    outsider = request.agent(app.getHttpServer());
    await outsider.post('/auth/request-code').send({ phone: outsiderPhone }).expect(201);
    await outsider.post('/auth/login').send({ phone: outsiderPhone, code }).expect(201);

    const company = await prisma.company.create({ data: { name: `收藏测试企业${Date.now()}`, normalizedName: `saved-${Date.now()}`, city: '上海', industryTags: ['智能驾驶'], status: 'VERIFIED' } });
    companyId = company.id;
    const opportunity = await prisma.opportunity.create({ data: { authorId: ownerId, title: '收藏测试合作机会', description: '收藏接口端到端验证。', type: 'COOPERATION', status: 'DRAFT' } });
    opportunityId = opportunity.id;
  });

  afterAll(async () => {
    await prisma.verificationCode.deleteMany({ where: { phone: { in: [ownerPhone, outsiderPhone] } } });
    await prisma.user.deleteMany({ where: { phone: { in: [ownerPhone, outsiderPhone] } } });
    await prisma.company.deleteMany({ where: { id: companyId } });
    await app.close();
  });

  it('protects saved items from anonymous access', () => request(app.getHttpServer()).get('/saved-items').expect(401));

  it('creates idempotent person, company and opportunity saves and lists them', async () => {
    for (const target of [
      { targetType: 'PERSON', targetId: personId },
      { targetType: 'COMPANY', targetId: companyId },
      { targetType: 'OPPORTUNITY', targetId: opportunityId },
    ]) {
      await owner.post('/saved-items').send(target).expect(201);
      await owner.post('/saved-items').send(target).expect(201);
    }
    await owner.get('/saved-items').expect(200).expect(({ body }) => {
      expect(body.items).toHaveLength(3);
      expect(body.items).toEqual(expect.arrayContaining([
        expect.objectContaining({ targetType: 'PERSON', targetId: personId, title: '收藏测试用户' }),
        expect.objectContaining({ targetType: 'COMPANY', targetId: companyId }),
        expect.objectContaining({ targetType: 'OPPORTUNITY', targetId: opportunityId, title: '收藏测试合作机会' }),
      ]));
    });
    await outsider.get('/saved-items').expect(200).expect(({ body }) => expect(body.items).toHaveLength(0));
  });

  it('removes one save and rejects unknown targets', async () => {
    await owner.delete(`/saved-items/COMPANY/${companyId}`).expect(200).expect(({ body }) => expect(body.count).toBe(1));
    await owner.get('/saved-items').expect(200).expect(({ body }) => {
      expect(body.items).toHaveLength(2);
      expect(body.items).not.toEqual(expect.arrayContaining([expect.objectContaining({ targetType: 'COMPANY', targetId: companyId })]));
    });
    await owner.post('/saved-items').send({ targetType: 'COMPANY', targetId: 'missing-company' }).expect(400);
    await owner.delete(`/saved-items/COMPANY/${companyId}`).expect(200).expect(({ body }) => expect(body.count).toBe(0));
  });
});
