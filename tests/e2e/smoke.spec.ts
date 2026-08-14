import { expect, test } from '@playwright/test';

test('博派会首页可访问', async ({ page }) => {
  await page.goto('/');
  await expect(page).toHaveURL(/\/home$/);
  await expect(page.getByRole('navigation', { name: '主导航' })).toBeVisible();
});

test('全局标题、PC footer 和品牌 Logo 统一', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1024 });
  await page.goto('/home');
  await expect(page).toHaveTitle('博派会 · 新能源汽车产业职业协作平台');
  await expect(page.locator('.desktop-site-footer')).toBeVisible();
  await expect(page.locator('.desktop-site-footer__brand')).toContainText('博派会');
  await expect(page.locator('.desktop-sidebar .brand small')).toHaveText('专注汽车行业交流协作');
  await expect(page.locator('.desktop-site-footer__brand img')).toHaveAttribute('src', '/logo-footer-gray.png');
  await expect(page.locator('.desktop-site-footer__brand img')).toHaveJSProperty('naturalWidth', 578);
  await expect(page.locator('.desktop-site-footer__brand')).toContainText('连接汽车产业，发现可信合作');
  await expect(page.locator('.desktop-site-footer__content')).toContainText('© 2026 博派会 · 新能源汽车行业社交与协作平台');
  await expect(page.locator('.desktop-site-footer__brand img')).toHaveCSS('border-radius', '0px');
  await expect(page.locator('.desktop-site-footer__brand img')).toHaveCSS('box-shadow', 'none');
  await expect(page.locator('.desktop-site-footer__brand img')).toHaveCSS('object-fit', 'contain');
  await expect(page.locator('.auth-entry')).toHaveCSS('font-weight', '400');
  await expect(page.locator('.auth-entry')).toHaveCSS('border-radius', '8px');
  await expect(page.locator('.auth-entry')).toHaveCSS('border-color', 'rgba(0, 0, 0, 0)');
  await expect(page.locator('.auth-entry')).toHaveJSProperty('textContent', '注册 / 登录');
  await expect(page.locator('.auth-entry')).toHaveCSS('display', 'flex');
  expect(await page.locator('.auth-entry').evaluate((element) => getComputedStyle(element, '::after').content)).toBe('none');

  await page.goto('/login');
  await expect(page.locator('.login-topbar-mark')).toHaveCSS('border-radius', '0px');
  await expect(page.locator('.login-topbar-mark')).toHaveCSS('box-shadow', 'none');

  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/home');
  await expect(page.locator('.desktop-site-footer')).toBeHidden();
});

test.describe('应用壳层', () => {
  test('PC 快捷入口找人进入人物搜索', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 1024 });
    await page.goto('/home');
    const quickLinks = page.locator('.quick-links');
    await expect(
      quickLinks.getByRole('link', { name: '找人' }),
    ).toHaveAttribute('href', '/discover?type=PEOPLE');
    await quickLinks.getByRole('link', { name: '找人' }).click();
    await expect(page).toHaveURL(/\/discover\?type=PEOPLE$/);
    await expect(
      page.getByRole('button', { name: '人物', exact: true }),
    ).toHaveClass(/active/);
  });

  test('PC 展示左侧导航和顶部工具栏', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 1024 });
    await page.goto('/home');
    await expect(
      page.getByRole('navigation', { name: '主导航' }),
    ).toBeVisible();
    await expect(
      page.getByPlaceholder('搜索人脉、公司、需求、项目、文章等...'),
    ).toBeVisible();
    await expect(
      page.getByRole('navigation', { name: '移动端导航' }),
    ).toBeHidden();
  });

  test('PC 全局搜索回车进入带关键词的发现页', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 1024 });
    await page.goto('/home');
    const search = page.getByRole('textbox', { name: '全局搜索' });
    await search.fill('车载芯片');
    await search.press('Enter');
    await expect(page).toHaveURL(/\/discover\?q=%E8%BD%A6%E8%BD%BD%E8%8A%AF%E7%89%87$/);
    await expect(page.getByPlaceholder(/搜索人、公司/)).toHaveValue('车载芯片');
  });

  test('H5 首页搜索入口进入发现页', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/home');
    await page.locator('.mobile-header button[aria-label="搜索"]').click();
    await expect(page).toHaveURL(/\/discover$/);
  });

  test('PC 主菜单按统一信息架构展示并可进入广场', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 1024 });
    await page.goto('/home');
    const mainNav = page.getByRole('navigation', { name: '主导航' });
    await expect(mainNav.getByRole('link')).toHaveText([
      '首页',
      '发现',
      '广场',
      '合作',
      '人脉',
      '项目',
      '进展',
      '消息',
      '收藏',
      '最近',
    ]);
    await expect(mainNav.getByRole('link', { name: '广场' })).toHaveAttribute('href', '/dynamics');
    await expect(mainNav.getByRole('link', { name: '合作' })).toHaveAttribute('href', '/opportunities');
    await expect(mainNav.getByRole('link', { name: '人脉' })).toHaveAttribute('href', '/discover?type=PEOPLE');
    await expect(mainNav.getByRole('link', { name: '项目' })).toHaveAttribute('href', '/discover?type=PROJECTS');
    await expect(mainNav.getByRole('link', { name: '进展' })).toHaveAttribute('href', '/crm');
    await expect(mainNav.getByRole('link', { name: '消息' })).toHaveAttribute('href', '/messages');
    await mainNav.getByRole('link', { name: '人脉' }).click();
    await expect(page).toHaveURL(/\/discover\?type=PEOPLE$/);
    await expect(page.getByRole('navigation', { name: '主导航' }).getByRole('link', { name: '人脉' })).toHaveClass(/is-active/);
    await page.getByRole('navigation', { name: '主导航' }).getByRole('link', { name: '项目' }).click();
    await expect(page).toHaveURL(/\/discover\?type=PROJECTS$/);
    await expect(page.getByRole('navigation', { name: '主导航' }).getByRole('link', { name: '项目' })).toHaveClass(/is-active/);
    await page.getByRole('navigation', { name: '主导航' }).getByRole('link', { name: '广场' }).click();
    await expect(page).toHaveURL(/\/dynamics$/);
    await expect(page.getByRole('heading', { name: '话题 & 动态' })).toBeVisible();
  });

  test('PC 快捷入口和收藏/最近访问入口均可跳转', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 1024 });
    await page.goto('/home');
    const quickLinks = page.locator('.quick-links');
    await expect(quickLinks.getByRole('link', { name: '找项目' })).toHaveAttribute('href', '/discover?type=PROJECTS');
    await expect(page.getByRole('link', { name: '收藏' })).toHaveAttribute('href', '/collections');
    await expect(page.getByRole('link', { name: '最近' })).toHaveAttribute('href', '/collections?tab=recent');
  });

  test('H5 消息与合作机会底部导航的我的入口均进入个人页', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/messages');
    await expect(page.locator('.messages-mobile-nav a[href="/me"]')).toBeVisible();
    await page.goto('/opportunities');
    await expect(page.locator('.opportunity-mobile-nav').getByRole('link', { name: /我的/ })).toHaveAttribute('href', '/me');
  });

  test('H5 展示底部导航且没有横向溢出', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/home');
    await expect(
      page.getByRole('navigation', { name: '移动端导航' }),
    ).toBeVisible();
    await expect(page.getByRole('navigation', { name: '主导航' })).toBeHidden();
    const overflow = await page.evaluate(
      () =>
        document.documentElement.scrollWidth >
        document.documentElement.clientWidth,
    );
    expect(overflow).toBe(false);
  });

  for (const viewport of [
    { width: 768, height: 1024 },
    { width: 1440, height: 1024 },
    { width: 1920, height: 1080 },
  ]) {
    test(`${viewport.width}px 视口没有横向溢出`, async ({ page }) => {
      await page.setViewportSize(viewport);
      await page.goto('/home');
      const overflow = await page.evaluate(
        () =>
          document.documentElement.scrollWidth >
          document.documentElement.clientWidth,
      );
      expect(overflow).toBe(false);
    });
  }
});

test('H5 登录页保留手机号验证码入口', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/login');
  await expect(page.getByRole('heading', { name: '登录博派会' })).toBeVisible();
  await expect(page.getByLabel('账号')).toBeVisible();
  await expect(page.locator('input[aria-label="密码"]')).toBeVisible();
  await page.locator('.login-inline-link').click();
  await expect(page.getByLabel('验证码')).toBeVisible();
});

test('PC/H5 登录页提供邮箱登录注册入口', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.route('**/auth/request-identifier-code', (route) => route.fulfill({ status: 201, json: { expiresAt: new Date(Date.now() + 300000).toISOString(), retryAfterSeconds: 60 } }));
  await page.route('**/auth/register-identifier', (route) => route.fulfill({ status: 201, json: { accessTokenExpiresAt: new Date(Date.now() + 900000).toISOString(), refreshTokenExpiresAt: new Date(Date.now() + 2592000000).toISOString(), user: { id: 'email-user', phone: 'email:tester@example.com', email: 'tester@example.com', roles: ['USER'] }, needsAccountSetup: true } }));
  await page.goto('/login');
  await page.getByRole('button', { name: '还没有账号？请先注册' }).click();
  await expect(page).toHaveURL(/\/register$/);
  await expect(page.getByLabel('账号')).toBeVisible();
  await page.getByLabel('账号').fill('tester@example.com');
  await page.getByRole('button', { name: '获取验证码' }).click();
  await expect(page.getByRole('status')).toHaveText('验证码已发送');
  await page.getByLabel('验证码').fill('123456');
  await page.getByRole('button', { name: '注册', exact: true }).click();
  await expect(page).toHaveURL(/\/onboarding\/account$/);
});

test('验证码登录是独立页面且统一支持手机号或邮箱输入', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/login/code');
  await expect(page.getByRole('heading', { name: '验证码登录' })).toBeVisible();
  await expect(page.getByLabel('账号')).toHaveAttribute('placeholder', '请输入手机号或邮箱');
  await expect(page.getByRole('tablist')).toBeHidden();
});
