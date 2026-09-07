// @ts-check
const { test, expect } = require('@playwright/test');
const { gotoAndWaitForBoot, expectBooted, meaningfulErrors } = require('./flutter-web');

const ADMIN_URL = process.env.LB_ADMIN_URL || 'https://local-bazaar-admin-panel.web.app';

test.describe('Admin Panel', () => {
  test('boots and renders the sign-in screen without errors', async ({ page }) => {
    const { response, consoleErrors, pageErrors } = await gotoAndWaitForBoot(page, ADMIN_URL);

    expect(response?.status(), 'index.html should respond 200').toBe(200);
    await expect(page).toHaveTitle('Local Bazaar Admin');

    await expectBooted(page);

    expect(pageErrors, `no uncaught JS errors: ${pageErrors.join('\n')}`).toEqual([]);
    const realErrors = meaningfulErrors(consoleErrors);
    expect(realErrors, `no unexpected console errors: ${realErrors.join('\n')}`).toEqual([]);
  });

  test('renders correctly at mobile viewport', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await gotoAndWaitForBoot(page, ADMIN_URL);
    await expectBooted(page);
  });

  test('visual: sign-in screen matches baseline', async ({ page }) => {
    await gotoAndWaitForBoot(page, ADMIN_URL);
    await expect(page).toHaveScreenshot('admin-sign-in.png', { fullPage: true });
  });

  // Everything past the sign-in screen (dashboard, orders, storefront editor,
  // the rider-assignment picker on order details) needs an authenticated
  // merchant session. That requires real credentials for this Firebase
  // project, which this suite deliberately does not hold or type into the
  // page - see tests/README.md. Run those flows manually, or extend this
  // suite locally with LB_ADMIN_TEST_EMAIL/LB_ADMIN_TEST_PASSWORD env vars
  // read by a human-run script, not committed here.
});
