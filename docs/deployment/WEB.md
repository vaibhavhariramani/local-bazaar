# Web Deployment

Admin, Client, and Delivery all build for web and deploy to Firebase Hosting.

Delivery's web build is a deliberate exception to how it was originally scoped — it's still primarily a mobile rider app, and there's a real functional gap on web: `RiderService`'s location tracking (`Multi-Store-Delivery-App/lib/services/rider_service.dart`) only runs while the tab is open and foregrounded, because there's no browser equivalent of native background location. `flutter build web` succeeds and the app is fully usable — sign-in, going online, accepting/completing deliveries — but a rider who backgrounds the tab stops updating their live location until they return to it. Good enough for testing and desktop/dispatcher use; not a replacement for the native apps for a rider actually on the road.

## Live URLs

| App | URL | Firebase Hosting site |
|---|---|---|
| Admin Panel | https://local-bazaar-admin-panel.web.app | `local-bazaar-admin-panel` |
| Client App | https://local-bazaar-shop.web.app | `local-bazaar-shop` |
| Delivery App | https://local-bazaar-delivery.web.app (**Status: Planned** — hosting site not yet created in the Firebase project) | `local-bazaar-delivery` |

Both sites live under the shared `vaibhav-s-ecommerce-app` Firebase project. Admin's repo also still deploys to a legacy site (`vds-admin-panel`, hosting target `admin-panel` in its `firebase.json`) from an earlier iteration — not used by this pipeline, not currently worth removing since it costs nothing to leave alone.

## Gotcha: a new Hosting site needs two more things before Google/Facebook/phone sign-in works on it

Deploying a new Firebase Hosting site is not enough on its own for Firebase Auth's OAuth-based sign-in methods (`signInWithPopup`, phone, Facebook) to work on that domain. Found the hard way when Admin's freshly-deployed site couldn't complete Google sign-in at all (surfaced initially as a misleading "User not found" — see `SECURITY.md`'s auth findings for why that message was wrong). Two things, both project-wide (not per-app), had to be added:

1. **Firebase Auth's authorized domains list** must include the new site's `.web.app` (and usually `.firebaseapp.com`) domain. This is not controlled by `firebase.json` — it's Identity Platform config, checked with:
   ```bash
   TOKEN=$(gcloud auth print-access-token)
   curl -s -H "Authorization: Bearer $TOKEN" -H "x-goog-user-project: vaibhav-s-ecommerce-app" \
     "https://identitytoolkit.googleapis.com/admin/v2/projects/vaibhav-s-ecommerce-app/config" \
     | grep -A6 authorizedDomains
   ```
   and updated with a `PATCH` to the same endpoint (`updateMask=authorizedDomains`, full list in the body — it replaces, not appends). No UI exists for this in `firebase.json`/`.firebaserc`; it has to be done via this API or the Firebase Console's Authentication → Settings → Authorized domains screen.
2. **The hosting site's `firebase.json` needs a `Cross-Origin-Opener-Policy: same-origin-allow-popups` header** on all routes, or `signInWithPopup` fails on browsers that default to a stricter COOP policy. Client's config already had this; Admin's didn't until this was diagnosed. Both apps' `firebase.json` now set it — copy that block for any future hosting site that needs popup-based sign-in.

## Running the pipeline

```bash
./scripts/deploy-web.sh              # build + smoke test + deploy both apps
./scripts/deploy-web.sh --build-only # build + smoke test only, skip deploy
```

Requires `flutter` on `PATH` and `firebase-tools` logged in (`firebase login`) with hosting write access to `vaibhav-s-ecommerce-app`. The script:

1. `flutter pub get` + `flutter build web --release` for Admin, then Client, then Delivery.
2. Smoke-tests each build: confirms `build/web/index.html` exists and the Flutter web runtime (`main.dart.js`/`flutter.js`) was actually produced, not just that the command exited zero.
3. `firebase deploy --only hosting:<target>` for each, using the hosting target names already defined in each app's own `firebase.json`/`.firebaserc` (`local-bazaar-admin` for Admin, `client-app` for Client, `local-bazaar-delivery` for Delivery). Delivery's deploy step will fail until its Hosting site is created in the Firebase project (`firebase hosting:sites:create local-bazaar-delivery`) — a one-time, project-affecting setup step this script doesn't do for you.

This is a local script, not a GitHub Actions workflow — running it deploys immediately from whatever's currently checked out. **Status: Planned** — a CI-triggered version would need a Firebase service account key stored as a repo secret (`FIREBASE_TOKEN` or workload identity federation), which hasn't been set up; someone with access to the Firebase project needs to generate and add that credential before this can run unattended in CI. Until then, run it locally when you're ready to publish a build.

## What the smoke test does and doesn't cover

The build-output check catches "the compiler silently produced nothing useful" and outright compile failures (this is exactly how a real bug was caught while first setting this pipeline up — a widget was passed a parameter (`imageUrl`) that doesn't exist on it, which `flutter build web` correctly refused to compile). It does **not** functionally test the deployed app (login flow, data loading, navigation) — that's a manual pass in a browser after deploy, or a future addition if this needs to run unattended.

## Client app's Firebase Hosting config

`Multi-Store-Client-App/firebase.json` and `.firebaserc` are committed (as of this pipeline being built) — they previously existed only on the original dev machine, gitignored, so a fresh clone had no way to deploy at all. Neither file contains a secret (project id and hosting site names are already public via the deployed URLs themselves); Admin's repo already commits its equivalent files, so this makes the two consistent.
