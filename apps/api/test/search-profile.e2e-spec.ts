import { ValidationPipe, type INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import cookieParser from 'cookie-parser';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { AppModule } from '../src/app.module.js';
import { PrismaService } from '../src/prisma/prisma.service.js';

const viewerPhone = '13800138031';
const targetPhone = '13800138032';
const code = '246810';

describe('search and public directory API', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let browser: ReturnType<typeof request.agent>;
  let viewerId: string;
  let targetId: string;
  let companyId: string;

  beforeAll(async () => {
    process.env.SMS_FIXED_CODE = code;
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleRef.createNestApplication();
    app.use(cookieParser());
    app.useGlobalPipes(new ValidationPipe({ transform: true, whitelist: true, forbidNonWhitelisted: true }));
    await app.init();
    prisma = app.get(PrismaService);
    await prisma.verificationCode.deleteMany({ where: { phone: viewerPhone } });
    await prisma.user.deleteMany({ where: { phone: { in: [viewerPhone, targetPhone] } } });
    browser = request.agent(app.getHttpServer());
    await browser.post('/auth/request-code').send({ phone: viewerPhone }).expect(201);
    const login = await browser.post('/auth/login').send({ phone: viewerPhone, code }).expect(201);
    viewerId = login.body.user.id;
    await browser.put('/profile/me/identity').send({ identityType: 'INDIVIDUAL', name: '搜索者', city: '上海', industryTags: ['智能驾驶'] }).expect(200);
    const company = await prisma.company.create({ data: { name: `云途科技${Date.now()}`, normalizedName: `yuntu-${Date.now()}`, city: '上海', industryTags: ['智能驾驶', '数据服务'], status: 'VERIFIED', description: '专注自动驾驶数据采集与标注。' } });
    companyId = company.id;
    const target = await prisma.user.create({ data: {
      phone: targetPhone, roles: { create: { role: 'USER' } },
      profile: { create: { identityType: 'INDIVIDUAL', name: '张明宇', companyId, jobTitle: '智能驾驶研发负责人', city: '上海', seniority: 'TEN_PLUS', industryTags: ['智能驾驶', 'BEV感知'], bio: '主导多个量产项目落地。', contactEmail: 'mingyu@example.com', contactVisibility: 'CONNECTIONS', onboardingStep: 3, experiences: { create: { companyName: company.name, title: '智能驾驶研发负责人', startedAt: new Date('2021-06-01'), description: '负责感知算法研发。' } } } },
      preferences: { create: [{ kind: 'SUPPLY', key: 'technology', position: 0 }, { kind: 'INTEREST', key: 'autonomous-driving', position: 0 }] },
    } });
    targetId = target.id;
    await prisma.opportunity.create({ data: { authorId: targetId, companyId, title: '寻找智能驾驶数据合作伙伴', description: '需要高质量训练数据', type: 'COOPERATION', tags: ['智能驾驶', '数据采集'], city: '上海', status: 'PUBLISHED' } });
    await prisma.dynamic.create({ data: { authorId: targetId, type: 'TEXT', content: '分享一条公开的行业观察。' } });
    await prisma.crmRecord.create({ data: { ownerId: viewerId, contactId: targetId, title: '跟进智能驾驶合作', stage: 'INITIAL_CONTACT' } });
  });

  afterAll(async () => {
    await prisma.verificationCode.deleteMany({ where: { phone: viewerPhone } });
    await prisma.user.deleteMany({ where: { phone: { in: [viewerPhone, targetPhone] } } });
    await prisma.company.deleteMany({ where: { id: companyId } });
    await app.close();
  });

  it('allows anonymous search over public people, companies, and opportunities', async () => {
    await request(app.getHttpServer()).get('/search?q=智能驾驶').expect(200).expect(({ body }) => {
      expect(body.total).toBeGreaterThan(0);
      expect(body.items).toEqual(expect.arrayContaining([expect.objectContaining({ type: 'PEOPLE' })]));
    });
    await request(app.getHttpServer()).get(`/profiles/${targetId}`).expect(200).expect(({ body }) => {
      expect(body).toMatchObject({ id: targetId, name: '张明宇' });
      expect(body.contact).toBeNull();
      expect(body.dynamicsCount).toBe(1);
      expect(body.cooperationCount).toBe(0);
    });
    await request(app.getHttpServer()).get(`/companies/${companyId}`).expect(200).expect(({ body }) => {
      expect(body).toMatchObject({ id: companyId, status: 'VERIFIED' });
    });
    await request(app.getHttpServer()).get('/opportunities').expect(200).expect(({ body }) => {
      expect(body.items.length).toBeGreaterThan(0);
    });
  });

  it('searches people with combined filters and match context', async () => {
    await browser.get('/search?type=PEOPLE&q=智能驾驶&city=上海&seniority=TEN_PLUS').expect(200).expect(({ body }) => {
      expect(body.total).toBeGreaterThanOrEqual(1);
      expect(body.items).toEqual(expect.arrayContaining([expect.objectContaining({ type: 'PEOPLE', id: targetId, title: '张明宇', city: '上海' })]));
      expect(body.items.find(({ id }: { id: string }) => id === targetId).matchScore).toBeGreaterThan(0);
    });
  });

  it('searches companies and opportunities', async () => {
    await browser.get('/search?type=COMPANIES&q=云途').expect(200).expect(({ body }) => expect(body.items[0]).toMatchObject({ type: 'COMPANIES', id: companyId }));
    await browser.get('/search?type=OPPORTUNITIES&q=数据合作').expect(200).expect(({ body }) => expect(body.items[0]).toMatchObject({ type: 'OPPORTUNITIES', title: '寻找智能驾驶数据合作伙伴' }));
  });

  it('returns public profile fields but hides connection-only contact details', async () => {
    await browser.get(`/profiles/${targetId}`).expect(200).expect(({ body }) => {
      expect(body).toMatchObject({ id: targetId, name: '张明宇', bio: '主导多个量产项目落地。' });
      expect(body.experiences[0]).toMatchObject({ title: '智能驾驶研发负责人' });
      expect(body.contact).toBeNull();
      expect(body.dynamicsCount).toBe(1);
      expect(body.cooperationCount).toBe(1);
    });
    await prisma.connection.create({ data: { requesterId: viewerId, recipientId: targetId, status: 'ACCEPTED' } });
    await browser.get(`/profiles/${targetId}`).expect(200).expect(({ body }) => expect(body.contact).toEqual({ email: 'mingyu@example.com', wechat: null }));
  });

  it('returns a minimal company profile with members and live opportunities', async () => {
    await browser.get(`/companies/${companyId}`).expect(200).expect(({ body }) => {
      expect(body).toMatchObject({ id: companyId, status: 'VERIFIED' });
      expect(body.members[0]).toMatchObject({ id: targetId, name: '张明宇' });
      expect(body.opportunities[0]).toMatchObject({ title: '寻找智能驾驶数据合作伙伴' });
    });
  });
});
