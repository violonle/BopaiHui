import { expect, test } from '@playwright/test';
test.describe('P01-P08 and stage 7 visual baselines', () => {
  test.beforeEach(async ({ page }) => {
    await page.route('**/api/analytics/events', (r) =>
      r.fulfill({ json: { id: 'event' } }),
    );
    await page.route('**/taxonomy/onboarding', (r) =>
      r.fulfill({
        json: {
          supplies: [
            { key: 'expertise', label: '专业技能/经验' },
            { key: 'solution', label: '产品/解决方案' },
            { key: 'resource', label: '资源/渠道' },
            { key: 'cooperation', label: '项目合作' },
            { key: 'investment', label: '资金/投资' },
            { key: 'other', label: '其他' },
          ],
          demands: [
            { key: 'talent', label: '人才/团队' },
            { key: 'technology', label: '产品/技术' },
            { key: 'cooperation', label: '项目合作' },
            { key: 'resource', label: '资源/渠道' },
            { key: 'financing', label: '投资/融资' },
            { key: 'other', label: '其他' },
          ],
          interests: [{ key: 'autonomous-driving', label: '智能驾驶' }],
        },
      }),
    );
    await page.route('**/profile/me/preferences', (r) =>
      r.fulfill({
        json: { supplies: [], demands: [], interests: [], skipped: false },
      }),
    );
    await page.route('**/matching/initial**', (r) =>
      r.fulfill({
        json: {
          total: 18,
          items: ['张明宇', '李想', '王浩', '陈雨桐', '刘洋', '赵霖'].map(
            (name, index) => ({
              userId: `p${index}`,
              name,
              jobTitle: '智能驾驶研发负责人',
              company: '某头部新能源车企',
              tags: ['智能驾驶', '感知算法'],
              score: 92,
              reasons: ['你们都关注智能驾驶'],
              commonConnectionsCount: 3,
              category: index < 2 ? 'ALL' : 'COOPERATION',
            }),
          ),
        },
      }),
    );
    const people = [
      {
        type: 'PEOPLE',
        id: 'person-1',
        title: '张明宇',
        subtitle: '智能驾驶研发负责人 · 某头部新能源车企',
        city: '上海',
        tags: ['感知算法', 'BEV', '深度学习'],
        verified: true,
        commonConnectionsCount: 3,
        matchScore: 92,
      },
    ];
    await page.route('**/search**', (r) =>
      r.fulfill({
        json: {
          total: 1286,
          items: people,
          facets: {
            industries: ['智能驾驶'],
            cities: ['上海'],
            seniorities: ['TEN_PLUS'],
          },
        },
      }),
    );
    await page.route('**/profiles/person-1', (r) =>
      r.fulfill({
        json: {
          id: 'person-1',
          name: '张明宇',
          jobTitle: '智能驾驶研发负责人',
          city: '上海',
          seniority: 'TEN_PLUS',
          tags: ['智能驾驶', 'BEV感知', '仿真测试', '团队管理'],
          bio: '10年智能驾驶研发与团队管理经验，主导过多个量产项目落地。',
          company: { id: 'c1', name: '某头部新能源车企', verified: true },
          commonConnectionsCount: 16,
          connectionCount: 42,
          experienceYears: 10,
          sharedTags: ['智能驾驶'],
          matchScore: 92,
          updatedAt: '2026-08-13T12:00:00.000Z',
          connectionStatus: 'NONE',
          contact: null,
          experiences: [],
        },
      }),
    );
    const opportunity = {
      id: 'opp-1',
      authorId: 'a1',
      title: '寻找自动驾驶数据采集设备供应商',
      description: '需要高精度、稳定可靠的数据采集设备及配套服务。',
      type: 'SUPPLY',
      tags: ['传感器', '数据采集', '自动驾驶', '硬件设备'],
      city: '上海',
      status: 'PUBLISHED',
      visibility: 'PUBLIC',
      budgetMin: 500000,
      budgetMax: 1000000,
      publishedAt: '2026-08-12T06:30:00.000Z',
      author: { id: 'a1', name: '张明宇', jobTitle: '产品负责人' },
      company: { id: 'c1', name: '智行科技', verified: true },
    };
    await page.route('**/api/opportunities?**', (r) =>
      r.fulfill({ json: { items: [opportunity], total: 1 } }),
    );
    await page.route('**/api/messages/center**', (r) =>
      r.fulfill({
        json: {
          totalUnread: 1,
          categories: [
            { key: 'ALL', label: '全部', unread: 1 },
            { key: 'INTERACTIONS', label: '互动', unread: 0 },
            { key: 'CONTACTS', label: '联系人', unread: 1 },
            { key: 'OPPORTUNITIES', label: '合作机会', unread: 0 },
            { key: 'SYSTEM', label: '系统通知', unread: 0 },
          ],
          items: [],
        },
      }),
    );
    await page.route('**/api/messages/conversations', (r) =>
      r.fulfill({ json: { items: [] } }),
    );
    const home = {
      onboarding: { incomplete: false, actionUrl: '/onboarding/identity' },
      radar: { peopleCount: 128, opportunityCount: 36, actionUrl: '/discover' },
      recommendedPeople: [
        {
          id: 'p1',
          name: '陈雨桐',
          jobTitle: '产品总监',
          companyName: 'AI芯片设计公司',
          mutualCount: 1,
          actionUrl: '/people/p1',
        },
      ],
      peopleDynamics: [
        {
          id: 'd1',
          actorName: '张明宇',
          actorTitle: '某头部新能源汽车企 · 智能驾驶研发负责人',
          label: '人脉更新',
          content: '现任 某头部新能源汽车企 · 智能驾驶研发负责人',
          mutualCount: 2,
          actionUrl: '/people/p1',
        },
      ],
      opportunities: [
        {
          id: 'o1',
          title: '寻找4D毫米波雷达供应商',
          type: 'SUPPLY',
          companyName: '某头部主机厂',
          tags: ['长期合作', '预算500万+'],
          actionUrl: '/opportunities/o1',
        },
      ],
      emptyActions: [],
    };
    await page.route('**/api/home', (r) => r.fulfill({ json: home }));
    await page.route('**/api/crm/records', (r) =>
      r.fulfill({
        json: {
          items: [
            {
              id: 'crm-1',
              title: 'SaaS产品合作',
              stage: 'INITIAL_CONTACT',
              estimatedAmount: 3000000,
              priority: true,
              nextAction: '准备案例和报价',
              company: { id: 'c1', name: '云途科技' },
            },
          ],
        },
      }),
    );
  });
  for (const [name, path, width] of [
    ['p01', '/onboarding/identity', 390],
    ['p02', '/onboarding/preferences', 390],
    ['p03', '/onboarding/matches', 390],
    ['p04', '/home', 390],
    ['p05', '/discover', 390],
    ['p06', '/people/person-1', 390],
    ['p07', '/opportunities', 390],
    ['p08', '/messages', 390],
  ] as const)
    test(`${name} ${width}px baseline`, async ({ page }) => {
      await page.setViewportSize({ width, height: 844 });
      if (name === 'p06') {
        await page.clock.install({ time: new Date('2026-08-14T13:00:00.000Z') });
      }
      await page.goto(path);
      await page.addStyleTag({
        content: 'nextjs-portal{display:none!important}',
      });
      await expect(page).toHaveScreenshot(`${name}-${width}.png`, {
        fullPage: true,
        animations: 'disabled',
      });
    });
  for (const [name, path, width] of [
    ['p01-pc', '/onboarding/identity', 1440],
    ['home-tablet', '/home', 768],
    ['home-pc', '/home', 1440],
    ['home-wide', '/home', 1920],
    ['crm-tablet', '/crm', 768],
    ['crm-pc', '/crm', 1440],
    ['crm-wide', '/crm', 1920],
  ] as const)
    test(`${name} ${width}px baseline`, async ({ page }) => {
      await page.setViewportSize({ width, height: 1024 });
      await page.goto(path);
      await page.addStyleTag({
        content: 'nextjs-portal{display:none!important}',
      });
      await expect(page).toHaveScreenshot(`${name}-${width}.png`, {
        fullPage: true,
        animations: 'disabled',
      });
    });
});
