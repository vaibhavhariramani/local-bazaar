# Web Deployment

Admin and Client both build for web and deploy to Firebase Hosting. Delivery does not — it has no Flutter web platform support, deliberately. It's a mobile-only rider-tracking app (continuous GPS, background location) that doesn't translate to a browser tab, so no web build was ever added for it. See `docs/architecture/CURRENT_ARCHITECTURE.md`.

## Live URLs

| App | URL | Firebase Hosting site |
|---|---|---|
| Admin Panel | https://local-bazaar-admin-panel.web.app | `local-bazaar-admin-panel` |
| Client App | https://local-bazaar-shop.web.app | `local-bazaar-shop` |

Both sites live under the shared `vaibhav-s-ecommerce-app` Firebase project. Admin's repo also still deploys to a legacy site (`vds-admin-panel`, hosting target `admin-panel` in its `firebase.json`) from an earlier iteration — not used by this pipeline, not currently worth removing since it costs nothing to leave alone.

## Running the pipeline

```bash
./scripts/deploy-web.sh              # build + smoke test + deploy both apps
./scripts/deploy-web.sh --build-only # build + smoke test only, skip deploy
```

Requires `flutter` on `PATH` and `firebase-tools` logged in (`firebase login`) with hosting write access to `vaibhav-s-ecommerce-app`. The script:

1. `flutter pub get` + `flutter build web --release` for Admin, then Client.
2. Smoke-tests each build: confirms `build/web/index.html` exists and the Flutter web runtime (`main.dart.js`/`flutter.js`) was actually produced, not just that the command exited zero.
3. `firebase deploy --only hosting:<target>` for each, using the hosting target names already defined in each app's own `firebase.json`/`.firebaserc` (`local-bazaar-admin` for Admin, `client-app` for Client).

This is a local script, not a GitHub Actions workflow — running it deploys immediately from whatever's currently checked out. **Status: Planned** — a CI-triggered version would need a Firebase service account key stored as a repo secret (`FIREBASE_TOKEN` or workload identity federation), which hasn't been set up; someone with access to the Firebase project needs to generate and add that credential before this can run unattended in CI. Until then, run it locally when you're ready to publish a build.

## What the smoke test does and doesn't cover

The build-output check catches "the compiler silently produced nothing useful" and outright compile failures (this is exactly how a real bug was caught while first setting this pipeline up — a widget was passed a parameter (`imageUrl`) that doesn't exist on it, which `flutter build web` correctly refused to compile). It does **not** functionally test the deployed app (login flow, data loading, navigation) — that's a manual pass in a browser after deploy, or a future addition if this needs to run unattended.

## Client app's Firebase Hosting config

`Multi-Store-Client-App/firebase.json` and `.firebaserc` are committed (as of this pipeline being built) — they previously existed only on the original dev machine, gitignored, so a fresh clone had no way to deploy at all. Neither file contains a secret (project id and hosting site names are already public via the deployed URLs themselves); Admin's repo already commits its equivalent files, so this makes the two consistent.
