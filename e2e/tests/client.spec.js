// @ts-check
const { test, expect } = require('@playwright/test');
const { gotoAndWaitForBoot, expectBooted, meaningfulErrors } = require('./flutter-web');

const CLIENT_URL = process.env.LB_CLIENT_URL || 'https://local-bazaar-shop.web.app';

test.describe('Client App', () => {
  test('boots and renders the welcome/login screen without errors', async ({ page }) => {
    const { response, consoleErrors, pageErrors } = await gotoAndWaitForBoot(page, CLIENT_URL);

    expect(response?.status(), 'index.html should respond 200').toBe(200);
    await expectBooted(page);

    expect(pageErrors, `no uncaught JS errors: ${pageErrors.join('\n')}`).toEqual([]);
    const realErrors = meaningfulErrors(consoleErrors);
    expect(realErrors, `no unexpected console errors: ${realErrors.join('\n')}`).toEqual([]);
  });

  test('renders correctly at mobile viewport', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await gotoAndWaitForBoot(page, CLIENT_URL);
    await expectBooted(page);
  });

  test('visual: welcome screen matches baseline', async ({ page }) => {
    await gotoAndWaitForBoot(page, CLIENT_URL);
    await expect(page).toHaveScreenshot('client-welcome.png', { fullPage: true });
  });

  // Guest browsing (Skip → nearby-shops discovery → product → cart) is real
  // functionality worth covering, but reliably driving it needs either
  // coordinate-matched clicks tied to today's exact layout (breaks on any
  // visual change) or the HTML renderer instead of CanvasKit (a real
  // rendering change, out of scope for a test suite). See tests/README.md.
  // Verified manually for this change instead - see the session notes.
});
