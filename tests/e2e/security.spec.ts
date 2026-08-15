import { expect, test } from '@playwright/test';
test.describe('browser security headers and XSS rendering', () => {
  test('sets restrictive response headers', async ({ page }) => { const response = await page.goto('/home'); expect(response?.headers()['content-security-policy']).toContain("object-src 'none'"); expect(response?.headers()['content-security-policy']).toContain("frame-ancestors 'none'"); expect(response?.headers()['x-content-type-options']).toBe('nosniff'); });
  test('renders untrusted feed content as text without executing it', async ({ page }) => {
    await page.addInitScript(() => { (window as unknown as { __xss?: boolean }).__xss = false; });
    await page.route('**/api/dynamics**', (route) => route.fulfill({ json: { items: [{ id: 'x1', type: 'PEOPLE', title: '攻击者', subtitle: '测试', label: '人脉更新', content: '<img src=x onerror="window.__xss=true">', actionUrl: '/people/x1', author: { name: '攻击者', jobTitle: '测试' }, createdAt: '2026-08-12T10:00:00.000Z' }] } }));
    await page.goto('/dynamics');
    await expect(page.getByText('<img src=x onerror="window.__xss=true">')).toBeVisible();
    expect(await page.evaluate(() => (window as unknown as { __xss?: boolean }).__xss)).toBe(false);
    expect(await page.locator('.feed-card section img').count()).toBe(0);
  });
});
