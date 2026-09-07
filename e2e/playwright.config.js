// @ts-check
const { defineConfig, devices } = require('@playwright/test');

/**
 * Local Bazaar's three apps are all Flutter Web builds using the CanvasKit
 * renderer (see tests/README.md for what that means for what these tests
 * can and can't assert). This config targets the live deployed apps by
 * default; override with LB_ADMIN_URL / LB_CLIENT_URL / LB_DELIVERY_URL to
 * point at a local `flutter build web` + static server instead.
 */
module.exports = defineConfig({
  testDir: './tests',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: [['list'], ['html', { open: 'never' }]],
  timeout: 45_000,
  expect: {
    timeout: 10_000,
    toHaveScreenshot: { maxDiffPixelRatio: 0.02 },
  },
  use: {
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: [
    {
      name: 'desktop-chromium',
      use: { ...devices['Desktop Chrome'], viewport: { width: 1280, height: 800 } },
    },
    {
      name: 'mobile-chromium',
      use: { ...devices['Pixel 7'] },
    },
  ],
});
