import { expect, test } from '@playwright/test';

test.describe('动态真实数据链路', () => {
  test('未登录点击发布动态弹出登录提示', async ({ page }) => {
    await page.route('**/api/auth/me', (route) => route.fulfill({ status: 401, json: { message: 'Unauthorized' } }));
    await page.route('**/api/dynamics**', (route) => route.fulfill({ status: 200, json: { items: [] } }));
    await page.route('**/api/topics', (route) => route.fulfill({ status: 200, json: { items: [] } }));
    await page.setViewportSize({ width: 1440, height: 1024 });
    await page.goto('/dynamics');
    await page.getByRole('button', { name: '发布动态' }).click();
    await expect(page.getByRole('dialog')).toContainText('浏览公开内容无需登录');
  });

  test('已登录发布动态后立即出现在真实列表', async ({ page }) => {
    let items: Array<Record<string, string>> = [];
    await page.route('**/api/auth/me', (route) => route.fulfill({ status: 200, json: { id: 'user-1', phone: '13990000004' } }));
    await page.route('**/api/dynamics**', async (route) => {
      if (route.request().method() === 'POST') {
        const item = { id: 'dynamic-1', type: 'TEXT', title: '张明宇', subtitle: '智能驾驶研发负责人', label: '个人动态', content: '分享一条新的行业观察。', authorId: 'user-1', actionUrl: '/people/user-1' };
        items = [item];
        await route.fulfill({ status: 201, json: item });
      } else await route.fulfill({ status: 200, json: { items } });
    });
    await page.setViewportSize({ width: 1440, height: 1024 });
    await page.goto('/dynamics');
    await page.getByRole('button', { name: '发布动态' }).click();
    await page.getByRole('textbox', { name: '动态内容' }).fill('分享一条新的行业观察。');
    await page.getByRole('button', { name: '发布', exact: true }).click();
    await expect(page.getByText('分享一条新的行业观察。')).toBeVisible();
  });

  test('已登录用户可选择并创建行业话题', async ({ page }) => {
    await page.route('**/api/auth/me', (route) => route.fulfill({ status: 200, json: { id: 'user-1', phone: '13990000004' } }));
    await page.route('**/api/dynamics**', (route) => route.fulfill({ status: 200, json: { items: [] } }));
    await page.route('**/api/topics', async (route) => {
      if (route.request().method() === 'POST') await route.fulfill({ status: 201, json: { id: 'topic-1', slug: 'topic-1', title: '车端大模型落地', type: '行业讨论', description: '讨论数据闭环', tags: ['大模型'] } });
      else await route.fulfill({ status: 200, json: { items: [] } });
    });
    await page.setViewportSize({ width: 1440, height: 1024 });
    await page.goto('/dynamics');
    await page.getByRole('button', { name: '发布动态' }).click();
    await page.locator('.dynamics-publish-types').getByRole('button', { name: '行业话题' }).click();
    await page.getByRole('textbox', { name: '话题标题' }).fill('车端大模型落地');
    await page.getByRole('textbox', { name: '话题描述' }).fill('讨论数据闭环');
    await page.getByRole('button', { name: '发布', exact: true }).click();
    await expect(page.locator('.dynamics-page > nav').getByRole('button', { name: '行业话题' })).toHaveClass(/active/);
  });

  test('H5 与 PC 均提供发布动态入口和三类发布选择', async ({ page }) => {
    await page.route('**/api/auth/me', (route) => route.fulfill({ status: 200, json: { id: 'user-1', phone: '13990000004' } }));
    await page.route('**/api/dynamics**', (route) => route.fulfill({ status: 200, json: { items: [] } }));
    await page.route('**/api/topics', (route) => route.fulfill({ status: 200, json: { items: [] } }));
    for (const width of [1440, 390]) {
      await page.setViewportSize({ width, height: 844 });
      await page.goto('/dynamics');
      await page.getByRole('button', { name: '发布动态' }).click();
      await expect(page.locator('.dynamics-publish-types')).toContainText('个人动态');
      await expect(page.locator('.dynamics-publish-types')).toContainText('行业话题');
      await expect(page.locator('.dynamics-publish-types')).toContainText('合作发布');
    }
  });
});
