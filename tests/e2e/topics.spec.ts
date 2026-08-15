import { expect, test } from '@playwright/test';

const topic = {
  slug: 'autonomous-driving',
  title: '自动驾驶技术发展趋势',
  type: '行业讨论',
  description: '围绕自动驾驶、大模型、人工智能与传感器融合，发现可以合作的人和机会。',
  tags: ['自动驾驶', '人工智能'],
  replyCount: 1,
  actions: [{ label: '寻找相关人才', actionUrl: '/discover?q=自动驾驶' }, { label: '查看合作机会', actionUrl: '/opportunities?query=自动驾驶' }],
  replies: [{ id: 'reply-1', authorId: 'user-1', name: '张明宇', jobTitle: '商务拓展总监', content: '数据闭环是行业落地的关键。', createdAt: new Date().toISOString() }],
};

test.describe('行业话题真实数据链路', () => {
  test('匿名可浏览话题列表和详情，回复操作弹出登录提示', async ({ page }) => {
    await page.route('**/api/auth/me', (route) => route.fulfill({ status: 401, json: { message: 'Unauthorized' } }));
    await page.route('**/api/topics', (route) => route.fulfill({ status: 200, json: { items: [{ ...topic, actionUrl: '/topics/autonomous-driving' }] } }));
    await page.route('**/api/topics/autonomous-driving', (route) => route.fulfill({ status: 200, json: topic }));
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/topics');
    await expect(page.getByRole('link', { name: /自动驾驶技术发展趋势/ })).toBeVisible();
    await page.getByRole('link', { name: /自动驾驶技术发展趋势/ }).click();
    await expect(page.getByRole('heading', { name: topic.title })).toBeVisible();
    await page.getByRole('textbox', { name: '回复内容' }).fill('匿名回复');
    await page.getByRole('button', { name: '发布回复' }).click();
    await expect(page.getByRole('dialog')).toContainText('浏览公开内容无需登录');
  });

  test('已登录用户发布回复后立即出现在详情列表', async ({ page }) => {
    await page.route('**/api/auth/me', (route) => route.fulfill({ status: 200, json: { id: 'user-1', phone: '13990000004' } }));
    await page.route('**/api/topics/autonomous-driving', (route) => route.fulfill({ status: 200, json: topic }));
    await page.route('**/api/topics/autonomous-driving/replies', async (route) => route.fulfill({ status: 201, json: { ...topic.replies[0], id: 'reply-2', content: '补充一个工程化验证视角。' } }));
    await page.setViewportSize({ width: 1440, height: 1024 });
    await page.goto('/topics/autonomous-driving');
    await page.getByRole('textbox', { name: '回复内容' }).fill('补充一个工程化验证视角。');
    await page.getByRole('button', { name: '发布回复' }).click();
    await expect(page.getByText('补充一个工程化验证视角。')).toBeVisible();
  });
});
