import { expect, test, type BrowserContext } from '@playwright/test';

const routes = [
  '/home',
  '/discover',
  '/dynamics',
  '/topics',
  '/opportunities',
  '/messages',
  '/me',
  '/collections',
  '/collections?tab=recent',
  '/crm',
  '/settings/privacy',
  '/settings/verification',
  '/onboarding/account',
  '/onboarding/profile',
  '/onboarding/identity',
  '/onboarding/preferences',
  '/onboarding/matches',
  '/opportunities/new',
  '/admin/users',
  '/admin/companies',
  '/admin/opportunities',
  '/admin/reports',
  '/admin/verifications',
  '/admin/roles',
  '/admin/tags',
  '/admin/invitations',
] as const;

const mobileNavigationSelector = [
  '.mobile-navigation',
  '.me-mobile-nav',
  '.collections-mobile-nav',
  '.crm-mobile-nav',
  '.messages-mobile-nav',
  '.opportunity-mobile-nav',
].join(',');

async function traverse(context: BrowserContext, width: number) {
  const failures: string[] = [];
  for (const route of routes) {
    const page = await context.newPage();
    await page.setViewportSize({ width, height: 900 });
    const runtimeErrors: string[] = [];
    const serverErrors: string[] = [];
    page.on('pageerror', (error) => runtimeErrors.push(error.message));
    page.on('console', (message) => {
      if (message.type() === 'error' && !message.text().startsWith('Failed to load resource:')) {
        runtimeErrors.push(message.text());
      }
    });
    page.on('response', (response) => {
      if (response.status() >= 500) serverErrors.push(`${response.status()} ${response.url()}`);
    });

    const response = await page.goto(route, { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(160);
    const layout = await page.evaluate(({ desktop, mobileSelector }) => {
      const visible = (selector: string) => [...document.querySelectorAll<HTMLElement>(selector)].some((element) => {
        const rect = element.getBoundingClientRect();
        return rect.width > 0 && rect.height > 0;
      });
      return {
        overflow: document.documentElement.scrollWidth > document.documentElement.clientWidth,
        wrongNavigation: desktop ? visible(mobileSelector) : visible('.desktop-sidebar,.desktop-header'),
      };
    }, { desktop: width >= 1024, mobileSelector: mobileNavigationSelector });

    if (!response || response.status() >= 500 || serverErrors.length || runtimeErrors.length || layout.overflow || layout.wrongNavigation) {
      failures.push(JSON.stringify({ route, status: response?.status(), serverErrors, runtimeErrors, layout }));
    }
    await page.close();
  }
  return failures;
}

test.describe('全站穿越检查', () => {
  test('390px 页面无运行错误、横向溢出和桌面导航泄漏', async ({ context }) => {
    expect(await traverse(context, 390)).toEqual([]);
  });

  test('1440px 页面无运行错误、横向溢出和移动导航泄漏', async ({ context }) => {
    expect(await traverse(context, 1440)).toEqual([]);
  });
});
