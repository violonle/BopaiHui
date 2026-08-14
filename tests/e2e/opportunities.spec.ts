import { expect, test } from '@playwright/test';

const opportunity = {
  id: 'opp-1', authorId: 'author-1', title: '寻找自动驾驶数据采集设备供应商',
  description: '我们正在研发 L4 级自动驾驶解决方案，需要高精度、稳定可靠的数据采集设备及配套服务。',
  type: 'SUPPLY', tags: ['传感器', '数据采集', '自动驾驶', '硬件设备'], targetRoles: ['产品负责人'],
  targetCompanyTypes: ['数据服务商'], city: '上海', status: 'PUBLISHED', visibility: 'PUBLIC',
  budgetMin: 500000, budgetMax: 1000000, publishedAt: '2026-08-12T06:30:00.000Z', expiresAt: '2026-12-31T15:59:59.000Z',
  author: { id: 'author-1', name: '张明宇', jobTitle: '产品负责人' }, company: { id: 'company-1', name: '智行科技', verified: true },
};

test.describe('阶段 4 合作机会', () => {
  test.beforeEach(async ({ page }) => {
    await page.route('**/api/opportunities?**', (route) => route.fulfill({ json: { items: [opportunity], total: 1 } }));
    await page.route('**/api/opportunities/opp-1/matches**', (route) => route.fulfill({ json: {
      opportunity,
      companies: [{ id: 'company-2', name: '云途科技有限公司', city: '北京', description: '专注自动驾驶数据采集与标注', tags: ['数据采集', '自动驾驶'], verified: true, score: 95, reasons: ['公司能力标签覆盖“数据采集”'] }],
      people: [{ id: 'person-1', name: '陈宇', jobTitle: '智能驾驶解决方案负责人', city: '上海', company: '云途科技有限公司', tags: ['数据采集'], score: 92, reasons: ['同在上海，便于线下协作'] }],
    } }));
    await page.route('**/api/opportunities/opp-1', (route) => route.fulfill({ json: opportunity }));
  });

  test('H5 按 P07 展示机会分类和卡片', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/opportunities');
    await expect(page.getByRole('heading', { name: '合作机会' })).toBeVisible();
    await expect(page.getByText('采购需求').first()).toBeVisible();
    await expect(page.getByRole('link', { name: '寻找自动驾驶数据采集设备供应商' })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth)).toBe(false);
    await page.screenshot({ path: '.artifacts/stage4-p07-h5.png', fullPage: true });
  });

  test('H5 提供发布合作机会入口，与 PC 使用同一发布流程', async ({ page }) => {
    await page.route('**/api/auth/me', (route) => route.fulfill({ status: 200, json: { id: 'author-1', phone: '13990000004' } }));
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/opportunities');
    const publishLink = page.locator('.opportunity-mobile-publish');
    await expect(publishLink).toHaveAttribute('href', '/opportunities/new');
    await publishLink.click();
    await expect(page).toHaveURL(/\/opportunities\/new$/);
    await expect(page.getByRole('heading', { name: '发布合作机会' })).toBeVisible();
  });

  test('PC 展示列表和选中机会详情', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 1024 });
    await page.goto('/opportunities');
    await expect(page.getByRole('link', { name: '发布合作机会' })).toBeVisible();
    await expect(page.getByRole('heading', { name: '寻找自动驾驶数据采集设备供应商' })).toBeVisible();
    await expect(page.getByText('机会详情')).toBeVisible();
    await page.screenshot({ path: '.artifacts/stage4-opportunities-pc.png', fullPage: true });
  });

  test('发布表单按 PC 高保真稿展示核心字段', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 1024 });
    await page.goto('/opportunities/new');
    await expect(page.getByRole('heading', { name: '发布合作机会' })).toBeVisible();
    await expect(page.getByLabel('机会标题 *')).toBeVisible();
    await expect(page.getByLabel('详细描述 *')).toBeVisible();
    await expect(page.getByText('AI 智能建议')).toBeVisible();
  });

  test('PC 发布成功页展示公司和联系人匹配', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 1024 });
    await page.goto('/opportunities/opp-1/matches');
    await expect(page.getByRole('heading', { name: '合作机会已发布' })).toBeVisible();
    await expect(page.getByRole('heading', { name: '云途科技有限公司' })).toBeVisible();
    await page.getByRole('button', { name: /推荐联系人/ }).click();
    await expect(page.getByRole('heading', { name: '陈宇' })).toBeVisible();
    await page.screenshot({ path: '.artifacts/stage4-matches-pc.png', fullPage: true });
  });

  test('移动端详情页展示机会内容和联系入口', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/opportunities/opp-1');
    await expect(page.getByRole('heading', { name: '合作机会详情' })).toBeVisible();
    await expect(page.getByRole('heading', { name: '寻找自动驾驶数据采集设备供应商' }).first()).toBeVisible();
    await expect(page.getByRole('button', { name: '发起沟通' }).first()).toBeVisible();
  });

  test('H5 机会列表、详情和发布页使用统一的视口宽度', async ({ page }) => {
    test.setTimeout(90_000);
    for (const width of [390, 430, 768]) {
      await page.setViewportSize({ width, height: 844 });

      await page.goto('/opportunities');
      const listWidth = await page.locator('.app-content').evaluate((element) => {
        const rect = element.getBoundingClientRect();
        return { left: rect.left, width: rect.width };
      });
      expect(listWidth.left).toBe(0);
      expect(listWidth.width).toBe(width);

      await page.goto('/opportunities/opp-1');
      const detailWidth = await page.locator('.opportunity-full').evaluate((element) => {
        const rect = element.getBoundingClientRect();
        return { left: rect.left, width: rect.width };
      });
      expect(detailWidth).toEqual(listWidth);

      await page.goto('/opportunities/new');
      const publishWidth = await page.locator('.publish-opportunity').evaluate((element) => {
        const rect = element.getBoundingClientRect();
        return { left: rect.left, width: rect.width };
      });
      expect(publishWidth).toEqual(listWidth);
    }
  });

  for (const width of [768, 1920]) {
    test(`${width}px 无横向溢出`, async ({ page }) => {
      await page.setViewportSize({ width, height: 1024 });
      await page.goto('/opportunities');
      expect(await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth)).toBe(false);
    });
  }
});
