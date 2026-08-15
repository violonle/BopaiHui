import { expect, test } from '@playwright/test';

test.describe('最近访问真实数据链路', () => {
  test('已登录最近访问页展示 API 数据并可删除', async ({ page }) => {
    const item = { id: 'visit-1', targetType: 'PERSON', targetId: 'person-1', title: '张明宇', description: '智能驾驶研发负责人', meta: '上海', tags: ['自动驾驶'], visitedAt: '2026-08-13T02:30:00.000Z' };
    await page.route('**/api/auth/me', (route) => route.fulfill({ status: 200, json: { id: 'user-1', phone: '13990000004' } }));
    await page.route('**/api/saved-items', (route) => route.fulfill({ status: 200, json: { items: [] } }));
    await page.route('**/api/recent-visits', (route) => route.fulfill({ status: 200, json: { items: [item] } }));
    await page.route('**/api/recent-visits/PERSON/person-1', (route) => route.fulfill({ status: 200, json: { count: 1 } }));
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/collections?tab=recent');
    await expect(page.getByRole('heading', { name: '最近访问（1）' })).toBeVisible();
    await expect(page.getByRole('link', { name: /张明宇/ })).toBeVisible();
    await page.getByRole('button', { name: '删除访问记录张明宇' }).click();
    await expect(page.getByText('暂无最近访问记录')).toBeVisible();
  });

  test('详情页匿名浏览不会阻断页面', async ({ page }) => {
    await page.route('**/api/auth/me', (route) => route.fulfill({ status: 401, json: { message: 'Unauthorized' } }));
    await page.route('**/api/recent-visits', (route) => route.fulfill({ status: 401, json: { message: 'Unauthorized' } }));
    await page.route('**/api/profiles/person-1', (route) => route.fulfill({ status: 200, json: { id: 'person-1', name: '张明宇', jobTitle: '智能驾驶研发负责人', city: '上海', tags: [], experiences: [], commonConnectionsCount: 0, connectionStatus: 'NONE' } }));
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/people/person-1');
    await expect(page.getByRole('heading', { name: '张明宇' })).toBeVisible();
  });
});
