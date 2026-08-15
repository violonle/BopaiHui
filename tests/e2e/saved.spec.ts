import { expect, test } from '@playwright/test';

test.describe('收藏真实数据链路', () => {
  test('未登录收藏页提示登录，仍可继续浏览', async ({ page }) => {
    await page.route('**/api/saved-items', (route) => route.fulfill({ status: 401, json: { message: 'Unauthorized' } }));
    await page.route('**/api/auth/me', (route) => route.fulfill({ status: 401, json: { message: 'Unauthorized' } }));
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/collections');
    await expect(page.getByRole('heading', { name: '登录后查看我的收藏' })).toBeVisible();
    await page.getByRole('button', { name: '登录 / 注册' }).click();
    await expect(page.getByRole('dialog')).toContainText('浏览公开内容无需登录');
    await page.getByRole('button', { name: '暂不登录' }).click();
    await expect(page.getByRole('dialog')).toBeHidden();
  });

  test('已登录收藏页展示 API 数据并可取消收藏', async ({ page }) => {
    const item = { id: 'saved-1', targetType: 'COMPANY', targetId: 'company-1', title: '云途科技', description: '高精度感知解决方案提供商', meta: 'D轮 · 500-1000人 · 北京', tags: ['4D毫米波雷达'], createdAt: '2026-08-13T02:30:00.000Z' };
    await page.route('**/api/auth/me', (route) => route.fulfill({ status: 200, json: { id: 'user-1', phone: '13990000004' } }));
    await page.route('**/api/saved-items', (route) => route.fulfill({ status: 200, json: { items: [item] } }));
    await page.route('**/api/saved-items/COMPANY/company-1', (route) => route.fulfill({ status: 200, json: { count: 1 } }));
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/collections');
    await expect(page.getByRole('heading', { name: '云途科技' })).toBeVisible();
    await expect(page.getByText('收藏（1）')).toBeVisible();
    await page.getByRole('button', { name: '取消收藏云途科技' }).click();
    await expect(page.getByText('暂无收藏内容')).toBeVisible();
  });

  test('PC 收藏页使用桌面布局且不显示移动端导航', async ({ page }) => {
    const item = { id: 'saved-1', targetType: 'COMPANY', targetId: 'company-1', title: '云途科技', description: '高精度感知解决方案提供商', meta: 'D轮 · 500-1000人 · 北京', tags: ['4D毫米波雷达'], createdAt: '2026-08-13T02:30:00.000Z' };
    await page.route('**/api/auth/me', (route) => route.fulfill({ status: 200, json: { id: 'user-1', phone: '13990000004' } }));
    await page.route('**/api/saved-items', (route) => route.fulfill({ status: 200, json: { items: [item] } }));
    await page.setViewportSize({ width: 1440, height: 1024 });
    await page.goto('/collections');
    await expect(page.locator('.collections-mobile-nav')).toBeHidden();
    await expect(page.getByRole('heading', { name: '我的收藏' })).toBeVisible();
    await expect(page.locator('[data-testid="collection-card"]')).toHaveCount(1);
  });
});
