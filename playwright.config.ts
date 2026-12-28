import { defineConfig, devices } from '@playwright/test';

// Serve only built files with Pages-style directory redirects.
const HOST = 'http://127.0.0.1:4368';
const BASE = '/matsh';

export default defineConfig({
  testDir: './tests/e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  preserveOutput: 'always',
  reporter: [['list']],
  timeout: 30000,
  use: {
    baseURL: HOST + BASE + '/',
    trace: 'off',
    video: 'off',
  },
  webServer: {
    command: 'npm run preview -- --host 127.0.0.1 --port 4368',
    url: HOST + BASE + '/zh-CN',
    reuseExistingServer: false,
    timeout: 180000,
  },
  projects: [
    { name: 'chromium-desktop', use: { ...devices['Desktop Chrome'] } },
    {
      name: 'firefox-desktop',
      use: {
        ...devices['Desktop Firefox'],
        // Headless Firefox blocks WebGL as a "major performance caveat", so on a
        // GPU-less CI runner the 3D island would only ever hit its fallback. Force
        // software (ANGLE/SwiftShader) WebGL so the real render path is exercised.
        launchOptions: {
          firefoxUserPrefs: {
            'webgl.force-enabled': true,
            'webgl.disable-fail-if-major-performance-caveat': true,
            'layers.acceleration.force-enabled': true,
            'gfx.webrender.all': true,
          },
        },
      },
    },
    { name: 'webkit-desktop', use: { ...devices['Desktop Safari'] } },
    { name: 'mobile-chromium', use: { ...devices['Pixel 7'] } },
  ],
});
