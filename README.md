<div align="center">

<img src="docs/banner.jpg" alt="Local Bazaar: customer app, admin panel and rider app" width="100%">

# Local Bazaar

**Local shops, online. Delivered by local riders.**<br>
A multi-store commerce platform: merchants get an online storefront, customers discover and order from shops nearby, and independent riders deliver. Three Flutter apps, one Firebase backend.

[![Shop](https://img.shields.io/badge/shop-live-0F9D6C?logo=firebase&logoColor=white)](https://local-bazaar-shop.web.app)
[![Admin](https://img.shields.io/badge/admin-live-0F9D6C?logo=firebase&logoColor=white)](https://local-bazaar-admin-panel.web.app)
[![Delivery](https://img.shields.io/badge/delivery-live-0F9D6C?logo=firebase&logoColor=white)](https://local-bazaar-delivery.web.app)
[![License](https://img.shields.io/badge/license-all%20rights%20reserved-F4A261.svg)](LICENSE)
<br>
[![Flutter](https://img.shields.io/badge/Flutter-GetX-02569B?logo=flutter&logoColor=white)](https://flutter.dev)
[![Firebase](https://img.shields.io/badge/Firebase-Firestore%20·%20Functions%20·%20FCM-FFCA28?logo=firebase&logoColor=black)](https://firebase.google.com)
[![Playwright](https://img.shields.io/badge/e2e-Playwright-2EAD33?logo=playwright&logoColor=white)](e2e/)
[![Platforms](https://img.shields.io/badge/platforms-Android%20%7C%20iOS%20%7C%20Web-264653)](#-the-three-apps)

<a href="https://local-bazaar-shop.web.app"><img src="https://img.shields.io/badge/▶%20Shop%20now-0F9D6C?style=for-the-badge" alt="Open the shop"></a>
<a href="https://local-bazaar-admin-panel.web.app"><img src="https://img.shields.io/badge/Open%20your%20shop-264653?style=for-the-badge" alt="Open the admin panel"></a>
<a href="https://local-bazaar-delivery.web.app"><img src="https://img.shields.io/badge/Ride%20with%20us-E76F51?style=for-the-badge" alt="Open the rider app"></a>

</div>

---

Local merchants often have good products and no real digital presence. Quick-commerce apps and large marketplaces dominate discovery, and a customer three streets from a good grocer has no way to find them online. Local Bazaar closes that gap without asking a merchant to become a software company.

This repository is the umbrella: platform documentation, the landing page, the blog, deploy scripts and end-to-end tests, with the three apps wired in as **git submodules**.

## ✨ Features

| | Feature | What it does |
| :-: | --- | --- |
| 🏪 | **Self-service shop onboarding** | A merchant signs up, picks what they sell and where, adds a product and has a live storefront in minutes. |
| 🛍️ | **Storefront per shop** | Each shop designs its own home page, banners, navigation and pages in the admin panel; customers see it in the shop app. |
| 🛒 | **One cart across shops** | Customers order from several merchants at once; checkout creates one order per shop. |
| 🧾 | **Orders and counter billing** | Online orders plus in-store billing with barcode scanning and PDF bills. |
| 🚚 | **Rider dispatch** | Orders that are ready for pickup are pushed to online riders nearby; the server checks the delivery radius before assigning. |
| 🧑‍💼 | **Role hierarchy** | Super, country, region and shop admins, each scoped to what they own. |
| 🔔 | **Push notifications** | Firebase Cloud Messaging for riders and customers. |
| 🧪 | **End-to-end tests** | Playwright checks that all three web apps boot, render and stay visually stable. |

## 📸 Screenshots

Captured from the live web builds on 2026-12-10.

<div align="center">

| Customer: home | Customer: sign in | Rider: sign in |
| :-: | :-: | :-: |
| <img src="docs/screenshots/shop-home-mobile.png" width="220" alt="Customer app home with categories and nearby shops"> | <img src="docs/screenshots/shop-mobile.png" width="220" alt="Customer app sign-in"> | <img src="docs/screenshots/delivery-mobile.png" width="220" alt="Rider app sign-in"> |

<details open>
<summary><b>🖥️ Admin panel (shop owners)</b></summary>
<br>
<img src="docs/screenshots/admin-desktop.png" width="80%" alt="Admin panel landing page with dashboard preview">
</details>

<details>
<summary><b>🖥️ Customer app on desktop</b></summary>
<br>
<img src="docs/screenshots/shop-desktop.png" width="80%" alt="Customer app sign-in on desktop">
</details>

</div>

## 👥 Who it's for

- **Merchants** who want to sell online without building their own site.
- **Customers** who would rather buy from shops in their own neighbourhood.
- **Riders** who want delivery work close to home.
- **Operators and developers** who want to run, study or extend a complete multi-store platform on Flutter and Firebase.

## 📦 The three apps

| App | Role | Repository (submodule) | Live |
|---|---|---|---|
| [Multi-Store-Admin-Panel](Multi-Store-Admin-Panel) | Merchants and platform admins | [multi-store-ecommerce-admin](https://github.com/vaibhavhariramani/multi-store-ecommerce-admin) (`main`) | [admin](https://local-bazaar-admin-panel.web.app) |
| [Multi-Store-Client-App](Multi-Store-Client-App) | Customers | [multi-store-ecommerce-app](https://github.com/vaibhavhariramani/multi-store-ecommerce-app) (`main`) | [shop](https://local-bazaar-shop.web.app) |
| [Multi-Store-Delivery-App](Multi-Store-Delivery-App) | Riders | [delivery-app-using-flutter](https://github.com/vaibhavhariramani/delivery-app-using-flutter) (`main`) | [delivery](https://local-bazaar-delivery.web.app) |

Each app is a normal, independently cloneable repository with its own README covering setup, Android, web and branding. Submodules do not update themselves; read [docs/development/GIT_SUBMODULES.md](docs/development/GIT_SUBMODULES.md) before changing app code from inside this repo.

## 🏗 Architecture

```mermaid
flowchart TB
    subgraph People
        M(("Merchant"))
        C(("Customer"))
        R(("Rider"))
    end

    subgraph Apps["Flutter apps (GetX)"]
        A["Admin Panel<br/>web first"]
        S["Customer App<br/>Android · iOS · web"]
        D["Delivery App<br/>Android · iOS · web"]
    end

    subgraph FB["Firebase project: vaibhav-s-ecommerce-app"]
        Auth["Authentication"]
        FS[("Cloud Firestore<br/>Shops · Products · OnlineOrders<br/>Items · Users · Riders · Regions")]
        ST[("Cloud Storage")]
        FN["Cloud Functions<br/>acceptDelivery · notifyNearbyRiders<br/>invitations · campaigns"]
        FCM["Cloud Messaging"]
        H["Hosting<br/>3 sites"]
    end

    M --> A
    C --> S
    R --> D
    A & S & D --> Auth & FS
    A & S --> ST
    D -- accept --> FN
    FN --> FS
    FN --> FCM --> D
    H -. serves web builds .-> A & S & D
```

Order lifecycle: `placed → confirmed → preparing → ready_for_pickup → rider_assigned → picked_up → out_for_delivery → delivered` (or `cancelled`). See [docs/architecture/ORDER_LIFECYCLE.md](docs/architecture/ORDER_LIFECYCLE.md), [MULTI_TENANCY.md](docs/architecture/MULTI_TENANCY.md), [DELIVERY_RADIUS.md](docs/architecture/DELIVERY_RADIUS.md) and the full audit in [CURRENT_ARCHITECTURE.md](docs/architecture/CURRENT_ARCHITECTURE.md).

```
local-bazaar/
├── Multi-Store-Admin-Panel/    submodule: admin panel, Firestore rules, Cloud Functions
├── Multi-Store-Client-App/     submodule: customer app
├── Multi-Store-Delivery-App/   submodule: rider app
├── docs/                       architecture, deployment, development guides
├── landing-page/               public marketing site and /blogs
├── blog/                       engineering write-ups
├── e2e/                        Playwright tests against the deployed web apps
├── scripts/deploy-web.sh       build, smoke-test and deploy all three web apps
├── ARCHITECTURE.md  SECURITY.md  CONTRIBUTING.md
```

## 🧰 Tech stack

| Layer | Technology |
|---|---|
| Apps | Flutter, Dart 3, GetX |
| Backend | Firebase Authentication, Cloud Firestore, Cloud Storage, Cloud Functions (Node 20), Cloud Messaging, Hosting |
| Maps and location | OpenStreetMap (`flutter_map`), `geolocator` |
| Testing | `flutter test` in each app, Playwright in `e2e/` |
| CI/CD | GitHub Actions in the admin repo; `scripts/deploy-web.sh` for all three web apps |

## ✅ Prerequisites

- Git, with submodule support.
- Flutter with Dart 3. The admin panel currently needs **Flutter 3.29.2**; check each app's README for its own range.
- Node.js 20 and the Firebase CLI (`npm install -g firebase-tools`).
- Android Studio or Xcode for mobile builds.

## 🎯 Flutter and Dart compatibility

Checked on 2026-12-10 with `flutter build web --release`:

| App | Dart constraint | Flutter 3.29.2 | Flutter 3.50.2 |
|---|---|---|---|
| Admin panel | `>=3.0.6 <4.0.0` | ✅ builds | ❌ 10 compile errors (`flutter_dashboard`, theme APIs) |
| Customer app | `>=3.0.6 <4.0.0` | not checked | ✅ builds |
| Delivery app | `>=3.0.6 <4.0.0` | ✅ builds | ❌ fails in the locked `google_fonts` 4.0.4 |

Android and iOS builds were not part of this check.

## 🔥 Firebase setup

All three apps share one Firebase project. The admin panel repository owns the backend: `firestore.rules`, `firestore.indexes.json` and `functions/` are deployed from there. To stand up your own copy:

1. Create a Firebase project (Blaze plan, for Cloud Functions) and enable Authentication, Firestore, Storage and Cloud Messaging.
2. From `Multi-Store-Admin-Panel/`, deploy the rules, indexes and functions.
3. In each app folder, run `flutterfire configure --project=<your-project-id>` to generate that app's config.
4. Create three Hosting sites if you want the web builds (`firebase hosting:sites:create <name>`) and update each app's `.firebaserc`.

## ⚙️ Environment configuration

There is no shared `.env`. Each app keeps its Firebase client config in generated files (`lib/firebase_options.dart`, `google-services.json`, `GoogleService-Info.plist`), and the admin app reads `USE_EMULATOR` with `--dart-define` for tests. The deploy script needs only a logged-in Firebase CLI with Hosting access. Secrets for CI live in GitHub repository secrets, never in files.

## 💻 Run locally

```bash
git clone --recurse-submodules https://github.com/vaibhavhariramani/local-bazaar.git
cd local-bazaar
# already cloned without submodules?
git submodule update --init --recursive

cd Multi-Store-Client-App && flutter pub get && flutter run
```

Run the end-to-end tests against the deployed apps:

```bash
cd e2e && npm install && npx playwright test
```

## 🤖 Build for Android

The submodules are the open-source multi-store apps. Local Bazaar's builds apply the Local Bazaar brand from [brands/](brands/) and a private Firebase config at build time:

```bash
scripts/build-delivery.sh ~/lb-private/delivery appbundle --release   # rider app, com.vaibhav.localbazaar.rider
```

In CI, run the **Build Local Bazaar Delivery** workflow. It reads the Firebase config and signing key from repository secrets. The customer and admin apps will follow the same pattern.

## 🌐 Run on the web

```bash
./scripts/deploy-web.sh              # build, smoke-test and deploy all three
./scripts/deploy-web.sh --build-only # build and smoke-test only
```

The rider app's web build is for testing and dispatchers: browsers only share location while the tab is in the foreground. See [docs/deployment/WEB.md](docs/deployment/WEB.md).

## 🎨 Branding

The brand green is `#0F9D6C`. Each app's public brand (name, store IDs, colours, icon) is in [brands/](brands/README.md); the open-source apps carry a generic default brand of their own. The landing page styles are in [landing-page/](landing-page/).

## 🤝 Contributing

Read [CONTRIBUTING.md](CONTRIBUTING.md). Most changes belong in an app's own repository; this repo then bumps the submodule pointer.

## 🗺️ Roadmap

- [x] Repository and architecture audit
- [x] Git submodule setup
- [x] One Firebase project for all three apps
- [x] Delivery app rewrite (GetX, FCM, pickup and delivery flow, earnings)
- [x] Landing page and blog
- [x] Web deployment pipeline for all three apps
- [ ] Admin panel redesign: storefront sub-screens and settings still open
- [ ] Customer app redesign: categories, search and checkout polish still open
- [ ] Online payments (Razorpay, in review)
- [ ] Security hardening (see [SECURITY.md](SECURITY.md))
- [ ] Store releases with the new app ids
- [ ] Performance work
- [ ] Authenticated end-to-end tests

## ⚠️ Known limitations

- Cash on delivery only until the Razorpay work is merged.
- No order cancellation flow in any app yet.
- No in-app account deletion in the customer and rider apps yet, which the app stores require.
- Submodule pins follow each app's `main` automatically: the [Sync submodules](.github/workflows/sync-submodules.yml) workflow runs every hour, so a pull request merged in any app repo shows up here within the hour. Run it by hand from the Actions tab to sync at once.

## 🔗 Related projects

- [multi-store-ecommerce-admin](https://github.com/vaibhavhariramani/multi-store-ecommerce-admin): admin panel and shared backend.
- [multi-store-ecommerce-app](https://github.com/vaibhavhariramani/multi-store-ecommerce-app): customer app.
- [delivery-app-using-flutter](https://github.com/vaibhavhariramani/delivery-app-using-flutter): rider app.
- [E-commerce-Android-App](https://github.com/vaibhavhariramani/E-commerce-Android-App): native Kotlin + Compose shopping app on the same Firestore schema.

## 📄 Licence and security

- **Licence:** see [LICENSE](LICENSE). All rights reserved by the author.
- **Security:** findings and their status are tracked in [SECURITY.md](SECURITY.md). Please report new vulnerabilities privately to the maintainer rather than in a public issue.

<div align="center">
<br>
Made with ❤️ in 🇮🇳 by <a href="https://github.com/vaibhavhariramani">Vaibhav Hariramani</a>
</div>
