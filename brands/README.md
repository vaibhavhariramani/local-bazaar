# Local Bazaar brands

Local Bazaar's apps are the open-source multi-store apps (the submodules in
this repo) with a Local Bazaar brand applied at build time. Each folder here
holds one app's public brand: `brand.json` (name, store IDs, colours) and
its icon. Nothing in these folders is secret.

| Folder | App | Store ID |
|---|---|---|
| [`delivery/`](delivery/brand.json) | Local Bazaar Delivery (rider) | `com.vaibhav.localbazaar.rider` |

What stays private, and where:

- **Firebase client config** (`firebase_options.dart`, `google-services.json`,
  `GoogleService-Info.plist`): GitHub Actions secrets, or a folder outside
  this repo for local builds. It is git-ignored here.
- **Upload keystore and `key.properties`**: GitHub Actions secrets.
- **Server secrets** (service accounts, payment, SMS, email): Cloud Functions
  secrets only. Never in an app.

Firebase client config ends up inside every shipped app, so anyone with the
APK can read it. Keeping it out of git stops casual copying, but the real
protection is Firestore rules, App Check and API-key restrictions. See
[the rider app's BRANDING.md](https://github.com/vaibhavhariramani/delivery-app-using-flutter/blob/main/BRANDING.md).

## Build locally

```bash
scripts/build-delivery.sh ~/lb-private/delivery            # APK
scripts/build-delivery.sh ~/lb-private/delivery appbundle --release
```

## Build in CI

Actions > **Build Local Bazaar Delivery** > Run workflow, or push a
`delivery-v1.0.0` tag. The secrets it needs are listed at the top of
[`.github/workflows/build-delivery.yml`](../.github/workflows/build-delivery.yml).
