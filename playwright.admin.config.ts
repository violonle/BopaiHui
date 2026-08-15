import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './tests/admin',
  timeout: 30_000,
  use: {
    baseURL: 'http://127.0.0.1:3020',
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
});
