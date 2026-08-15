import { ValidationPipe, type INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import cookieParser from 'cookie-parser';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { AppModule } from '../src/app.module.js';
import { PrismaService } from '../src/prisma/prisma.service.js';

const phones = ['13800138601', '13800138602', '13800138603'];
const code = '246810';

describe('职业认证与运营审核 API', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let applicant: ReturnType<typeof request.agent>;
  let stranger: ReturnType<typeof request.agent>;
  let operator: ReturnType<typeof request.agent>;
  let operatorId: string;
  let verificationId: string;
  let roleId: string;

  beforeAll(async () => {
    process.env.SMS_FIXED_CODE = code;
    process.env.OBJECT_STORAGE_ENDPOINT = 'http://localhost:59000';
    process.env.OBJECT_STORAGE_BUCKET = 'bopaihui-private';
    process.env.OBJECT_STORAGE_ACCESS_KEY = 'test-access';
    process.env.OBJECT_STORAGE_SECRET_KEY = 'test-secret';
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleRef.createNestApplication();
    app.use(cookieParser());
    app.useGlobalPipes(new ValidationPipe({ transform: true, whitelist: true, forbidNonWhitelisted: true }));
    await app.init();
    prisma = app.get(PrismaService);
    await prisma.verificationCode.deleteMany({ where: { phone: { in: phones } } });
    await prisma.user.deleteMany({ where: { phone: { in: phones } } });
    [applicant, stranger, operator] = [request.agent(app.getHttpServer()), request.agent(app.getHttpServer()), request.agent(app.getHttpServer())];
    for (const [index, browser] of [applicant, stranger, operator].entries()) {
      await browser.post('/auth/request-code').send({ phone: phones[index] }).expect(201);
      const login = await browser.post('/auth/login').send({ phone: phones[index], code }).expect(201);
      if (index === 2) operatorId = login.body.user.id;
      await browser.put('/profile/me/identity').send({ identityType: 'INDIVIDUAL', name: ['张明宇', '陌生用户', '运营审核员'][index], city: '上海', industryTags: ['智能驾驶'] }).expect(200);
    }
    const role = await prisma.adminRole.create({ data: { code: `VERIFY_${operatorId}`, name: '认证运营', permissions: ['VERIFICATION_REVIEW', 'AUDIT_READ'] } });
    roleId = role.id;
    await prisma.adminRoleAssignment.create({ data: { userId: operatorId, roleId, assignedById: operatorId } });
  });

  afterAll(async () => {
    await prisma.verificationCode.deleteMany({ where: { phone: { in: phones } } });
    await prisma.user.deleteMany({ where: { phone: { in: phones } } });
    await prisma.adminRole.deleteMany({ where: { id: roleId } });
    await app.close();
  });

  it('为本人签发限时私有材料上传地址并提交名片认证', async () => {
    const upload = await applicant.post('/verifications/materials/upload-url').send({ fileName: 'work-card.png', mimeType: 'image/png' }).expect(201);
    expect(upload.body.uploadUrl).toContain('X-Amz-Expires=600');
    expect(upload.body.objectKey).not.toContain('work-card.png');
    const created = await applicant.post('/verifications').send({ type: 'BADGE_CARD', statement: '申请职业身份认证', materialKeys: [upload.body.objectKey] }).expect(201);
    verificationId = created.body.id;
    expect(created.body).toMatchObject({ type: 'BADGE_CARD', status: 'PENDING' });
    expect(created.body.materials[0]).not.toHaveProperty('objectUrl');
  });

  it('仅申请人本人可读取申请，材料下载地址按需限时签发', async () => {
    await stranger.get(`/verifications/${verificationId}`).expect(404);
    await applicant.get(`/verifications/${verificationId}`).expect(200).expect(({ body }) => expect(body.id).toBe(verificationId));
    const material = await applicant.get(`/verifications/${verificationId}/materials/0/access-url`).expect(200);
    expect(material.body.accessUrl).toContain('X-Amz-Expires=300');
  });

  it('普通用户不能审核，运营人员可驳回且必须填写原因并留下审计记录', async () => {
    await applicant.get('/admin/verifications').expect(403);
    await operator.post(`/admin/verifications/${verificationId}/review`).send({ decision: 'REJECTED' }).expect(400);
    await operator.post(`/admin/verifications/${verificationId}/review`).send({ decision: 'REJECTED', reason: '名片关键信息不清晰' }).expect(201);
    await applicant.get(`/verifications/${verificationId}`).expect(200).expect(({ body }) => expect(body).toMatchObject({ status: 'REJECTED', rejectionReason: '名片关键信息不清晰' }));
    await operator.get('/admin/audit-logs?resource=VERIFICATION').expect(200).expect(({ body }) => {
      expect(body.items[0]).toMatchObject({ actorId: operatorId, action: 'VERIFICATION_REJECTED', resourceId: verificationId });
    });
  });
});
