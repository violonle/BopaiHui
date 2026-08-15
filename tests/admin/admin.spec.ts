import { expect, test } from '@playwright/test';

const phone = process.env.ADMIN_E2E_PHONE ?? '18605355138';
const password = process.env.ADMIN_E2E_PASSWORD ?? 'Longkou7';

test.beforeEach(async ({ page }) => {
  await page.goto('http://127.0.0.1:3020/');
  await expect(page.getByRole('heading', { name: '登录运营中心' })).toBeVisible();
  await page.getByPlaceholder('手机号或邮箱').fill(phone);
  await page.getByPlaceholder('请输入管理员密码').fill(password);
  await page.getByRole('button', { name: '进入运营中心' }).click();
  await expect(page.getByRole('heading', { name: '运营总览' })).toBeVisible();
});

test('超级管理员可登录并查看真实运营总览', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  await expect(page.getByText('平台运营中心').first()).toBeVisible();
  await expect(page.getByText('平台用户', { exact: true })).toBeVisible();
  await expect(page.getByText('用户与合作机会趋势')).toBeVisible();
  await expect(page.getByText('需要处理的事项')).toBeVisible();
  await page.screenshot({ path: '.artifacts/platform-admin-dashboard.png', fullPage: true });
});

test('核心管理域均可导航且无页面级错误', async ({ page }) => {
  const routes = [
    ['用户管理', '用户管理'], ['公司管理', '公司管理'], ['动态管理', '动态管理'],
    ['合作机会', '合作机会管理'], ['合作进度', '合作进度管理'], ['项目管理', '项目管理'],
    ['大模型管理', '大模型管理'], ['管理员', '管理员'], ['角色与权限', '角色与权限'],
    ['审计日志', '审计日志'], ['系统健康', '系统健康'],
  ] as const;
  for (const [navigation, heading] of routes) {
    await page.getByRole('link', { name: navigation, exact: true }).click();
    await expect(page.getByRole('heading', { name: heading, exact: true })).toBeVisible();
    await expect(page.getByText('运营中心暂时无法加载')).toBeHidden();
  }
  await page.screenshot({ path: '.artifacts/platform-admin-system.png', fullPage: true });
});

test('窄屏使用抽屉导航且没有横向页面溢出', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.reload();
  await expect(page.getByRole('heading', { name: '运营总览' })).toBeVisible();
  await page.locator('.mobile-menu').click();
  await expect(page.locator('.sidebar.mobile-open')).toBeVisible();
  await page.getByRole('link', { name: '项目管理', exact: true }).click();
  await expect(page.getByRole('heading', { name: '项目管理' })).toBeVisible();
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth);
  expect(overflow).toBe(false);
  await page.screenshot({ path: '.artifacts/platform-admin-mobile.png', fullPage: true });
});
