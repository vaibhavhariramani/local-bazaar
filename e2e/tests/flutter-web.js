// @ts-check
const { expect } = require('@playwright/test');

/**
 * Shared helpers for testing Flutter Web (CanvasKit) apps.
 *
 * Why these tests look the way they do: all three Local Bazaar apps render
 * their entire UI to a single <canvas> inside a closed shadow root
 * (<flt-glass-pane>). There are zero real <input>/<button> DOM nodes, and
 * Flutter's accessibility/semantics tree (which *would* give Playwright
 * role/label locators to work with) only activates for a real assistive-
 * technology signal - a synthetic click or keyboard Tab dispatched via
 * CDP does not trigger it in practice (verified against the live Client
 * app before writing this suite). So `page.getByRole(...)`,
 * `page.getByText(...)`, etc. will not find anything on these apps.
 *
 * What *is* reliably testable without a real accessibility tree:
 *   - the app actually boots (canvas paints, no blank/crashed page)
 *   - no console errors during boot
 *   - it survives a resize (mobile vs desktop) without going blank
 *   - visual regression via full-page screenshots (Playwright's own
 *     recommended approach for canvas-heavy apps - see
 *     expect(page).toHaveScreenshot())
 *
 * Testing actual form input / button clicks / authenticated flows would
 * require either (a) coordinate-based clicks matched to a specific pixel
 * layout, which breaks on any visual change and isn't worth the
 * maintenance cost, or (b) rebuilding these apps with the HTML renderer
 * instead of CanvasKit, which is a real rendering-engine change affecting
 * every visitor, not a test-only decision - out of scope here. If this
 * suite needs deeper interaction coverage later, that's the fork to
 * revisit, not a workaround to bolt on here.
 */

/** Navigate and wait for the Flutter engine to actually paint something. */
async function gotoAndWaitForBoot(page, url) {
  const consoleErrors = [];
  page.on('console', (msg) => {
    if (msg.type() === 'error') consoleErrors.push(msg.text());
  });
  const pageErrors = [];
  page.on('pageerror', (err) => pageErrors.push(String(err)));

  const response = await page.goto(url, { waitUntil: 'networkidle' });

  // flt-glass-pane is Flutter web's root paint host - present as soon as
  // the engine has attached, regardless of renderer.
  await page.waitForSelector('flt-glass-pane', { state: 'attached', timeout: 30_000 });
  // Give the first frame a moment to actually paint (fonts/assets fetch).
  await page.waitForTimeout(1500);

  return { response, consoleErrors, pageErrors };
}

/**
 * Assert the app booted to a real, non-blank frame.
 *
 * <flt-glass-pane> itself is `display: inline` with a 0x0 intrinsic box -
 * it's a logical paint-event host, not a sized element. The actual
 * rendered surface is its parent, <flutter-view>, which fills the
 * viewport - that's the element worth asserting a real size on.
 */
async function expectBooted(page) {
  await expect(page.locator('flt-glass-pane')).toBeAttached();
  const flutterView = page.locator('flutter-view');
  const box = await flutterView.boundingBox();
  expect(box, 'flutter-view should have a real, non-zero size').not.toBeNull();
  expect(box.width).toBeGreaterThan(50);
  expect(box.height).toBeGreaterThan(50);
}

/** Console errors worth ignoring - not app bugs, just noisy platform quirks. */
const IGNORABLE_CONSOLE_PATTERNS = [
  /Failed to register a ServiceWorker/i, // only happens off Firebase Hosting (e.g. plain static servers in local dev)
  /\[GSI_LOGGER\]/i, // Google Sign-In SDK's own verbose logging, not an error in the app
];

function meaningfulErrors(consoleErrors) {
  return consoleErrors.filter((e) => !IGNORABLE_CONSOLE_PATTERNS.some((p) => p.test(e)));
}

module.exports = { gotoAndWaitForBoot, expectBooted, meaningfulErrors };
