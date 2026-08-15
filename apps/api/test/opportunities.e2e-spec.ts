import { ValidationPipe, type INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import cookieParser from 'cookie-parser';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { AppModule } from '../src/app.module.js';
import { PrismaService } from '../src/prisma/prisma.service.js';

const authorPhone = '13800138041';
const viewerPhone = '13800138042';
const code = '246810';

describe('opportunity lifecycle and matching API', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let author: ReturnType<typeof request.agent>;
  let viewer: ReturnType<typeof request.agent>;
  let authorId: string;
  let viewerId: string;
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
    await prisma.verificationCode.deleteMany({ where: { phone: { in: [authorPhone, viewerPhone] } } });
    await prisma.user.deleteMany({ where: { phone: { in: [authorPhone, viewerPhone] } } });

    author = request.agent(app.getHttpServer());
    viewer = request.agent(app.getHttpServer());
    await author.post('/auth/request-code').send({ phone: authorPhone }).expect(201);
    authorId = (await author.post('/auth/login').send({ phone: authorPhone, code }).expect(201)).body.user.id;
    await author.put('/profile/me/identity').send({ identityType: 'INDIVIDUAL', name: '发布者', city: '上海', industryTags: ['智能驾驶'] }).expect(200);

    await viewer.post('/auth/request-code').send({ phone: viewerPhone }).expect(201);
    viewerId = (await viewer.post('/auth/login').send({ phone: viewerPhone, code }).expect(201)).body.user.id;
    const company = await prisma.company.create({ data: {
      name: `云途数据${Date.now()}`, normalizedName: `yuntu-data-${Date.now()}`, city: '上海',
      industryTags: ['智能驾驶', '数据采集'], status: 'VERIFIED', description: '自动驾驶数据采集与标注服务商',
    } });
    companyId = company.id;
    await prisma.companyMembership.create({ data: { companyId, userId: viewerId, role: 'MEMBER', status: 'ACTIVE', approvedById: viewerId, approvedAt: new Date() } });
    await viewer.put('/profile/me/identity').send({
      identityType: 'INDIVIDUAL', name: '陈宇', companyId, jobTitle: '智能驾驶解决方案负责人', city: '上海',
      industryTags: ['智能驾驶', '数据采集'],
    }).expect(200);
  });

  afterAll(async () => {
    await prisma.verificationCode.deleteMany({ where: { phone: { in: [authorPhone, viewerPhone] } } });
    await prisma.user.deleteMany({ where: { phone: { in: [authorPhone, viewerPhone] } } });
    await prisma.company.deleteMany({ where: { id: companyId } });
    await app.close();
  });

  it('protects opportunity creation from anonymous access', () =>
    request(app.getHttpServer()).post('/opportunities').send({ type: 'SUPPLY' }).expect(401));

  it('creates and updates a draft before publishing it', async () => {
    const created = await author.post('/opportunities').send({ type: 'SUPPLY' }).expect(201);
    opportunityId = created.body.id;
    expect(created.body).toMatchObject({ authorId, type: 'SUPPLY', status: 'DRAFT', visibility: 'PUBLIC' });

    await author.post(`/opportunities/${opportunityId}/publish`).expect(400);
    await author.put(`/opportunities/${opportunityId}`).send({
      title: '寻找自动驾驶数据采集设备供应商',
      description: '我们正在研发 L4 级自动驾驶解决方案，需要高精度、稳定可靠的数据采集设备及配套服务。',
      targetRoles: ['产品负责人', '商务负责人'],
      targetCompanyTypes: ['智能驾驶供应商', '数据服务商'],
      tags: ['传感器', '数据采集', '自动驾驶', '硬件设备'],
      city: '上海',
      expiresAt: '2026-12-31T15:59:59.000Z',
      visibility: 'PUBLIC',
      budgetMin: 500000,
      budgetMax: 1000000,
    }).expect(200);
    await author.post(`/opportunities/${opportunityId}/publish`).expect(201).expect(({ body }) => {
      expect(body.status).toBe('PUBLISHED');
      expect(body.publishedAt).toBeTruthy();
    });
  });

  it('lists and exposes published public opportunities', async () => {
    await viewer.get('/opportunities?scope=RECOMMENDED&type=SUPPLY').expect(200).expect(({ body }) => {
      expect(body.items).toEqual(expect.arrayContaining([expect.objectContaining({ id: opportunityId, status: 'PUBLISHED' })]));
    });
    await viewer.get(`/opportunities/${opportunityId}`).expect(200).expect(({ body }) => {
      expect(body).toMatchObject({ id: opportunityId, title: '寻找自动驾驶数据采集设备供应商' });
    });
  });

  it('prevents other users from editing an opportunity', () =>
    viewer.put(`/opportunities/${opportunityId}`).send({ title: '越权修改' }).expect(403));

  it('returns explained people and company matches to the author', async () => {
    await author.get(`/opportunities/${opportunityId}/matches?target=ALL&verified=true`).expect(200).expect(({ body }) => {
      expect(body.people).toEqual(expect.arrayContaining([expect.objectContaining({ id: viewerId, name: '陈宇' })]));
      expect(body.companies).toEqual(expect.arrayContaining([expect.objectContaining({ id: companyId, verified: true })]));
      expect(body.people.find(({ id }: { id: string }) => id === viewerId).reasons.length).toBeGreaterThan(0);
      expect(body.companies.find(({ id }: { id: string }) => id === companyId).score).toBeGreaterThan(0);
    });
    await viewer.get(`/opportunities/${opportunityId}/matches`).expect(403);
    await author.get(`/opportunities/${opportunityId}/matches?target=ALL&minScore=99`).expect(200).expect(({ body }) => {
      expect(body.people).toHaveLength(0);
      expect(body.companies).toHaveLength(0);
    });
  });

  it('enforces private visibility and closes an opportunity terminally', async () => {
    await author.put(`/opportunities/${opportunityId}`).send({ visibility: 'PRIVATE' }).expect(200);
    await viewer.get(`/opportunities/${opportunityId}`).expect(404);
    await viewer.get('/search?type=OPPORTUNITIES&q=自动驾驶数据采集设备').expect(200).expect(({ body }) => {
      expect(body.items).not.toEqual(expect.arrayContaining([expect.objectContaining({ id: opportunityId })]));
    });
    await viewer.get(`/companies/${companyId}`).expect(200).expect(({ body }) => {
      expect(body.opportunities).not.toEqual(expect.arrayContaining([expect.objectContaining({ id: opportunityId })]));
    });
    await author.post(`/opportunities/${opportunityId}/close`).expect(201).expect(({ body }) => expect(body.status).toBe('CLOSED'));
    await author.put(`/opportunities/${opportunityId}`).send({ title: '关闭后修改' }).expect(409);
  });

  it('marks elapsed published opportunities as expired', async () => {
    const expired = await prisma.opportunity.create({ data: {
      authorId, title: '已过期机会', description: '用于验证过期状态', type: 'COOPERATION',
      status: 'PUBLISHED', visibility: 'PUBLIC', expiresAt: new Date('2026-01-01T00:00:00.000Z'),
    } });
    await author.get(`/opportunities/${expired.id}`).expect(200).expect(({ body }) => expect(body.status).toBe('EXPIRED'));
  });
});
