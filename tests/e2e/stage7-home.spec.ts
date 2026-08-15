import { expect, test } from '@playwright/test';

const home = {
  onboarding: { incomplete: false, actionUrl: '/onboarding/identity' },
  radar: { peopleCount: 128, opportunityCount: 36, actionUrl: '/discover' },
  recommendedPeople: [{ id: 'p1', name: '陈雨桐', jobTitle: '产品总监', companyName: 'AI芯片设计公司', mutualCount: 1, actionUrl: '/people/p1' }, { id: 'p2', name: '王洁', jobTitle: '算法专家', companyName: '自动驾驶科技公司', mutualCount: 2, actionUrl: '/people/p2' }],
  peopleDynamics: [{ id: 'd1', actorName: '张明宇', actorTitle: '某头部新能源汽车企 · 智能驾驶研发负责人', label: '个人动态', content: '现任 某头部新能源汽车企 · 智能驾驶研发负责人', mutualCount: 2, actionUrl: '/people/p1' }, { id: 'd2', actorName: '陈雨桐', actorTitle: 'AI芯片设计公司 · 产品总监', label: '加入新公司', content: '已加入 AI 芯片设计公司 · 产品经理', mutualCount: 1, actionUrl: '/people/p2' }, { id: 'd3', actorName: '王洁', actorTitle: '自动驾驶科技公司', label: '发布新需求', content: '正在寻找 智能驾驶仿真测试工具链合作伙伴', mutualCount: 0, actionUrl: '/people/p2' }],
  opportunities: [{ id: 'o1', title: '寻找4D毫米波雷达供应商', type: 'SUPPLY', companyName: '某头部主机厂 · 智能驾驶采购部', tags: ['长期合作', '年采购量5万套+', '预算500万+'], actionUrl: '/opportunities/o1' }, { id: 'o2', title: '车端大模型推理优化合作', type: 'COOPERATION', companyName: '自动驾驶创业公司 · 算法团队', tags: ['联合研发', '算法优化', '算力平台'], actionUrl: '/opportunities/o2' }],
  emptyActions: [],
};
const feed = { items: [{ id: 'd1', type: 'PEOPLE', title: '张明宇', subtitle: '智能驾驶研发负责人 · 某头部新能源汽车企', label: '个人动态', content: '职位更新：研发总监 → 智能驾驶研发负责人', actionUrl: '/people/p1' }, { id: 'd2', type: 'COMPANY', title: '陈雨桐', subtitle: 'AI芯片设计公司 · 产品总监', label: '公司动态', content: '加入新公司：智芯科技（上海）有限公司', actionUrl: '/companies/c1' }, { id: 'd3', type: 'OPPORTUNITY', title: '王洁', subtitle: '自动驾驶科技公司 · 算法专家', label: '合作发布', content: '寻求合作：自动驾驶仿真测试平台合作', actionUrl: '/opportunities/o1' }] };
const topic = { id: 'autonomous-driving', title: '自动驾驶技术发展趋势', type: '行业讨论', description: '随着大模型的快速发展，自动驾驶技术将如何演进？来聊聊你的看法吧！', tags: ['自动驾驶', '人工智能', '大模型', '传感器融合'], actions: [{ label: '寻找相关人才', actionUrl: '/discover?q=自动驾驶' }, { label: '查看合作机会', actionUrl: '/opportunities?query=自动驾驶' }] };

test.describe('阶段 7 关系雷达首页与动态', () => {
  test.beforeEach(async ({ page }) => {
    await page.route('**/api/home', route => route.fulfill({ json: home }));
    await page.route('**/api/dynamics**', route => route.fulfill({ json: { items: feed.items } }));
    await page.route('**/api/topics', route => route.fulfill({ json: { items: [] } }));
    await page.route('**/api/home/topics/**', route => route.fulfill({ json: topic }));
  });
  test('PC 首页严格展示雷达、快捷入口、人脉动态与合作机会', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 1024 });await page.goto('/home');
    await expect(page.getByRole('heading', { name: '行业关系雷达', exact: true })).toBeVisible();
    await expect(page.getByText('寻找4D毫米波雷达供应商')).toBeVisible();
    await expect(page.getByRole('heading', { name: '智能推荐' })).toBeVisible();
    await page.screenshot({ path: '.artifacts/stage7-home-pc.png', fullPage: true });
  });
  test('H5 P04 保持稿件模块顺序和 CTA', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });await page.goto('/home');
    await expect(page.getByRole('heading', { name: '行业关系雷达', exact: true })).toBeVisible();
    const texts = await page.locator('.home-grid main h2').allTextContents();expect(texts).toEqual(['行业关系雷达', '话题 & 动态', '合作机会（2）']);
    expect(await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth)).toBe(false);
    await page.screenshot({ path: '.artifacts/stage7-home-h5.png', fullPage: true });
  });
  test('PC 人脉动态具有筛选、对象详情和话题入口', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 1024 });await page.goto('/dynamics');
    await expect(page.getByRole('heading', { name: '话题 & 动态' })).toBeVisible();await expect(page.getByText('热门话题')).toBeVisible();
    await page.getByRole('button', { name: '公司动态' }).click();await expect(page.getByText('加入新公司：智芯科技（上海）有限公司')).toBeVisible();
    await page.screenshot({ path: '.artifacts/stage7-dynamics-pc.png', fullPage: true });
  });
  test('行业话题详情提供回到人物和机会的下一步行动', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 1024 });await page.goto('/topics/autonomous-driving');
    await expect(page.getByRole('heading', { name: '自动驾驶技术发展趋势' })).toBeVisible();
    await expect(page.getByRole('link', { name: '寻找相关人才' }).first()).toHaveAttribute('href', '/discover?q=自动驾驶');
    await expect(page.getByRole('link', { name: '查看合作机会' }).first()).toHaveAttribute('href', '/opportunities?query=自动驾驶');
  });
  for (const width of [768, 1920]) test(`${width}px 首页和动态无横向溢出`, async ({ page }) => { await page.setViewportSize({ width, height: 1024 });for (const path of ['/home','/dynamics','/topics/autonomous-driving']){await page.goto(path);expect(await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth)).toBe(false);} });
});
