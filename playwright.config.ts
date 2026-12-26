import { defineConfig, devices } from '@playwright/test';

// VisualCalculus is a static site served under the GitHub Pages sub-path
// "/matsh". `astro preview` reproduces exactly that base, so these tests hit the
// real production build — not a dev-server approximation.
const HOST = 'http://127.0.0.1:4321';
const BASE = '/matsh';

export default defineConfig({
  testDir: './tests/e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: [['list']],
  timeout: 30000,
  use: {
    baseURL: HOST + BASE + '/',
    trace: 'off',
    video: 'off',
  },
  webServer: {
    command: 'npm run preview',
    url: HOST + BASE + '/zh-CN',
    reuseExistingServer: !process.env.CI,
    timeout: 180000,
  },
  projects: [
    { name: 'chromium-desktop', use: { ...devices['Desktop Chrome'] } },
    { name: 'firefox-desktop', use: { ...devices['Desktop Firefox'] } },
    { name: 'webkit-desktop', use: { ...devices['Desktop Safari'] } },
    { name: 'mobile-chromium', use: { ...devices['Pixel 7'] } },
  ],
});
