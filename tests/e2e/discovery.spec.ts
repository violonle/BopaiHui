import { expect, test } from '@playwright/test';

const people = [
  { type: 'PEOPLE', id: 'person-1', title: '张明宇', subtitle: '智能驾驶研发负责人 · 某头部新能源车企', city: '上海', tags: ['感知算法', 'BEV', '深度学习'], verified: true, commonConnectionsCount: 3, matchScore: 92 },
  { type: 'PEOPLE', id: 'person-2', title: '陈雨桐', subtitle: 'AI 芯片设计公司 · 产品总监', city: '上海', tags: ['AI芯片', 'NPU', 'SoC'], verified: true, commonConnectionsCount: 2, matchScore: 88 },
  { type: 'PEOPLE', id: 'person-3', title: '王浩', subtitle: '自动驾驶仿真测试负责人 · 自动驾驶科技公司', city: '上海', tags: ['仿真测试', '场景库', '数据闭环'], verified: false, commonConnectionsCount: 1, matchScore: 85 },
];

test.describe('P05 发现搜索', () => {
  test.beforeEach(async ({ page }) => {
    await page.route('**/search**', async (route) => {
      const q = new URL(route.request().url()).searchParams.get('q');
      await route.fulfill({ json: { total: q === '无结果词' ? 0 : 1286, items: q === '无结果词' ? [] : people, facets: { industries: ['智能驾驶'], cities: ['上海'], seniorities: ['TEN_PLUS'] } } });
    });
  });

  test('H5 展示搜索、分类、筛选和人物结果', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/discover');
    await expect(page.getByRole('heading', { name: '发现' })).toBeVisible();
    await expect(page.getByText('热门搜索')).toBeVisible();
    await expect(page.getByRole('link', { name: '张明宇' })).toBeVisible();
    await page.getByPlaceholder(/搜索人、公司/).fill('智能驾驶');
    await page.getByPlaceholder(/搜索人、公司/).press('Enter');
    await expect(page.getByText('找到 1,286 位相关结果')).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth)).toBe(false);
    await page.screenshot({ path: '.artifacts/stage3-p05-h5.png', fullPage: true });
  });

  test('H5 搜索图标提交当前关键词', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/discover');
    const search = page.getByPlaceholder(/搜索人、公司/);
    await search.fill('车载芯片');
    await page.getByRole('button', { name: '搜索', exact: true }).click();
    await expect(page.getByText('找到 1,286 位相关结果')).toBeVisible();
  });

  test('PC 展示高保真筛选面板和列表', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 1024 });
    await page.goto('/discover');
    await expect(page.getByRole('heading', { name: '发现 - 智能搜索与筛选' })).toBeVisible();
    await expect(page.getByText('已选条件（0）')).toBeVisible();
    await expect(page.getByRole('link', { name: '查看详情' }).first()).toBeVisible();
    await page.screenshot({ path: '.artifacts/stage3-p05-pc.png', fullPage: true });
  });
});

test.describe('P06 人物详情', () => {
  test.beforeEach(async ({ page }) => {
    await page.route('**/profiles/person-1', (route) => route.fulfill({ json: {
      id: 'person-1', name: '张明宇', jobTitle: '智能驾驶研发负责人', city: '上海', seniority: 'TEN_PLUS', tags: ['智能驾驶', 'BEV感知', '仿真测试', '团队管理'], bio: '10年智能驾驶研发与团队管理经验，主导过多个量产项目落地。', company: { id: 'company-1', name: '某头部新能源车企', verified: true }, commonConnectionsCount: 16, dynamicsCount: 2, cooperationCount: 1, connectionStatus: 'NONE', contact: null,
      experiences: [{ id: 'exp-1', title: '智能驾驶研发负责人', companyName: '某头部新能源车企', startedAt: '2021-06-01T00:00:00.000Z', endedAt: null, description: '负责智能驾驶感知算法研发与仿真测试平台建设。' }, { id: 'exp-2', title: '高级算法专家', companyName: '某自动驾驶科技公司', startedAt: '2018-03-01T00:00:00.000Z', endedAt: '2021-05-01T00:00:00.000Z', description: '负责BEV感知算法研发与优化。' }], connectionCount: 3, experienceYears: 8, sharedTags: ['智能驾驶'], matchScore: 92, updatedAt: '2026-08-13T12:00:00.000Z',
    } }));
  });

  test('H5 展示匹配、经历和固定操作栏', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/people/person-1');
    await expect(page.getByRole('heading', { name: '张明宇' })).toBeVisible();
    await expect(page.getByText('匹配度 92%')).toBeVisible();
    await expect(page.locator('footer[aria-label="人物固定操作"]').getByRole('link', { name: '请求引荐' })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth)).toBe(false);
    await page.screenshot({ path: '.artifacts/stage3-p06-h5.png', fullPage: true });
  });

  test('PC 展示资料头部、页签和右侧技能区', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 1024 });
    await page.goto('/people/person-1');
    await expect(page.getByRole('heading', { name: '人脉详情' })).toBeVisible();
    await expect(page.getByText('个人概览')).toBeVisible();
    await expect(page.getByText('技能标签').first()).toBeVisible();
    await page.screenshot({ path: '.artifacts/stage3-p06-pc.png', fullPage: true });
  });

  test('PC 人物详情页的页签可以点击切换', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 1024 });
    await page.goto('/people/person-1');
    const tabs = page.locator('.profile-tabs button');
    await expect(tabs).toHaveCount(7);
    const panels = ['个人概览', '工作经历', '技能标签', '共同人脉', '动态', '合作记录', '备注'];

    for (let index = 0; index < 7; index += 1) {
      await tabs.nth(index).click();
      await expect(tabs.nth(index)).toHaveClass(/active/);
      if (index > 0) await expect(page.getByRole('tabpanel', { name: panels[index] })).toBeVisible();
    }
  });

  test('PC 人物详情页展示接口返回的动态和合作记录数量', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 1024 });
    await page.goto('/people/person-1');
    await expect(page.getByRole('tab', { name: '动态 (2)' })).toBeVisible();
    await expect(page.getByRole('tab', { name: '合作记录 (1)' })).toBeVisible();
    await expect(page.getByRole('tab', { name: '动态 (42)' })).toHaveCount(0);
    await expect(page.getByRole('tab', { name: '合作记录 (8)' })).toHaveCount(0);
  });
});

test('PC 公司详情展示公司、成员和合作机会', async ({ page }) => {
  await page.route('**/api/companies/company-1', (route) => route.fulfill({ json: {
    id: 'company-1', name: '云途科技有限公司', city: '北京', industryTags: ['自动驾驶', '数据采集', '数据标注', '计算机视觉'], status: 'VERIFIED', description: '云途科技成立于2018年，是一家专注于自动驾驶数据采集、数据标注与数据管理的人工智能企业。', employeeRange: '150–500人', website: 'www.yuntu.ai',
    members: [{ id: 'person-1', name: '李想', jobTitle: '产品负责人' }, { id: 'person-2', name: '王雨桐', jobTitle: '算法负责人' }, { id: 'person-3', name: '赵志强', jobTitle: 'CTO' }],
    opportunities: [{ id: 'opp-1', title: '寻找自动驾驶数据采集设备供应商', tags: ['设备供应'] }, { id: 'opp-2', title: '联合开发高精度地图数据处理算法', tags: ['技术合作'] }],
  } }));
  await page.setViewportSize({ width: 1440, height: 1024 });
  await page.goto('/companies/company-1');
  await expect(page.getByRole('heading', { name: '公司详情' })).toBeVisible();
  await expect(page.getByRole('heading', { name: '云途科技有限公司' })).toBeVisible();
  await expect(page.getByRole('heading', { name: '推荐联系人（3）' }).last()).toBeVisible();
  await page.screenshot({ path: '.artifacts/stage3-company-pc.png', fullPage: true });
});
