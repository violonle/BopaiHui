import { expect, test } from '@playwright/test';

test.use({ viewport: { width: 390, height: 844 } });

test('P01 按高保真结构选择身份并进入 P02', async ({ page }) => {
  await page.route('**/profile/me/identity', async (route) => {
    expect(route.request().postDataJSON()).toMatchObject({ identityType: 'BUSINESS' });
    await route.fulfill({ json: { identityType: 'BUSINESS', onboardingStep: 2 } });
  });
  await page.goto('/onboarding/identity');
  await expect(page.getByRole('heading', { name: /欢迎加入/ })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth)).toBe(false);
  await page.screenshot({ path: '.artifacts/stage2-p01-h5.png', fullPage: true });
  const mobile = page.getByLabel('身份选择', { exact: true });
  await mobile.getByText('企业代表', { exact: true }).click();
  await mobile.getByRole('button', { name: '下一步' }).click();
  await expect(page).toHaveURL(/\/onboarding\/preferences$/);
});

test('P02 保存选择并进入首次匹配', async ({ page }) => {
  await page.route('**/taxonomy/onboarding', (route) => route.fulfill({ json: {
    supplies: [{ key: 'expertise', label: '专业技能/经验' }, { key: 'solution', label: '产品/解决方案' }, { key: 'resource', label: '资源/渠道' }, { key: 'cooperation', label: '项目合作' }, { key: 'investment', label: '资金/投资' }, { key: 'other', label: '其他' }],
    demands: [{ key: 'talent', label: '人才/团队' }, { key: 'technology', label: '产品/技术' }, { key: 'cooperation', label: '项目合作' }, { key: 'resource', label: '资源/渠道' }, { key: 'financing', label: '投资/融资' }, { key: 'other', label: '其他' }],
    interests: [{ key: 'autonomous-driving', label: '智能驾驶' }, { key: 'cockpit', label: '智能座舱' }, { key: 'electric-system', label: '三电系统' }, { key: 'automotive-chip', label: '汽车芯片' }, { key: 'connected-car', label: '车联网' }, { key: 'toolchain', label: '软件工具链' }, { key: 'sensor', label: '传感器' }],
  } }));
  await page.route('**/profile/me/preferences', async (route) => {
    if (route.request().method() === 'GET') {
      await route.fulfill({ json: { supplies: [], demands: [], interests: [], skipped: false } });
      return;
    }
    await route.fulfill({ json: route.request().postDataJSON() });
  });
  await page.goto('/onboarding/preferences');
  await expect(page.getByText('专业技能/经验', { exact: true })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth)).toBe(false);
  await page.screenshot({ path: '.artifacts/stage2-p02-h5.png', fullPage: true });
  await page.getByText('专业技能/经验', { exact: true }).click();
  await page.getByText('人才/团队', { exact: true }).click();
  await page.getByRole('button', { name: '完成，进入匹配推荐' }).click();
  await expect(page).toHaveURL(/\/onboarding\/matches$/);
});

test('P03 展示分类、推荐解释并支持换一批', async ({ page }) => {
  await page.route('**/matching/initial**', async (route) => {
    const batch = new URL(route.request().url()).searchParams.get('batch');
    await route.fulfill({ json: {
      total: 18,
      items: ['张明宇', '李想', '王浩', '陈雨桐', '刘洋', '赵霖'].map((name, index) => ({
        userId: `candidate-${batch}-${index}`,
        name: batch === '1' && index === 0 ? '周航' : name,
        jobTitle: '智能驾驶研发负责人',
        company: '某头部新能源车企',
        tags: ['智能驾驶', '感知算法'],
        score: 92,
        reasons: ['你们都关注智能驾驶'],
        commonConnectionsCount: 3,
        category: index < 2 ? 'ALL' : index < 4 ? 'COOPERATION' : 'INTRODUCTION',
      })),
    } });
  });
  await page.goto('/onboarding/matches');
  const mobile = page.getByLabel('首次匹配 H5');
  await expect(mobile.getByRole('heading', { name: /为你推荐 18 位/ })).toBeVisible();
  await expect(mobile.getByText('张明宇')).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth)).toBe(false);
  await expect(mobile.getByText('3 位共同联系人').first()).toBeVisible();
  await page.screenshot({ path: '.artifacts/stage2-p03-h5.png', fullPage: true });
  await mobile.getByRole('button', { name: /换一批/ }).click();
  await expect(mobile.getByText('周航')).toBeVisible();
});

test('P01 PC 按确认稿选择身份并进入 P02', async ({ page }) => {
  await page.route('**/profile/me/identity', async (route) => {
    expect(route.request().postDataJSON()).toMatchObject({ identityType: 'ACADEMIC' });
    await route.fulfill({ json: { identityType: 'ACADEMIC', onboardingStep: 2 } });
  });
  await page.setViewportSize({ width: 1440, height: 1024 });
  await page.goto('/onboarding/identity');
  await expect(page.getByRole('heading', { name: '先告诉我们，你是谁' })).toBeVisible();
  await expect(page.getByText('完善资料后即可获得个性化人脉与机会推荐')).toBeVisible();
  await expect(page.getByText('技术研发', { exact: true })).toBeVisible();
  await expect(page.getByRole('heading', { name: /欢迎加入/ })).toBeHidden();
  expect(await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth)).toBe(false);
  const desktop = page.getByLabel('身份选择 PC');
  await desktop.getByText('学生 / 学者', { exact: true }).click();
  await desktop.getByRole('button', { name: '下一步' }).click();
  await expect(page).toHaveURL(/\/onboarding\/preferences$/);
});

test('注册后的两步信息补充在 PC 使用桌面编排', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1024 });

  for (const [path, label, heading] of [
    ['/onboarding/account', '账户设置', '先设置你的账户信息'],
    ['/onboarding/profile', '职业资料', '让行业伙伴更好地认识你'],
  ] as const) {
    await page.goto(path);
    const desktop = page.getByLabel(label);
    await expect(desktop).toBeVisible();
    await expect(page.getByRole('heading', { name: heading })).toBeVisible();
    const box = await desktop.boundingBox();
    expect(box?.width).toBeGreaterThanOrEqual(900);
    const contextBackground = await desktop.locator('.setup-context').evaluate((element) => getComputedStyle(element).backgroundColor);
    expect(contextBackground).toBe('rgba(0, 0, 0, 0)');
    expect(await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth)).toBe(false);
    await page.screenshot({ path: `.artifacts/setup-${path.split('/').at(-1)}-pc.png`, fullPage: true });
  }
});

test('PC 首次匹配页使用桌面网格而不是 H5 画布', async ({ page }) => {
  await page.route('**/matching/initial**', (route) => route.fulfill({ json: {
    total: 18,
    items: ['张明宇', '李想', '王浩', '陈雨桐', '刘洋', '赵霖'].map((name, index) => ({
      userId: `desktop-candidate-${index}`,
      name,
      jobTitle: '智能驾驶研发负责人',
      company: '某头部新能源车企',
      tags: ['智能驾驶', '感知算法'],
      score: 92,
      reasons: ['你们都关注智能驾驶'],
      commonConnectionsCount: 3,
      category: index < 2 ? 'ALL' : index < 4 ? 'COOPERATION' : 'INTRODUCTION',
    })),
  } }));
  await page.setViewportSize({ width: 1440, height: 1024 });
  await page.goto('/onboarding/matches');

  const desktop = page.getByLabel('首次匹配 PC');
  await expect(desktop).toBeVisible();
  await expect(page.getByLabel('首次匹配 H5')).toBeHidden();
  await expect(desktop.getByRole('heading', { name: /为你找到 18 位/ })).toBeVisible();
  const box = await desktop.boundingBox();
  expect(box?.width).toBeGreaterThanOrEqual(960);
  await expect(desktop.locator('.candidate-card')).toHaveCount(6);
  expect(await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth)).toBe(false);
  await page.screenshot({ path: '.artifacts/stage2-p03-pc.png', fullPage: true });
});

test('移动端账户设置通过 Web 同源 API 提交并显示明确错误', async ({ page }) => {
  await page.route('**/api/auth/me/account', async (route) => {
    expect(new URL(route.request().url()).origin).toBe('http://127.0.0.1:3010');
    await route.fulfill({ status: 401, json: { message: 'Unauthorized' } });
  });
  await page.goto('/onboarding/account');
  await page.getByLabel('用户名').fill('mobile2026');
  await page.getByLabel('设置密码').fill('securepass');
  await page.getByLabel('重复密码').fill('securepass');
  await page.getByRole('button', { name: '下一步' }).click();
  await expect(page.locator('.onboarding-error')).toHaveText('登录状态已失效，请重新登录');
});

test('PC 注册信息补充流程可连续完成两步', async ({ page }) => {
  await page.route('**/auth/me/account', async (route) => {
    expect(route.request().postDataJSON()).toEqual({ username: 'bopai2026', password: 'securepass', confirmPassword: 'securepass' });
    await route.fulfill({ json: { username: 'bopai2026', nextStep: '/onboarding/profile' } });
  });
  await page.route('**/profile/me/complete', async (route) => {
    expect(route.request().postDataJSON()).toMatchObject({ name: '张明宇', companyName: '远行汽车', jobTitle: '产品负责人', function: '智能驾驶', skills: ['智能驾驶'] });
    await route.fulfill({ json: { onboardingStep: 3 } });
  });
  await page.setViewportSize({ width: 1440, height: 1024 });
  await page.goto('/onboarding/account');
  await page.getByLabel('用户名').fill('bopai2026');
  await page.getByLabel('设置密码').fill('securepass');
  await page.getByLabel('重复密码').fill('securepass');
  await page.getByRole('button', { name: '下一步' }).click();
  await expect(page).toHaveURL(/\/onboarding\/profile$/);

  await page.getByLabel('用户名（花名）').fill('张明宇');
  await page.getByLabel('公司名').fill('远行汽车');
  await page.getByLabel('职位').fill('产品负责人');
  await page.getByLabel('工作领域').fill('智能驾驶');
  await page.getByRole('button', { name: '智能驾驶' }).click();
  await page.getByRole('button', { name: '完成，开始探索' }).click();
  await expect(page).toHaveURL(/\/onboarding\/matches$/);
});
