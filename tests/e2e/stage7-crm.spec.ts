import { expect, test } from '@playwright/test';

const record = { id: 'crm-1', title: 'SaaS产品合作', stage: 'INITIAL_CONTACT', estimatedAmount: 3000000, priority: true, nextAction: '准备案例和报价', company: { id: 'c1', name: '云途科技' }, contact: { id: 'p1', name: '李想' } };

test.describe('阶段 7 PC/H5 合作进展 CRM', () => {
  test.beforeEach(async ({ page }) => {
    await page.route('**/api/crm/records', (route) => route.fulfill({ json: { items: [record] } }));
    await page.route('**/api/crm/records/crm-1', async (route) => {
      if (route.request().method() === 'PATCH') return route.fulfill({ json: { ...record, stage: 'NEEDS_CONFIRMED' } });
      return route.fulfill({ json: { ...record, followUps: [{ id: 'f1', type: 'NOTE', summary: '已完成首次需求沟通' }] } });
    });
  });

  test('PC 展示看板、详情、备注、下一步行动并推进阶段', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 1024 });
    await page.goto('/crm');
    await expect(page.getByRole('heading', { name: '合作进展', exact: true })).toBeVisible();
    await expect(page.locator('.crm-stage > header strong').first()).toHaveText('初步接触');
    await expect(page.getByRole('heading', { name: '跟进记录' })).toBeVisible();
    await expect(page.getByRole('heading', { name: '备注信息' })).toBeVisible();
    await expect(page.getByRole('heading', { name: '下一步行动' })).toBeVisible();
    await page.getByRole('button', { name: '推进至下一阶段' }).click();
    await expect(page.getByText('需求确认').last()).toBeVisible();
    await page.screenshot({ path: '.artifacts/stage7-crm-pc.png', fullPage: true });
  });

  test('PC 空看板可通过添加合作对象开始录入', async ({ page }) => {
    let created = false;
    await page.unroute('**/api/crm/records');
    await page.route('**/api/crm/records', (route) => {
      if (route.request().method() === 'POST') {
        created = true;
        return route.fulfill({ json: { ...record, id: 'crm-created', title: '新能源汽车渠道合作', nextAction: '确认项目范围' } });
      }
      return route.fulfill({ json: { items: [] } });
    });
    await page.setViewportSize({ width: 1440, height: 1024 });
    await page.goto('/crm');
    await page.getByRole('button', { name: '添加合作对象' }).first().click();
    await expect(page.getByRole('dialog', { name: '添加合作对象' })).toBeVisible();
    await page.getByLabel('合作名称').fill('新能源汽车渠道合作');
    await page.getByLabel('下一步行动').fill('确认项目范围');
    await page.getByRole('button', { name: '保存合作记录' }).click();
    await expect(page.getByRole('dialog', { name: '添加合作对象' })).toBeHidden();
    await expect(page.locator('.crm-stage > button:not(.crm-add)').filter({ hasText: '新能源汽车渠道合作' })).toBeVisible();
    expect(created).toBe(true);
  });

  test('H5 展示合作记录详情并支持阶段推进', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/crm');
    await expect(page.getByRole('heading', { name: '合作进展' })).toBeVisible();
    await expect(page.getByRole('region', { name: '合作记录详情' })).toBeVisible();
    await expect(page.getByRole('region', { name: '合作记录详情' }).getByText('准备案例和报价')).toBeVisible();
    await page.getByRole('button', { name: '推进至下一阶段' }).click();
    await expect(page.getByRole('region', { name: '合作记录详情' }).getByText('需求确认')).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth)).toBe(false);
  });

  for (const width of [768, 1920]) {
    test(`${width}px CRM 无横向溢出`, async ({ page }) => {
      await page.setViewportSize({ width, height: 1024 });
      await page.goto('/crm');
      expect(await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth)).toBe(false);
    });
  }
});
