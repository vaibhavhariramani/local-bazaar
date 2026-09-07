// @ts-check
const { test, expect } = require('@playwright/test');
const { gotoAndWaitForBoot, expectBooted, meaningfulErrors } = require('./flutter-web');

const DELIVERY_URL = process.env.LB_DELIVERY_URL || 'https://local-bazaar-delivery.web.app';

test.describe('Delivery App', () => {
  test('boots and renders the rider sign-in screen without errors', async ({ page }) => {
    const { response, consoleErrors, pageErrors } = await gotoAndWaitForBoot(page, DELIVERY_URL);

    expect(response?.status(), 'index.html should respond 200').toBe(200);
    await expect(page).toHaveTitle('Local Bazaar Delivery');

    await expectBooted(page);

    expect(pageErrors, `no uncaught JS errors: ${pageErrors.join('\n')}`).toEqual([]);
    const realErrors = meaningfulErrors(consoleErrors);
    expect(realErrors, `no unexpected console errors: ${realErrors.join('\n')}`).toEqual([]);
  });

  test('renders correctly at mobile viewport', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await gotoAndWaitForBoot(page, DELIVERY_URL);
    await expectBooted(page);
  });

  test('visual: rider sign-in screen matches baseline', async ({ page }) => {
    await gotoAndWaitForBoot(page, DELIVERY_URL);
    await expect(page).toHaveScreenshot('delivery-sign-in.png', { fullPage: true });
  });

  // Going online, seeing nearby deliveries, accept/pickup/deliver, earnings
  // all need a signed-in rider account. Same constraint as Admin - see
  // tests/README.md and admin.spec.js's comment on this.
});
