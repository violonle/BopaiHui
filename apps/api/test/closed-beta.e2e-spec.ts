import { ValidationPipe, type INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import cookieParser from 'cookie-parser';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { AppModule } from '../src/app.module.js';
import { PrismaService } from '../src/prisma/prisma.service.js';

const phones = ['13800138721', '13800138722', '13800138723'];
const code = '246810';

describe('阶段 8 封闭测试与决策门', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let admin: ReturnType<typeof request.agent>;
  let participant: ReturnType<typeof request.agent>;
  let participantId: string;
  let cohortId: string;
  let metricsCohortId: string;

  beforeAll(async () => {
    process.env.SMS_FIXED_CODE = code;
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleRef.createNestApplication();
    app.use(cookieParser());
    app.useGlobalPipes(new ValidationPipe({ transform: true, whitelist: true, forbidNonWhitelisted: true }));
    await app.init();
    prisma = app.get(PrismaService);
    await prisma.verificationCode.deleteMany({ where: { phone: { in: phones } } });
    const metricUsers = await prisma.user.findMany({ where: { phone: { startsWith: '1378' } }, select: { id: true } });
    await prisma.closedBetaCohort.deleteMany({ where: { participants: { some: { userId: { in: metricUsers.map(({ id }) => id) } } } } });
    await prisma.user.deleteMany({ where: { id: { in: metricUsers.map(({ id }) => id) } } });
    const staleUsers = await prisma.user.findMany({ where: { phone: { in: phones } }, select: { id: true } });
    await prisma.closedBetaCohort.deleteMany({ where: { createdById: { in: staleUsers.map(({ id }) => id) } } });
    await prisma.user.deleteMany({ where: { phone: { in: phones } } });

    admin = request.agent(app.getHttpServer());
    participant = request.agent(app.getHttpServer());
    await admin.post('/auth/request-code').send({ phone: phones[0] }).expect(201);
    const adminId = (await admin.post('/auth/login').send({ phone: phones[0], code }).expect(201)).body.user.id;
    await prisma.userRole.create({ data: { userId: adminId, role: 'ADMIN' } });
    await participant.post('/auth/request-code').send({ phone: phones[1] }).expect(201);
    participantId = (await participant.post('/auth/login').send({ phone: phones[1], code }).expect(201)).body.user.id;
  });

  afterAll(async () => {
    await prisma.verificationCode.deleteMany({ where: { phone: { in: phones } } });
    await prisma.closedBetaCohort.deleteMany({ where: { id: { in: [cohortId, metricsCohortId].filter(Boolean) } } });
    await prisma.user.deleteMany({ where: { phone: { startsWith: '1378' } } });
    await prisma.user.deleteMany({ where: { phone: { in: phones } } });
    await app.close();
  });

  it('管理员创建 30 人种子批次并分配三类可用性任务', async () => {
    const cohort = await admin.post('/closed-beta/cohorts').send({
      name: '新能源汽车产业种子用户第一批',
      phase: 'PILOT',
      targetSize: 30,
      startsAt: '2026-08-17T00:00:00.000Z',
      endsAt: '2026-09-14T00:00:00.000Z',
    }).expect(201);
    cohortId = cohort.body.id;

    await admin.get('/closed-beta/cohorts').expect(200).expect(({ body }) => {
      expect(body.items.some((item: { id: string; participantCount: number }) => item.id === cohortId && item.participantCount === 0)).toBe(true);
    });

    await admin.post(`/closed-beta/cohorts/${cohortId}/participants`).send({ userIds: [participantId] }).expect(201)
      .expect(({ body }) => expect(body).toMatchObject({ added: 1, assignedTasks: 3 }));
    await admin.post(`/closed-beta/cohorts/${cohortId}/participants`).send({ userIds: [participantId] }).expect(201)
      .expect(({ body }) => expect(body).toMatchObject({ added: 0, assignedTasks: 0 }));

    await participant.get('/closed-beta/me/tasks').expect(200).expect(({ body }) => expect(body.items).toHaveLength(0));
    await participant.post(`/closed-beta/cohorts/${cohortId}/consent`).send({ consent: 'AGREE' }).expect(201);
    await participant.get('/closed-beta/me/tasks').expect(200).expect(({ body }) => {
      expect(body.items.map((item: { type: string }) => item.type)).toEqual(['FIND_PERSON', 'PUBLISH_NEED', 'SELECT_CONTACT']);
    });
  });

  it('参与者只能填写自己的任务结果，并记录完成率所需的最小字段', async () => {
    const tasks = await participant.get('/closed-beta/me/tasks').expect(200);
    const findPerson = tasks.body.items.find((item: { type: string }) => item.type === 'FIND_PERSON');
    await participant.post(`/closed-beta/tasks/${findPerson.id}/start`).expect(201);
    await participant.post(`/closed-beta/tasks/${findPerson.id}/complete`).send({
      durationSeconds: 96,
      searchTerms: ['动力电池', '上海'],
      explanationRating: 4,
      resultObjectId: participantId,
    }).expect(201).expect(({ body }) => expect(body).toMatchObject({ status: 'COMPLETED', durationSeconds: 96 }));

    const publishNeed = (await participant.get('/closed-beta/me/tasks').expect(200)).body.items.find((item: { type: string }) => item.type === 'PUBLISH_NEED');
    await participant.post(`/closed-beta/tasks/${publishNeed.id}/start`).expect(201);
    await participant.post(`/closed-beta/tasks/${publishNeed.id}/complete`).send({ durationSeconds: 20 }).expect(400);

    await admin.post(`/closed-beta/tasks/${findPerson.id}/complete`).send({ durationSeconds: 1 }).expect(403);
  });

  it('运营可查询任务数据与六项决策门，普通用户不可查看汇总', async () => {
    await admin.get(`/closed-beta/cohorts/${cohortId}/report`).expect(200).expect(({ body }) => {
      expect(body.usability).toMatchObject({
        participants: 1,
        assignments: 3,
        completed: 1,
        completionRate: 1 / 3,
        medianDurationSeconds: 96,
        explanationUnderstandingRate: 1,
      });
      expect(body.decisionGate).toMatchObject({
        weeklyEffectiveConnectionRate: { target: 0.3, status: 'INSUFFICIENT_DATA' },
        connectionAcceptanceRate: { target: 0.3, status: 'INSUFFICIENT_DATA' },
        messageReplyRate: { target: 0.4, status: 'INSUFFICIENT_DATA' },
        opportunityResponseWithin24hRate: { target: 0.4, status: 'INSUFFICIENT_DATA' },
        userInvitationRate: { target: 0.2, status: 'INSUFFICIENT_DATA' },
        weekFourRetentionRate: { target: 0.25, status: 'INSUFFICIENT_DATA' },
      });
      expect(body).not.toHaveProperty('phones');
    });
    await participant.get(`/closed-beta/cohorts/${cohortId}/report`).expect(403);
  });

  it('样本量与四周观察窗口满足后，按真实业务行为判定六项指标', async () => {
    const day = 86400000;
    const startsAt = new Date(Date.now() - 35 * day);
    const endsAt = new Date(Date.now() - day);
    const cohort = await admin.post('/closed-beta/cohorts').send({
      name: '决策门口径验证批次', phase: 'PILOT', targetSize: 30,
      startsAt: startsAt.toISOString(), endsAt: endsAt.toISOString(),
    }).expect(201);
    metricsCohortId = cohort.body.id;

    const cohortUsers = await Promise.all(Array.from({ length: 30 }, (_, index) => prisma.user.create({
      data: { phone: `13788${String(index).padStart(6, '0')}` }, select: { id: true },
    })));
    const external = await prisma.user.create({ data: { phone: '13788999999' }, select: { id: true } });
    const invitees = await Promise.all(Array.from({ length: 7 }, (_, index) => prisma.user.create({
      data: { phone: `13789${String(index).padStart(6, '0')}` }, select: { id: true },
    })));
    const userIds = cohortUsers.map(({ id }) => id);
    await admin.post(`/closed-beta/cohorts/${metricsCohortId}/participants`).send({ userIds }).expect(201);
    await prisma.closedBetaParticipant.updateMany({ where: { cohortId: metricsCohortId }, data: { consentedAt: new Date(startsAt.getTime() + 3600000) } });
    await prisma.analyticsEvent.createMany({ data: [
      ...userIds.map((userId) => ({ userId, name: 'VIEW_HOME', page: 'P04', createdAt: new Date(startsAt.getTime() + day) })),
      ...userIds.slice(0, 8).map((userId) => ({ userId, name: 'VIEW_HOME', page: 'P04', createdAt: new Date(startsAt.getTime() + 24 * day) })),
    ] });
    await prisma.connection.createMany({ data: userIds.map((requesterId, index) => ({
      requesterId, recipientId: external.id, status: index < 10 ? 'ACCEPTED' : 'REJECTED',
      createdAt: new Date(startsAt.getTime() + 2 * day), respondedAt: new Date(startsAt.getTime() + 3 * day),
    })) });
    for (let index = 0; index < 10; index++) {
      await prisma.conversation.create({ data: {
        type: 'DIRECT', createdAt: new Date(startsAt.getTime() + 4 * day),
        participants: { create: [{ userId: userIds[index] }, { userId: external.id }] },
        messages: { create: [
          { senderId: userIds[index], content: '封测业务沟通', createdAt: new Date(startsAt.getTime() + 4 * day) },
          ...(index < 5 ? [{ senderId: external.id, content: '已回复', createdAt: new Date(startsAt.getTime() + 4 * day + 60000) }] : []),
        ] },
      } });
      const publishedAt = new Date(startsAt.getTime() + 5 * day);
      const opportunity = await prisma.opportunity.create({ data: {
        authorId: userIds[index], title: `封测合作需求${index}`, description: '用于验证需求发布后的真实回应统计口径。',
        type: 'COOPERATION', status: 'PUBLISHED', publishedAt, createdAt: publishedAt,
      } });
      if (index < 5) await prisma.crmRecord.create({ data: {
        ownerId: external.id, opportunityId: opportunity.id, contactId: userIds[index],
        title: '封测需求 CRM 跟进', stage: 'INITIAL_CONTACT', createdAt: new Date(publishedAt.getTime() + 3600000),
      } });
    }
    for (let index = 0; index < 7; index++) {
      const invitation = await prisma.invitation.create({ data: {
        code: `BETA${String(index).padStart(4, '0')}`, source: 'USER_REFERRAL', createdById: userIds[index], maxUses: 20,
        expiresAt: new Date(endsAt.getTime() + day), createdAt: new Date(startsAt.getTime() + 6 * day),
      } });
      await prisma.invitationAttribution.create({ data: { userId: invitees[index].id, invitationId: invitation.id, acceptedAt: new Date(startsAt.getTime() + 7 * day) } });
    }

    await admin.get(`/closed-beta/cohorts/${metricsCohortId}/report`).expect(200).expect(({ body }) => {
      expect(Object.values(body.decisionGate).every((metric) => (metric as { status: string }).status === 'PASSED')).toBe(true);
      expect(body.decisionGate).toMatchObject({
        weeklyEffectiveConnectionRate: { numerator: 10, denominator: 30, value: 1 / 3 },
        connectionAcceptanceRate: { numerator: 10, denominator: 30, value: 1 / 3 },
        messageReplyRate: { numerator: 5, denominator: 10, value: 0.5 },
        opportunityResponseWithin24hRate: { numerator: 5, denominator: 10, value: 0.5 },
        userInvitationRate: { numerator: 7, denominator: 30, value: 7 / 30 },
        weekFourRetentionRate: { numerator: 8, denominator: 30, value: 8 / 30 },
      });
    });
  });
});
