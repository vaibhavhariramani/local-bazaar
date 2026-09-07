# End-to-end tests

Playwright suite covering [Multi-Store-Admin-Panel](../Multi-Store-Admin-Panel), [Multi-Store-Client-App](../Multi-Store-Client-App), and [Multi-Store-Delivery-App](../Multi-Store-Delivery-App)'s web builds — see item 16 in `design.md` for why Playwright specifically: page rendering, navigation, responsive behavior, layout, loading/error states.

## Run it

```bash
cd e2e
npm install
npx playwright install chromium   # first time only
npx playwright test               # runs against the live deployed apps
npx playwright show-report        # HTML report with screenshots/traces
```

Point at local builds instead of the deployed apps with env vars:

```bash
LB_ADMIN_URL=http://localhost:PORT LB_CLIENT_URL=http://localhost:PORT LB_DELIVERY_URL=http://localhost:PORT npx playwright test
```

## What this suite can and can't test, and why

All three apps are Flutter Web builds using the **CanvasKit renderer** — the entire UI paints to a single `<canvas>` inside a closed shadow root (`<flt-glass-pane>`). There are no real `<input>`/`<button>` DOM elements for Playwright's usual `getByRole`/`getByText`/`getByLabel` locators to find. Flutter *does* have an accessibility/semantics tree that would expose real DOM nodes, but it only activates on a genuine assistive-technology signal — a synthetic click or keyboard `Tab` dispatched through the DevTools Protocol does not trigger it in practice (verified directly against the live Client app before writing this suite: `flt-semantics-host` stayed empty through both a trusted click and a trusted Tab keypress).

So this suite tests what's reliably testable without that tree:

- The app actually **boots** — `flt-glass-pane` attaches with a real, non-zero size (catches a blank/crashed page, not just "the server responded").
- **No console/JS errors** during boot.
- It **survives a resize** (mobile vs. desktop viewport) without going blank.
- **Visual regression** via `expect(page).toHaveScreenshot()` — Playwright's own recommended approach for canvas-heavy apps where there's no DOM to assert against. First run establishes the baseline (`tests/*.png-snapshots/`, committed); later runs diff against it.

It deliberately does **not** drive form input, button clicks, or authenticated flows (login, checkout, rider dispatch, the admin order-details rider-assignment picker). Two separate reasons:

1. **Mechanically unreliable**: without the semantics tree, "click the login button" only works as a coordinate click tied to today's exact pixel layout — it breaks on any visual change and isn't worth the maintenance cost. The actual fix (rebuilding with Flutter's HTML renderer instead of CanvasKit) is a real rendering-engine change affecting every visitor, not a test-only decision.
2. **Credentials**: Admin and Delivery's real functionality lives behind a merchant/rider sign-in. This suite does not hold, generate, or type passwords into these apps — that's a deliberate boundary, not an oversight. If you want authenticated coverage, run those flows manually, or extend the suite locally (not committed) with your own test account driven by a human, not by this repo's automation.

## Adding a new baseline screenshot

```bash
npx playwright test --update-snapshots
```

Review the diff before committing — a changed baseline should mean "I meant to change the UI," not "the test was flaky."
