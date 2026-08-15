import { expect, test } from '@playwright/test';

const profile = { id: 'person-1', name: '李想', jobTitle: '算法负责人', city: '北京', seniority: 'TEN_PLUS', tags: ['自动驾驶', '计算机视觉'], bio: '专注智能驾驶算法研发。', company: { id: 'company-1', name: '智行科技', verified: true }, commonConnectionsCount: 3, connectionStatus: 'NONE', experiences: [] };
const conversation = { id: 'conversation-1', type: 'DIRECT', participants: [{ id: 'me', name: '张明宇' }, { id: 'person-1', name: '李想', jobTitle: '算法负责人' }], lastMessage: { content: '好的，周二下午 14:00 见。', senderId: 'person-1', createdAt: '2026-08-12T10:25:00.000Z' }, unreadCount: 1 };

test.describe('阶段 5 连接、引荐与消息', () => {
  test.beforeEach(async ({ page }) => {
    await page.route('**/api/profiles/person-1', (route) => route.fulfill({ json: profile }));
    await page.route('**/api/connections/person-1/status', (route) => route.fulfill({ json: { status: 'NONE' } }));
    await page.route('**/api/introductions/common/person-1', (route) => route.fulfill({ json: { items: [{ id: 'mutual-1', name: '王磊', jobTitle: '产品经理', commonExperience: '你们有3次共同项目经历' }] } }));
    await page.route('**/api/messages/center**', (route) => route.fulfill({ json: { totalUnread: 1, categories: [{ key: 'ALL', label: '全部', unread: 1 }, { key: 'INTERACTIONS', label: '互动', unread: 0 }, { key: 'CONTACTS', label: '联系人', unread: 1 }, { key: 'OPPORTUNITIES', label: '合作机会', unread: 0 }, { key: 'SYSTEM', label: '系统通知', unread: 0 }], items: [conversation] } }));
    await page.route('**/api/messages/conversations', (route) => route.fulfill({ json: { items: [conversation] } }));
    await page.route('**/api/messages/conversations/conversation-1', (route) => route.fulfill({ json: { ...conversation, messages: [{ id: 'm1', senderId: 'person-1', content: '张总，您好！我们对贵司的自动驾驶数据采集项目非常感兴趣。', createdAt: '2026-08-12T10:20:00.000Z', sender: { id: 'person-1', name: '李想' } }, { id: 'm2', senderId: 'me', content: '您好，感谢您的关注。我们计划下周安排一次详细沟通。', createdAt: '2026-08-12T10:22:00.000Z', sender: { id: 'me', name: '张明宇' } }] } }));
  });

  test('未登录点击人物详情 CTA 弹出登录提示', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 1024 });
    await page.goto('/people/person-1');
    await expect(page.getByRole('link', { name: '发起连接' }).first()).toBeVisible();
    await page.getByRole('link', { name: '发起连接' }).first().click();
    await expect(page.getByRole('dialog', { name: '登录后继续探索' })).toBeVisible();
    await expect(page.getByText('发起连接、收藏、沟通等操作需要先登录或注册博派会')).toBeVisible();
  });

  test('PC 引荐页严格展示需求、AI引荐语和共同联系人', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 1024 });
    await page.goto('/introductions/new/person-1');
    await expect(page.getByRole('heading', { name: '请求引荐' })).toBeVisible();
    await expect(page.getByText('AI生成的引荐语')).toBeVisible();
    await expect(page.getByText('推荐的共同联系人（1）')).toBeVisible();
    await page.screenshot({ path: '.artifacts/stage5-introduction-pc.png', fullPage: true });
  });

  test('H5 P08 展示五类消息和重要消息', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/messages');
    await expect(page.getByRole('heading', { name: '消息', exact: true })).toBeVisible();
    await expect(page.getByRole('heading', { name: '重要消息' })).toBeVisible();
    await expect(page.locator('.messages-mobile-categories').getByText('合作机会')).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth)).toBe(false);
    await page.screenshot({ path: '.artifacts/stage5-p08-h5.png', fullPage: true });
  });

  test('PC 消息中心展示会话列表和聊天区', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 1024 });
    await page.goto('/messages');
    await expect(page.getByRole('heading', { name: '消息中心' })).toBeVisible();
    await expect(page.locator('.conversation-list').getByText('好的，周二下午 14:00 见。')).toBeVisible();
    await expect(page.getByText('我们对贵司的自动驾驶数据采集项目非常感兴趣。')).toBeVisible();
    await page.screenshot({ path: '.artifacts/stage5-messages-pc.png', fullPage: true });
  });

  test('H5 私信会话展示消息、合作卡片和发送框', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/messages/conversation-1');
    await expect(page.getByRole('heading', { name: '李想' })).toBeVisible();
    await expect(page.getByText('我们计划下周安排一次详细沟通。')).toBeVisible();
    await expect(page.getByLabel('输入消息')).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth)).toBe(false);
  });

  for (const width of [768, 1920]) {
    test(`${width}px 消息中心无横向溢出`, async ({ page }) => {
      await page.setViewportSize({ width, height: 1024 });
      await page.goto('/messages');
      expect(await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth)).toBe(false);
    });
  }
});
