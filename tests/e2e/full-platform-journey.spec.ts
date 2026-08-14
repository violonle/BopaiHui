import { expect, test, type Page } from '@playwright/test';
import { PrismaClient } from '../../apps/api/node_modules/@prisma/client';
import { readFileSync } from 'node:fs';

if (!process.env.DATABASE_URL) {
  const databaseLine = readFileSync('.env', 'utf8').split('\n').find((line) => line.startsWith('DATABASE_URL='));
  if (databaseLine) process.env.DATABASE_URL = databaseLine.slice('DATABASE_URL='.length).trim();
}

const prisma = new PrismaClient();
const adminPhone = process.env.E2E_ADMIN_PHONE ?? process.env.ADMIN_BOOTSTRAP_PHONE;
const adminPassword = process.env.E2E_ADMIN_PASSWORD ?? process.env.ADMIN_BOOTSTRAP_PASSWORD;

if (!adminPhone || !adminPassword) throw new Error('E2E_ADMIN_PHONE/E2E_ADMIN_PASSWORD are required for the platform-admin checks');

type ApiResult<T> = { status: number; body: T };

async function api<T>(page: Page, path: string, init: { method?: string; body?: unknown } = {}): Promise<ApiResult<T>> {
  return page.evaluate(async ({ path, init }) => {
    const response = await fetch(`/api${path}`, {
      method: init.method ?? 'GET',
      credentials: 'include',
      headers: init.body === undefined ? undefined : { 'content-type': 'application/json' },
      body: init.body === undefined ? undefined : JSON.stringify(init.body),
    });
    const body = await response.json().catch(() => null);
    return { status: response.status, body };
  }, { path, init });
}

async function registerAndComplete(page: Page, phone: string, username: string, name: string, companyName: string) {
  await page.goto('/register');
  await page.getByLabel('账号').fill(phone);
  await page.getByRole('button', { name: '获取验证码' }).click();
  await expect(page.getByRole('status')).toHaveText('验证码已发送');
  await page.getByLabel('验证码').fill('123456');
  await page.getByRole('button', { name: '注册' }).click();
  await expect(page).toHaveURL(/\/onboarding\/account$/);

  await page.getByLabel('用户名').fill(username);
  await page.getByLabel('设置密码').fill('JourneyPass8');
  await page.getByLabel('重复密码').fill('JourneyPass8');
  await page.getByRole('button', { name: '下一步' }).click();
  await expect(page).toHaveURL(/\/onboarding\/profile$/);

  await page.getByLabel('用户名（花名）').fill(name);
  await page.getByLabel('公司名').fill(companyName);
  await page.getByLabel('职位').fill('产业合作负责人');
  await page.getByLabel('工作领域').fill('智能驾驶');
  await page.getByRole('button', { name: '智能驾驶' }).click();
  await page.getByRole('button', { name: '完成，开始探索' }).click();
  await expect(page).toHaveURL(/\/onboarding\/matches$/);
  await expect(page.getByRole('heading', { name: /为你找到|为你推荐/ }).first()).toBeVisible();
}

async function openDynamicsComposer(page: Page) {
  const composer = page.locator('.dynamics-composer');
  const trigger = page.getByRole('button', { name: '发布动态' });
  for (let attempt = 0; attempt < 3; attempt += 1) {
    await trigger.click();
    try {
      await expect(composer).toBeVisible({ timeout: 1_500 });
      return;
    } catch {
      await page.waitForTimeout(250);
    }
  }
  await expect(composer).toBeVisible();
}

test.describe.configure({ mode: 'serial' });

test('新用户注册到合作闭环的前后端穿越验证', async ({ page, browser }) => {
  test.setTimeout(120_000);
  const suffix = String(Date.now()).slice(-7);
  const phoneA = `186${suffix}1`;
  const phoneB = `186${suffix}2`;
  const usernameA = `journey${suffix}`;
  const usernameB = `partner${suffix}`;
  const companyName = `穿越测试企业${suffix}`;
  const companyDescription = '面向新能源汽车产业提供智能驾驶数据和产业协作服务。';
  const dynamicText = `穿越测试动态 ${suffix}`;
  const topicTitle = `穿越测试话题 ${suffix}`;
  const topicDescription = '围绕智能驾驶产业协作进行真实链路验证。';
  const messageText = `穿越测试消息 ${suffix}`;

  const runtimeErrors: string[] = [];
  page.on('pageerror', (error) => runtimeErrors.push(error.message));
  page.on('response', (response) => {
    if (response.status() >= 500) runtimeErrors.push(`${response.status()} ${response.url()}`);
  });

  await test.step('A. 新用户注册、账户和职业资料', async () => {
    await registerAndComplete(page, phoneA, usernameA, '穿越测试用户A', companyName);

    const me = await api<{ id: string; phone: string }>(page, '/auth/me');
    expect(me.status).toBe(200);
    expect(me.body.phone).toBe(phoneA);
    const profile = await api<{ name: string; company: { id: string; name: string } }>(page, '/profile/me');
    expect(profile.status).toBe(200);
    expect(profile.body).toMatchObject({ name: '穿越测试用户A', company: { name: companyName } });

    const user = await prisma.user.findUnique({ where: { id: me.body.id }, include: { profile: { include: { company: true } } } });
    expect(user?.phone).toBe(phoneA);
    expect(user?.profile).toMatchObject({ name: '穿越测试用户A', username: usernameA, onboardingStep: 3 });
    expect(user?.profile?.company?.name).toBe(companyName);
  });

  await test.step('B. 身份、供需偏好和首次匹配', async () => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/onboarding/identity');
    const identity = page.getByLabel('身份选择', { exact: true });
    await identity.getByText('企业代表', { exact: true }).click();
    await identity.getByRole('button', { name: '下一步' }).click();
    await expect(page).toHaveURL(/\/onboarding\/preferences$/);

    const preferences = page.getByRole('main').first();
    await expect(page.getByText('专业技能/经验', { exact: true })).toBeVisible();
    await page.getByText('专业技能/经验', { exact: true }).click();
    await page.getByText('人才/团队', { exact: true }).click();
    await page.getByText('智能驾驶', { exact: true }).click();
    await page.getByRole('button', { name: '完成，进入匹配推荐' }).click();
    await expect(page).toHaveURL(/\/onboarding\/matches$/);
    await expect(page.getByText(/为你推荐/)).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth)).toBe(false);

    const savedPreferences = await api<{ supplies: Array<{ key: string }>; demands: Array<{ key: string }>; interests: Array<{ key: string }> }>(page, '/profile/me/preferences');
    expect(savedPreferences.status).toBe(200);
    expect(savedPreferences.body.supplies.map(({ key }) => key)).toContain('expertise');
    expect(savedPreferences.body.demands.map(({ key }) => key)).toContain('talent');
    expect(savedPreferences.body.interests.map(({ key }) => key)).toContain('autonomous-driving');
    expect(preferences).toBeTruthy();
  });

  const meA = await api<{ id: string }>(page, '/auth/me');
  const userAId = meA.body.id;

  await test.step('C. 用户侧发布动态、话题和回复', async () => {
    await page.setViewportSize({ width: 1440, height: 1000 });
    await page.goto('/dynamics');
    await openDynamicsComposer(page);
    await page.getByLabel('动态内容').fill(dynamicText);
    await page.getByRole('button', { name: '发布', exact: true }).click();
    await expect(page.getByText(dynamicText, { exact: true })).toBeVisible();

    await openDynamicsComposer(page);
    await page.locator('.dynamics-composer').getByRole('button', { name: '行业话题', exact: true }).click();
    await page.getByLabel('话题标题').fill(topicTitle);
    await page.getByLabel('话题描述').fill(topicDescription);
    await page.getByLabel('话题标签').fill('智能驾驶,产业协作');
    await page.getByRole('button', { name: '发布', exact: true }).click();
    await expect(page.getByText(topicTitle, { exact: true })).toBeVisible();

    const topic = await prisma.topic.findFirst({ where: { title: topicTitle }, orderBy: { createdAt: 'desc' } });
    expect(topic).toBeTruthy();
    await page.goto(`/topics/${topic!.slug}`);
    await expect(page.getByRole('heading', { name: topicTitle })).toBeVisible();
    await page.getByLabel('回复内容').fill(`回复 ${suffix}`);
    await page.getByRole('button', { name: '发布回复' }).click();
    await expect(page.getByText(`回复 ${suffix}`, { exact: true })).toBeVisible();

    const [dynamic, reply] = await Promise.all([
      prisma.dynamic.findFirst({ where: { content: dynamicText }, orderBy: { createdAt: 'desc' } }),
      prisma.topicReply.findFirst({ where: { topicId: topic!.id, content: `回复 ${suffix}` } }),
    ]);
    expect(dynamic).toMatchObject({ authorId: userAId, content: dynamicText, type: 'TEXT' });
    await expect.poll(async () => (reply?.authorId ?? (await prisma.topicReply.findFirst({ where: { topicId: topic!.id, content: `回复 ${suffix}` } }))?.authorId)).toBe(userAId);
  });

  await test.step('D. 企业认证申请、后台审核和前台状态闭环', async () => {
    const profile = await prisma.profile.findUnique({ where: { userId: userAId }, select: { companyId: true } });
    expect(profile?.companyId).toBeTruthy();
    const companyId = profile!.companyId!;
    await page.goto('/companies/manage');
    await expect(page.getByText(companyName, { exact: true })).toBeVisible();
    await expect(page.getByText('待认证', { exact: true })).toBeVisible();

    const verification = await api<{ id: string }>(page, `/companies/${companyId}/verifications`, {
      method: 'POST',
      body: {
        statement: '穿越测试企业提交真实业务资质，申请平台认证闭环。',
        materials: [
          { type: 'APPLICATION', objectKey: `company-verifications/${companyId}/${userAId}/application-test` },
          { type: 'LICENSE', objectKey: `company-verifications/${companyId}/${userAId}/license-test` },
        ],
      },
    });
    expect(verification.status).toBe(201);
    await page.reload();
    await expect(page.getByText('审核中，暂不能重复提交申请')).toBeVisible();

    const adminContext = await browser.newContext();
    const adminPage = await adminContext.newPage();
    await adminPage.goto('http://127.0.0.1:3020/');
    await adminPage.getByPlaceholder('手机号或邮箱').fill(adminPhone);
    await adminPage.getByPlaceholder('请输入管理员密码').fill(adminPassword);
    await adminPage.getByRole('button', { name: '进入运营中心' }).click();
    await expect(adminPage.getByRole('heading', { name: '运营总览' })).toBeVisible();
    await adminPage.goto('http://127.0.0.1:3020/companies');
    await expect(adminPage.getByRole('heading', { name: '公司管理' })).toBeVisible();
    await adminPage.getByPlaceholder('搜索公司、城市或行业标签…').fill(companyName);
    const row = adminPage.locator('tbody tr').filter({ hasText: companyName });
    await expect(row).toBeVisible();
    await row.getByRole('button', { name: '通过认证' }).click();
    await expect(row.getByText('已认证')).toBeVisible();
    await adminContext.close();

    await page.reload();
    await expect(page.getByText('已认证', { exact: true })).toBeVisible();
    await expect(page.getByText('成员与角色', { exact: true })).toBeVisible();
    const company = await prisma.company.findUnique({ where: { id: companyId }, include: { verifications: true, memberships: { where: { userId: userAId } } } });
    expect(company?.status).toBe('VERIFIED');
    expect(company?.memberships[0]?.status).toBe('ACTIVE');
    expect(company?.verifications[0]?.status).toBe('APPROVED');
    expect(company?.verifications[0]?.reviewedById).toBeTruthy();
    expect(company?.verifications[0]?.reviewedAt).toBeTruthy();
    await expect.poll(async () => (await prisma.auditLog.findFirst({ where: { resource: 'COMPANY_VERIFICATION', resourceId: company?.verifications[0]?.id, action: 'COMPANY_VERIFICATION_APPROVED' } }))?.action).toBe('COMPANY_VERIFICATION_APPROVED');
  });

  await test.step('E. 第二用户注册、连接、交换联系方式和私信', async () => {
    const partnerPage = await browser.newPage();
    await registerAndComplete(partnerPage, phoneB, usernameB, '穿越测试用户B', `伙伴公司${suffix}`);
    const meB = await api<{ id: string }>(partnerPage, '/auth/me');
    const userBId = meB.body.id;

    await page.setViewportSize({ width: 1440, height: 1000 });
    await page.goto(`/connections/new/${userBId}`);
    await expect(page.getByRole('heading', { name: '发起连接' })).toBeVisible();
    await page.getByRole('button', { name: '商务合作' }).click();
    await page.getByRole('button', { name: '下一步：AI 生成介绍语' }).click();
    await expect(page).toHaveURL(new RegExp(`/people/${userBId}$`));
    expect((await prisma.connection.findFirst({ where: { requesterId: userAId, recipientId: userBId } }))?.status).toBe('PENDING');

    const accepted = await api<{ status: string }>(partnerPage, `/connections/${userAId}/accept`, { method: 'POST' });
    expect(accepted.status).toBe(201);
    const exchanged = await api<{ status: string }>(page, `/connections/${userBId}/exchange-contact`, { method: 'POST' });
    expect(exchanged.status).toBe(201);
    expect(exchanged.body.status).toBe('EXCHANGED');

    const conversation = await api<{ id: string }>(page, '/messages/conversations/direct', { method: 'POST', body: { userId: userBId } });
    expect(conversation.status).toBe(201);
    const sent = await api<{ content: string }>(page, `/messages/conversations/${conversation.body.id}`, { method: 'POST', body: { content: messageText } });
    expect(sent.status).toBe(201);
    await page.goto('/messages');
    await expect(page.locator('.conversation-pane .message-thread').getByText(messageText, { exact: true })).toBeVisible();
    const storedMessage = await prisma.message.findFirst({ where: { conversationId: conversation.body.id, content: messageText } });
    expect(storedMessage?.senderId).toBe(userAId);
  });

  await test.step('F. 发布合作机会、收藏、访问和 CRM 推进', async () => {
    await page.goto('/opportunities/new');
    await page.getByLabel('机会标题').fill(`寻找智能驾驶合作伙伴 ${suffix}`);
    await page.getByLabel('详细描述').fill('我们正在寻找智能驾驶领域的技术、产品和市场合作伙伴，共同推进真实产业项目落地。');
    await page.getByPlaceholder('特定地区').fill('上海');
    await page.getByLabel('标签（最多5个）').fill('智能驾驶,产业协作');
    await page.getByRole('button', { name: '发布机会' }).click();
    await expect(page).toHaveURL(/\/opportunities\/[^/]+\/matches$/);
    const opportunity = await prisma.opportunity.findFirst({ where: { authorId: userAId, title: { contains: `寻找智能驾驶合作伙伴 ${suffix}` } }, orderBy: { createdAt: 'desc' } });
    expect(opportunity).toMatchObject({ status: 'PUBLISHED', authorId: userAId, city: '上海' });

    await page.goto(`/opportunities/${opportunity!.id}`);
    await expect(page.getByRole('heading', { name: `寻找智能驾驶合作伙伴 ${suffix}` })).toBeVisible();
    await page.getByRole('button', { name: '收藏' }).first().click();
    await page.goto('/collections');
    await expect(page.getByText(`寻找智能驾驶合作伙伴 ${suffix}`, { exact: true })).toBeVisible();
    await page.goto(`/opportunities/${opportunity!.id}`);
    await page.goto('/collections?tab=recent');
    await expect(page.getByText(`寻找智能驾驶合作伙伴 ${suffix}`, { exact: true })).toBeVisible();

    await page.goto('/crm');
    await page.getByRole('button', { name: '新增合作', exact: true }).first().click();
    await page.locator('.crm-dialog').getByRole('textbox').first().fill(`合作跟进 ${suffix}`);
    await page.locator('.crm-dialog').locator('input[name="estimatedAmount"]').fill('120');
    await page.locator('.crm-dialog').locator('textarea[name="nextAction"]').fill('下周确认项目范围和报价');
    await page.locator('.crm-dialog').getByRole('button', { name: '保存合作记录' }).click();
    await expect(page.getByRole('heading', { name: `合作跟进 ${suffix}`, exact: true }).first()).toBeVisible();
    await page.getByRole('button', { name: '推进至下一阶段' }).click();
    await expect(page.locator('.crm-stage').filter({ hasText: '需求确认' }).getByRole('button').filter({ hasText: `合作跟进 ${suffix}` })).toBeVisible();

    await expect.poll(async () => (await prisma.crmRecord.findFirst({ where: { ownerId: userAId, title: `合作跟进 ${suffix}` } }))?.stage, { timeout: 10_000 }).toBe('NEEDS_CONFIRMED');
    const record = await prisma.crmRecord.findFirst({ where: { ownerId: userAId, title: `合作跟进 ${suffix}` } });
    expect(record).toMatchObject({ stage: 'NEEDS_CONFIRMED', priority: false });
    await page.getByRole('button', { name: '添加跟进', exact: true }).click();
    const followUpDialog = page.getByRole('dialog', { name: '添加跟进' });
    await expect(followUpDialog).toBeVisible();
    await followUpDialog.getByLabel('跟进方式').selectOption('CALL');
    await followUpDialog.getByLabel('跟进摘要').fill(`已完成穿越测试跟进 ${suffix}`);
    await followUpDialog.getByRole('button', { name: '保存跟进' }).click();
    await expect(followUpDialog).toBeHidden();
    await page.reload();
    await expect(page.locator('.crm-detail-section').filter({ hasText: `已完成穿越测试跟进 ${suffix}` })).toBeVisible();

    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/crm');
    await page.getByRole('button', { name: `合作跟进 ${suffix}合作记录` }).click();
    await page.getByRole('button', { name: '添加跟进', exact: true }).click();
    const mobileFollowUpDialog = page.getByRole('dialog', { name: '添加跟进' });
    await mobileFollowUpDialog.getByLabel('跟进摘要').fill(`移动端穿越测试跟进 ${suffix}`);
    await mobileFollowUpDialog.getByRole('button', { name: '保存跟进' }).click();
    await expect(mobileFollowUpDialog).toBeHidden();
    await expect(page.locator('.crm-mobile-followups').getByText(`移动端穿越测试跟进 ${suffix}`, { exact: true })).toBeVisible();
  });

  await test.step('G. 核对后台资源、链接和运行时错误', async () => {
    const adminPage = await browser.newPage();
    await adminPage.goto('http://127.0.0.1:3020/');
    await adminPage.getByPlaceholder('手机号或邮箱').fill(adminPhone);
    await adminPage.getByPlaceholder('请输入管理员密码').fill(adminPassword);
    await adminPage.getByRole('button', { name: '进入运营中心' }).click();
    await expect(adminPage.getByRole('heading', { name: '运营总览' })).toBeVisible();
    for (const [route, heading] of [['/users', '用户管理'], ['/companies', '公司管理'], ['/content/dynamics', '动态管理'], ['/content/topics', '话题管理'], ['/cooperation/opportunities', '合作机会管理'], ['/cooperation/progress', '合作进度管理'], ['/projects', '项目管理'], ['/platform/ai', '大模型管理'], ['/security/roles', '角色与权限'], ['/security/audit', '审计日志'], ['/security/system', '系统健康']] as const) {
      await adminPage.goto(`http://127.0.0.1:3020${route}`);
      await expect(adminPage.getByRole('heading', { name: heading, exact: true })).toBeVisible();
      await expect(adminPage.getByText('运营中心暂时无法加载')).toBeHidden();
    }
    await adminPage.close();
    expect(runtimeErrors).toEqual([]);
  });

  await prisma.$disconnect();
});
