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
    // Pin the preview server to the same IPv4 loopback the baseURL probes.
    // `astro preview` binds `localhost`, which Node >=17 resolves to ::1 first on
    // Linux runners, so a 127.0.0.1 readiness check would hang and time out.
    command: 'npm run preview -- --host 127.0.0.1',
    url: HOST + BASE + '/zh-CN',
    reuseExistingServer: !process.env.CI,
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
