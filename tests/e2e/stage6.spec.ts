import { expect, test } from '@playwright/test';

const privacy = { profileVisibility: 'PUBLIC', contactVisibility: 'CONNECTIONS', currentCompanyVisibility: 'PUBLIC', historyCompanyVisibility: 'REGISTERED', jobSeekingVisibility: 'SELF', opportunityVisibility: 'CONNECTIONS', visitHistoryVisibility: 'SELF', hideOnlineStatus: false, hideVisitHistory: true, searchable: true, allowDataExport: true };

test.describe('阶段 6 认证、隐私与运营后台', () => {
  test.beforeEach(async ({ page }) => {
    await page.route('**/api/verifications', (route) => route.fulfill({ json: [] }));
    await page.route('**/api/privacy/me', async (route) => route.fulfill({ json: privacy }));
    await page.route('**/api/admin/roles', (route) => route.fulfill({ json: { roles: [{ key: 'ADMIN', permissions: ['ROLE_MANAGE', 'USER_MANAGE', 'AUDIT_READ'] }, { key: 'OPERATOR', permissions: ['USER_READ', 'VERIFICATION_REVIEW', 'MODERATION_REVIEW'] }, { key: 'USER', permissions: [] }] } }));
    await page.route('**/api/admin/audit-logs**', (route) => route.fulfill({ json: { items: [{ id: 'a1', action: 'ROLE_PERMISSIONS_UPDATED', actorId: 'admin', resourceId: 'OPERATOR', createdAt: '2026-08-12T14:30:00.000Z' }] } }));
    await page.route('**/api/admin/users', (route) => route.fulfill({ json: { items: [{ id: 'u1', name: '张明宇', jobTitle: '产品负责人', city: '北京', company: '云途科技', roles: ['ADMIN'] }, { id: 'u2', name: '李想', jobTitle: '产品经理', city: '上海', company: '云途科技', roles: ['OPERATOR'] }] } }));
    await page.route('**/api/admin/overview', (route) => route.fulfill({ json: { users: 32, companies: 12, tags: 48, opportunities: 23, verifications: 3, reports: 2 } }));
    await page.route('**/api/admin/invitations', (route) => route.fulfill({ json: { items: [{ id: 'i1', code: 'BOPAI2026', source: '行业闭门会', maxUses: 50, uses: 32, expiresAt: '2026-08-19T00:00:00.000Z' }] } }));
  });

  test('PC 职业认证严格展示权益对比、认证类型与进度', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 1024 });
    await page.goto('/settings/verification');
    await expect(page.getByRole('heading', { name: '职业认证', exact: true })).toBeVisible();
    await expect(page.getByRole('heading', { name: '认证等级与权益' })).toBeVisible();
    await expect(page.getByText('个人认证所需材料')).toBeVisible();
    await page.screenshot({ path: '.artifacts/stage6-verification-pc.png', fullPage: true });
  });

  test('PC 隐私设置严格展示资料可见范围与高级选项', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 1024 });
    await page.goto('/settings/privacy');
    await expect(page.getByRole('heading', { name: '隐私与权限设置' })).toBeVisible();
    await expect(page.getByRole('heading', { name: '资料可见范围设置' })).toBeVisible();
    await expect(page.locator('.privacy-layout').getByText('隐藏访问记录')).toBeVisible();
    await page.screenshot({ path: '.artifacts/stage6-privacy-pc.png', fullPage: true });
  });

  test('PC 角色权限严格展示角色列表、矩阵和变更日志', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 1024 });
    await page.goto('/admin/roles');
    await expect(page.getByRole('heading', { name: '角色权限' })).toBeVisible();
    await expect(page.getByRole('heading', { name: '权限配置' })).toBeVisible();
    await expect(page.getByText('权限变更日志')).toBeVisible();
    await page.screenshot({ path: '.artifacts/stage6-roles-pc.png', fullPage: true });
  });

  test('PC 团队成员展示概览、成员表格和邀请归因', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 1024 });
    await page.goto('/admin/users');
    await expect(page.getByRole('heading', { name: '团队成员' })).toBeVisible();
    await expect(page.getByText('团队总数')).toBeVisible();
    await expect(page.getByText('BOPAI2026')).toBeVisible();
    await page.screenshot({ path: '.artifacts/stage6-users-pc.png', fullPage: true });
  });

  test('H5 认证与隐私页面保持可用，运营后台页面保持冻结', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    for (const path of ['/admin/roles', '/admin/users', '/report/USER/u1']) {
      await page.goto(path);
      await expect(page.locator('.stage6-mobile-freeze, .stage6-freeze-always').filter({ hasText: /移动端.*设计已冻结|举报页面设计已冻结/ })).toBeVisible();
      expect(await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth)).toBe(false);
    }
    for (const path of ['/settings/verification', '/settings/privacy']) {
      await page.goto(path);
      await expect(page.locator(path.includes('verification') ? '.verification-mobile' : '.privacy-mobile')).toBeVisible();
      expect(await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth)).toBe(false);
    }
  });

  test('运营对象页不返回 404，已实现页面可用，其余页面保持设计冻结', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 1024 });
    await page.goto('/admin/verifications');
    await expect(page.getByRole('heading', { name: '企业认证审核', exact: true })).toBeVisible();
    for (const path of ['/admin/reports', '/admin/companies', '/admin/tags', '/admin/opportunities', '/admin/invitations']) {
      await page.goto(path);
      await expect(page.getByText(/页面设计已冻结/)).toBeVisible();
    }
  });

  for (const width of [768, 1920]) {
    test(`${width}px 阶段 6 页面无横向溢出`, async ({ page }) => {
      await page.setViewportSize({ width, height: 1024 });
      for (const path of ['/settings/verification', '/settings/privacy', '/admin/roles', '/admin/users']) {
        await page.goto(path);
        expect(await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth)).toBe(false);
      }
    });
  }
});
