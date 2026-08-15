import { expect, test } from '@playwright/test';

const profile = { id: 'profile-1', name: '张明宇', identityType: 'INDIVIDUAL', jobTitle: '商务拓展总监', city: '上海', bio: '专注新能源汽车产业合作。', industryTags: ['智能驾驶', '产品管理'], company: { id: 'company-1', name: '智行科技' } };

test.describe('PC/H5 我的与职业认证', () => {
  test.beforeEach(async ({ page }) => {
    await page.route('**/api/auth/me', (route) => route.fulfill({ status: 200, json: { id: 'user-1', phone: '13990000004' } }));
    await page.route('**/api/profile/me', (route) => route.fulfill({ json: profile }));
    await page.route('**/api/profile/me/overview', (route) => route.fulfill({ json: { stats: { connections: 0, qualityConnections: 0, opportunities: 0, introductions: 0, saved: 0, recentVisits: 0, influence: 0 }, completeness: 0, topPeople: [], recentVisits: [], activities: [] } }));
    await page.route('**/api/verifications', (route) => route.fulfill({ json: [] }));
  });

  test('PC 我的主页展示资料、数据和合作入口', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 1024 });
    await page.goto('/me');
    await expect(page.getByRole('heading', { name: '我的主页' })).toBeVisible();
    await expect(page.getByRole('heading', { name: /商务拓展总监.*智行科技/ })).toBeVisible();
    await expect(page.getByText('人脉总数')).toBeVisible();
    await expect(page.getByRole('link', { name: '查看机会' })).toBeVisible();
    await expect(page.locator('.me-mobile-nav')).toBeHidden();
    await expect(page.getByRole('link', { name: '账户设置' })).toBeVisible();
    await expect(page.getByRole('link', { name: '个人信息' })).toBeVisible();
    await expect(page.getByRole('link', { name: '系统设置' })).toBeVisible();
    await expect(page.locator('[data-testid="me-stat-item"]')).toHaveCount(5);
    await page.getByRole('button', { name: /编辑资料/ }).click();
    await expect(page.getByRole('heading', { name: '编辑职业资料' })).toBeVisible();
    await expect(page.getByLabel('姓名')).toHaveValue('张明宇');
  });

  test('H5 我的页面与职业认证入口可用', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/me');
    await expect(page.getByRole('heading', { name: '我的', exact: true })).toBeVisible();
    await page.getByRole('link', { name: '职业认证' }).click();
    await expect(page.getByRole('heading', { name: '职业认证', exact: true })).toBeVisible();
    await expect(page.getByText('选择认证方式')).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth)).toBe(false);
  });
});
