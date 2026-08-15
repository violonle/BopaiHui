import { ValidationPipe, type INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import cookieParser from 'cookie-parser';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { AppModule } from '../src/app.module.js';
import { PrismaService } from '../src/prisma/prisma.service.js';

const ownerPhone = '13800138101';
const candidatePhone = '13800138102';
const emptyPhone = '13800138103';
const code = '246810';

describe('home relationship radar and actionable feed API', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let owner: ReturnType<typeof request.agent>;
  let empty: ReturnType<typeof request.agent>;
  let candidateId: string;
  let opportunityId: string;

  beforeAll(async () => {
    process.env.SMS_FIXED_CODE = code;
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleRef.createNestApplication();
    app.use(cookieParser());
    app.useGlobalPipes(new ValidationPipe({ transform: true, whitelist: true, forbidNonWhitelisted: true }));
    await app.init();
    prisma = app.get(PrismaService);
    await prisma.verificationCode.deleteMany({ where: { phone: { in: [ownerPhone, candidatePhone, emptyPhone] } } });
    await prisma.user.deleteMany({ where: { phone: { in: [ownerPhone, candidatePhone, emptyPhone] } } });

    owner = request.agent(app.getHttpServer());
    await owner.post('/auth/request-code').send({ phone: ownerPhone }).expect(201);
    await owner.post('/auth/login').send({ phone: ownerPhone, code }).expect(201);
    await owner.put('/profile/me/identity').send({ identityType: 'INDIVIDUAL', name: '张明宇', jobTitle: '商务拓展总监', city: '上海', industryTags: ['智能驾驶'] }).expect(200);

    const candidate = request.agent(app.getHttpServer());
    await candidate.post('/auth/request-code').send({ phone: candidatePhone }).expect(201);
    candidateId = (await candidate.post('/auth/login').send({ phone: candidatePhone, code }).expect(201)).body.user.id;
    await candidate.put('/profile/me/identity').send({ identityType: 'INDIVIDUAL', name: '陈雨桐', jobTitle: '产品总监', city: '上海', industryTags: ['智能驾驶', 'AI芯片'] }).expect(200);
    const draft = await candidate.post('/opportunities').send({ type: 'COOPERATION' }).expect(201);
    opportunityId = draft.body.id;
    await candidate.put(`/opportunities/${opportunityId}`).send({ title: '寻找车端大模型推理合作伙伴', description: '寻找具备车端模型部署经验的技术合作伙伴。', tags: ['智能驾驶', '大模型'], visibility: 'PUBLIC' }).expect(200);
    await candidate.post(`/opportunities/${opportunityId}/publish`).expect(201);

    empty = request.agent(app.getHttpServer());
    await empty.post('/auth/request-code').send({ phone: emptyPhone }).expect(201);
    await empty.post('/auth/login').send({ phone: emptyPhone, code }).expect(201);
  });

  afterAll(async () => {
    await prisma.verificationCode.deleteMany({ where: { phone: { in: [ownerPhone, candidatePhone, emptyPhone] } } });
    await prisma.user.deleteMany({ where: { phone: { in: [ownerPhone, candidatePhone, emptyPhone] } } });
    await app.close();
  });

  it('allows anonymous visitors to browse public home content', async () => {
    await request(app.getHttpServer()).get('/home').expect(200).expect(({ body }) => {
      expect(body.radar).toMatchObject({ peopleCount: expect.any(Number), opportunityCount: expect.any(Number) });
      expect(body.peopleDynamics.every((item: { actionUrl?: string }) => Boolean(item.actionUrl))).toBe(true);
    });
    await request(app.getHttpServer()).get('/home/feed?type=PEOPLE').expect(200).expect(({ body }) => {
      expect(body.items.every((item: { actionUrl?: string }) => Boolean(item.actionUrl))).toBe(true);
    });
  });

  it('returns relationship radar modules with an action on every item', async () => {
    await owner.get('/home').expect(200).expect(({ body }) => {
      expect(body.radar).toMatchObject({ peopleCount: expect.any(Number), opportunityCount: expect.any(Number), actionUrl: '/discover' });
      expect(body.recommendedPeople).toEqual(expect.arrayContaining([expect.objectContaining({ id: candidateId, actionUrl: `/people/${candidateId}` })]));
      expect(body.opportunities.length).toBeGreaterThan(0);
      expect(body.opportunities.every((item: { id: string; actionUrl?: string }) => item.actionUrl === `/opportunities/${item.id}`)).toBe(true);
      expect([...body.peopleDynamics, ...body.opportunities].every((item: { actionUrl?: string }) => Boolean(item.actionUrl))).toBe(true);
    });

    await owner.get(`/opportunities/${opportunityId}`).expect(200).expect(({ body }) => {
      expect(body).toMatchObject({ id: opportunityId });
    });
  });

  it('gives a first-time user explicit profile and discovery actions instead of a dead empty state', async () => {
    await empty.get('/home').expect(200).expect(({ body }) => {
      expect(body.onboarding).toMatchObject({ incomplete: true, actionUrl: '/onboarding/identity' });
      expect(body.emptyActions).toEqual(expect.arrayContaining([
        expect.objectContaining({ actionUrl: '/onboarding/identity' }),
        expect.objectContaining({ actionUrl: '/discover' }),
        expect.objectContaining({ actionUrl: '/opportunities/new' }),
      ]));
    });
  });

  it('filters actionable people and company dynamics and exposes a topic with target routes', async () => {
    await owner.get('/home/feed?type=PEOPLE').expect(200).expect(({ body }) => {
      expect(body.items).toEqual(expect.arrayContaining([expect.objectContaining({ actorId: candidateId, actionUrl: `/people/${candidateId}` })]));
      expect(body.items.every((item: { type: string }) => item.type === 'PEOPLE')).toBe(true);
    });
    await owner.get('/home/feed?type=COMPANY').expect(200).expect(({ body }) => {
      expect(body.items.every((item: { type: string; actionUrl?: string }) => item.type === 'COMPANY' && Boolean(item.actionUrl))).toBe(true);
    });
    await owner.get('/home/topics/autonomous-driving').expect(200).expect(({ body }) => {
      expect(body).toMatchObject({ id: 'autonomous-driving', title: '自动驾驶技术发展趋势' });
      expect(body.actions).toEqual(expect.arrayContaining([
        expect.objectContaining({ actionUrl: '/discover?q=自动驾驶' }),
        expect.objectContaining({ actionUrl: '/opportunities?query=自动驾驶' }),
      ]));
    });
  });

  it('does not expose blocked people or their opportunities on the home aggregate', async () => {
    await owner.post(`/moderation/blocks/${candidateId}`).expect(201);
    await owner.get('/home').expect(200).expect(({ body }) => {
      expect(body.recommendedPeople).not.toEqual(expect.arrayContaining([expect.objectContaining({ id: candidateId })]));
      expect(body.opportunities).not.toEqual(expect.arrayContaining([expect.objectContaining({ id: opportunityId })]));
    });
  });
});
