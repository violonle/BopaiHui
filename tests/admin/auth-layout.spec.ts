import { expect, test } from '@playwright/test';

test('后台登录页使用单一整体登录画布', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto('/');

  await expect(page.getByRole('heading', { name: '登录运营中心' })).toBeVisible();
  await expect(page.locator('.auth-shell')).toBeVisible();
  await expect(page.locator('.auth-brand-panel')).toHaveCount(0);
  await expect(page.locator('.auth-form-panel')).toHaveCount(0);
  await expect(page.locator('.auth-shell')).toHaveCSS('display', 'flex');
  await expect(page.locator('.auth-shell')).toHaveCSS('border-radius', '0px');
  await expect(page.locator('.auth-shell')).toHaveCSS('box-shadow', 'none');
  expect((await page.locator('.auth-shell').boundingBox())?.width).toBeGreaterThan(900);
  expect((await page.locator('.auth-form-wrap').boundingBox())?.width).toBeLessThan(700);
  const submitBox = await page.locator('.auth-submit').boundingBox();
  const capabilitiesBox = await page.locator('.auth-capabilities').boundingBox();
  expect(capabilitiesBox?.width).toBeCloseTo(submitBox?.width ?? 0, 0);
  expect(Math.abs((capabilitiesBox?.x ?? 0) - (submitBox?.x ?? 0))).toBeLessThan(1);
  expect(await page.locator('.auth-page').evaluate((element) => getComputedStyle(element).backgroundImage)).toContain('radial-gradient');
  const fields = page.locator('.auth-form-wrap form > label');
  const identifierBox = await fields.nth(0).boundingBox();
  const passwordBox = await fields.nth(1).boundingBox();
  expect(identifierBox?.y).toBeLessThan(passwordBox?.y ?? Number.POSITIVE_INFINITY);
  await expect(page.locator('.auth-shell')).toContainText('平台运营中心');
  await expect(page.locator('.auth-shell')).toContainText('登录行为与管理操作将记录到安全审计日志');

  await page.setViewportSize({ width: 390, height: 844 });
  await page.reload();
  await expect(page.locator('.auth-shell')).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth)).toBe(false);
});
