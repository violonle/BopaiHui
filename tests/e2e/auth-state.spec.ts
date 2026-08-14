import { expect, test, type Page } from '@playwright/test';

const session = { id: 'user-1', phone: '13800138000', roles: ['USER'] };
const profile = { name: '张明宇', avatarUrl: null };

async function mockSignedInSession(page: Page) {
  await page.route('**/api/auth/me', (route) => route.fulfill({ json: session }));
  await page.route('**/api/profile/me', (route) => route.fulfill({ json: profile }));
  await page.route('**/api/messages/summary', (route) => route.fulfill({ json: { totalUnread: 0, conversations: 0 } }));
}

test.describe('登录态与受限操作', () => {
  test('匿名用户只显示注册登录入口，受限操作提示登录', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 1024 });
    await page.route('**/api/auth/me', (route) => route.fulfill({ status: 401 }));
    await page.goto('/home');

    await expect(page.getByRole('link', { name: '注册 / 登录' })).toBeVisible();
    await expect(page.getByLabel('用户头像')).toBeHidden();

    await page.getByRole('link', { name: '进展' }).click();
    const dialog = page.getByRole('dialog', { name: '登录后继续探索' });
    await expect(dialog).toBeVisible();
    await expect(dialog.locator('.auth-prompt-brand')).toContainText('博派会');
    await expect(dialog.getByRole('button', { name: '登录或注册' })).toBeVisible();
  });

  test('匿名 PC 和 H5 菜单不显示消息未读提示', async ({ page }) => {
    await page.route('**/api/auth/me', (route) => route.fulfill({ status: 401 }));

    for (const width of [1440, 390]) {
      await page.setViewportSize({ width, height: 844 });
      await page.goto('/home');
      await expect(page.locator('.desktop-nav a[href="/messages"] em')).toHaveCount(0);
      await expect(page.locator('.mobile-navigation a[href="/messages"] em')).toHaveCount(0);
    }
  });

  test('匿名 H5 不显示通知未读数量，登录入口进入前台登录页', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.route('**/api/auth/me', (route) => route.fulfill({ status: 401 }));
    await page.goto('/home');
    await expect(page.locator('.mobile-notification em')).toBeHidden();

    await page.locator('.mobile-navigation a[data-requires-auth]').first().click();
    const dialog = page.getByRole('dialog', { name: '登录后继续探索' });
    await expect(dialog).toBeVisible();
    await dialog.getByRole('button', { name: '登录或注册' }).click();
    await expect(page).toHaveURL(/\/login\?returnTo=/);
    await expect(page.getByRole('heading', { name: '登录博派会' })).toBeVisible();
    await expect(page.getByRole('dialog', { name: '登录后继续探索' })).toBeHidden();
    await expect(page.locator('.auth-prompt-backdrop')).toBeHidden();
  });

  test('匿名 H5 发现与合作机会通知也不显示未读数量', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.route('**/api/auth/me', (route) => route.fulfill({ status: 401 }));
    await page.route('**/api/search**', (route) => route.fulfill({ json: { total: 0, items: [] } }));
    await page.route('**/api/opportunities?**', (route) => route.fulfill({ json: { items: [], total: 0 } }));

    await page.goto('/discover');
    await expect(page.locator('.discover-bell em')).toBeHidden();
    await page.goto('/opportunities');
    await expect(page.locator('.opportunity-mobile-notification em')).toBeHidden();
  });

  test('已登录用户显示真实用户信息，受限跳转不再弹窗', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 1024 });
    await mockSignedInSession(page);
    await page.goto('/opportunities');

    await expect(page.locator('.account-name')).toContainText('张明宇');
    await expect(page.getByRole('link', { name: '注册 / 登录' })).toBeHidden();
    await expect(page.locator('.desktop-nav a[href="/messages"] em')).toHaveCount(0);
    await page.getByRole('link', { name: '＋ 发布合作机会' }).click();
    await expect(page).toHaveURL(/\/opportunities\/new$/);
    await expect(page.getByRole('dialog', { name: '登录后继续探索' })).toBeHidden();
  });

  test('会话校验尚未返回时，已登录用户的首次受限点击仍会继续跳转', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 1024 });
    await page.route('**/api/auth/me', async (route) => {
      await new Promise((resolve) => setTimeout(resolve, 250));
      await route.fulfill({ json: session });
    });
    await page.route('**/api/profile/me', (route) => route.fulfill({ json: profile }));
    await page.goto('/opportunities');

    await page.getByRole('link', { name: '＋ 发布合作机会' }).click();
    await expect(page).toHaveURL(/\/opportunities\/new$/);
    await expect(page.getByRole('dialog', { name: '登录后继续探索' })).toBeHidden();
  });
});
