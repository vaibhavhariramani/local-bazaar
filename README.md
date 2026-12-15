<div align="center">

<img src="docs/banner.jpg" alt="Local Bazaar: local shops, online, delivered by local riders" width="100%">

<h3>An open-source, multi-store commerce platform for neighbourhood shops.<br>A shopping app, a merchant back office and a rider app on one Firebase backend.</h3>

[![CI](https://img.shields.io/github/actions/workflow/status/vaibhavhariramani/local-bazaar/ci.yml?branch=main&label=CI&logo=githubactions&logoColor=white&color=0F9D6C)](https://github.com/vaibhavhariramani/local-bazaar/actions/workflows/ci.yml)
[![Latest release](https://img.shields.io/github/v/release/vaibhavhariramani/local-bazaar?color=0F9D6C&logo=github)](https://github.com/vaibhavhariramani/local-bazaar/releases)
[![Downloads](https://img.shields.io/github/downloads/vaibhavhariramani/local-bazaar/total?color=0F9D6C&logo=github)](https://github.com/vaibhavhariramani/local-bazaar/releases)
[![License: MIT](https://img.shields.io/badge/license-MIT-064E3B)](LICENSE)
<br>
[![Flutter](https://img.shields.io/badge/Flutter-3.29%20%C2%B7%203.50-064E3B?logo=flutter&logoColor=white)](https://flutter.dev)
[![Platforms](https://img.shields.io/badge/platforms-Android%20%C2%B7%20iOS%20%C2%B7%20Web-064E3B)](#-get-the-app)
[![PRs welcome](https://img.shields.io/badge/PRs-welcome-34D399)](CONTRIBUTING.md)
[![Stars](https://img.shields.io/github/stars/vaibhavhariramani/local-bazaar?style=flat&color=34D399&logo=github)](https://github.com/vaibhavhariramani/local-bazaar/stargazers)

<a href="https://local-bazaar-shop.web.app"><img src="https://img.shields.io/badge/Try%20the%20web%20demo-0F9D6C?style=for-the-badge&logo=googlechrome&logoColor=white" alt="Try the web demo"></a>
<a href="https://github.com/vaibhavhariramani/delivery-app-using-flutter/releases/latest"><img src="https://img.shields.io/badge/Download%20APK-064E3B?style=for-the-badge&logo=android&logoColor=white" alt="Download APK"></a>
<a href="#-docker"><img src="https://img.shields.io/badge/Run%20with%20Docker-34D399?style=for-the-badge&logo=docker&logoColor=white" alt="Run with Docker"></a>

</div>

---

Local merchants often have good products and no real digital presence. Quick-commerce apps and big marketplaces own discovery, so a customer three streets from a good grocer can't find them online. **Local Bazaar** closes that gap without asking a merchant to become a software company: shops get a storefront and a back office, customers order from several nearby shops in one cart, and independent riders deliver.

This is the umbrella repository: platform docs, the landing page, the blog, deploy scripts and smoke tests, with the three apps wired in as **git submodules** that follow each app's `main`.

| App | Repository | For | Platforms |
| --- | --- | --- | --- |
| 🛍️ **Shop** | [multi-store-ecommerce-app](https://github.com/vaibhavhariramani/multi-store-ecommerce-app) | Customers | Android · iOS · Web |
| 🧑‍💼 **Admin** | [multi-store-ecommerce-admin](https://github.com/vaibhavhariramani/multi-store-ecommerce-admin) | Merchants and platform staff; owns the backend | Web (Android build available) |
| 🛵 **Rider** | [delivery-app-using-flutter](https://github.com/vaibhavhariramani/delivery-app-using-flutter) | Delivery partners | Android · iOS · Web |

## ✨ Features

| | Feature | Why it matters |
| :-: | --- | --- |
| 🏪 | **Self-service shop onboarding** | A merchant signs up, picks what they sell and where, adds a product and has a live storefront in minutes. |
| 🛍️ | **Storefront per shop** | Each shop designs its own home page, banners, navigation and pages in the admin panel; customers see it in the shop app. |
| 🛒 | **One cart across shops** | Customers order from several merchants at once; checkout creates one order per shop. |
| 🧾 | **Orders and counter billing** | Online orders plus in-store billing with barcode scanning and PDF bills. |
| 🚚 | **Rider dispatch** | Orders that are ready for pickup are pushed to online riders nearby; the server checks the delivery radius before assigning. |
| 🧑‍💼 | **Role hierarchy** | Super, country, region and shop admins, each scoped to what they own. |
| 🔔 | **Push notifications** | Firebase Cloud Messaging for riders and customers. |
| 🧪 | **Try it offline** | Every app ships a Docker demo with the Firebase emulators and realistic seeded data. |
| 🔐 | **Store isolation in the rules** | Each shop's orders and bills are locked to that shop by tested Firestore rules, not just the UI. |

## 📸 Screenshots

Real captures from each app's emulator demo, seeded with the same Jaipur marketplace (taken with Playwright at 2x; the scripts live in each app's `tool/screenshots`).

<div align="center">

| Shop: home | Shop: storefront | Shop: cart | Rider: deliveries | Rider: earnings |
| :-: | :-: | :-: | :-: | :-: |
| <img src="docs/screenshots/shop-home.jpg" width="150" alt="Customer app home"> | <img src="docs/screenshots/shop-store.jpg" width="150" alt="A shop's storefront"> | <img src="docs/screenshots/shop-cart.jpg" width="150" alt="Cart with cash on delivery"> | <img src="docs/screenshots/rider-deliveries.jpg" width="150" alt="Nearby deliveries"> | <img src="docs/screenshots/rider-earnings.jpg" width="150" alt="Rider earnings"> |

| Admin: dashboard | Admin: online orders |
| :-: | :-: |
| <img src="docs/screenshots/admin-dashboard.jpg" width="400" alt="Shop dashboard"> | <img src="docs/screenshots/admin-orders.jpg" width="400" alt="Online orders"> |

</div>

<details>
<summary><b>🌙 Dark mode</b></summary>
<br>
<div align="center">

| Shop: home | Shop: cart | Rider: deliveries | Rider: earnings |
| :-: | :-: | :-: | :-: |
| <img src="docs/screenshots/shop-home-dark.jpg" width="170" alt="Customer home, dark"> | <img src="docs/screenshots/shop-cart-dark.jpg" width="170" alt="Cart, dark"> | <img src="docs/screenshots/rider-deliveries-dark.jpg" width="170" alt="Deliveries, dark"> | <img src="docs/screenshots/rider-earnings-dark.jpg" width="170" alt="Earnings, dark"> |

<img src="docs/screenshots/admin-dashboard-dark.jpg" width="640" alt="Admin dashboard, dark (work in progress)">

</div>
</details>

<details>
<summary><b>🖥️ More desktop screens</b></summary>
<br>
<div align="center">

<img src="docs/screenshots/admin-products.jpg" width="640" alt="Admin product catalogue"><br><br>
<img src="docs/screenshots/admin-storefront.jpg" width="640" alt="Admin storefront editor"><br><br>
<img src="docs/screenshots/shop-orders.jpg" width="200" alt="Customer order history"> <img src="docs/screenshots/rider-delivery-details.jpg" width="200" alt="Rider delivery details">

</div>
</details>

## 📲 Get the app

| App | Web | Android | iOS | Docker demo |
| --- | --- | --- | --- | --- |
| 🛍️ Shop | [local-bazaar-shop.web.app](https://local-bazaar-shop.web.app) | [Releases](https://github.com/vaibhavhariramani/multi-store-ecommerce-app/releases) | Build from source | `ghcr.io/vaibhavhariramani/multi-store-ecommerce-app` |
| 🧑‍💼 Admin | [local-bazaar-admin-panel.web.app](https://local-bazaar-admin-panel.web.app) | [Releases](https://github.com/vaibhavhariramani/multi-store-ecommerce-admin/releases) | n/a | `ghcr.io/vaibhavhariramani/multi-store-ecommerce-admin` |
| 🛵 Rider | [local-bazaar-delivery.web.app](https://local-bazaar-delivery.web.app) | [Releases](https://github.com/vaibhavhariramani/delivery-app-using-flutter/releases) | Build from source | `ghcr.io/vaibhavhariramani/delivery-app-using-flutter` |

APKs are built by each app's release workflow when a `v*` tag is pushed; no release has been published yet. The web apps are live and connected to the Local Bazaar Firebase project. Apps are not on Google Play or the App Store yet.

## 🐳 Docker

Each app has a self-contained demo image: the web build plus the Firebase emulators, seeded with the same sample marketplace. Run one at a time (they share the emulator ports):

```bash
docker run --rm -p 8601:8601 -p 9099:9099 -p 8080:8080 ghcr.io/vaibhavhariramani/multi-store-ecommerce-app    # shop:  localhost:8601, customer@example.com / demo1234
docker run --rm -p 8600:8600 -p 9099:9099 -p 8080:8080 ghcr.io/vaibhavhariramani/multi-store-ecommerce-admin  # admin: localhost:8600/login, owner@example.com / demo1234
docker run --rm -p 8602:8602 -p 9099:9099 -p 8080:8080 ghcr.io/vaibhavhariramani/delivery-app-using-flutter   # rider: localhost:8602, rider@example.com / demo1234
```

This repository's own image serves the landing page and blog: `docker run --rm -p 8080:80 ghcr.io/vaibhavhariramani/local-bazaar`. Images are published from each repo's `main` by its container workflow.

## 🛠️ Build from source

```bash
git clone --recurse-submodules https://github.com/vaibhavhariramani/local-bazaar.git
cd local-bazaar
git submodule update --init --recursive   # if you cloned without submodules
```

Then follow the app's own README. Each one has a copy-paste offline setup (emulators plus seed) and the steps to connect your own Firebase project:

- [Shop: build from source](https://github.com/vaibhavhariramani/multi-store-ecommerce-app#%EF%B8%8F-build-from-source) (Flutter 3.50)
- [Admin: build from source](https://github.com/vaibhavhariramani/multi-store-ecommerce-admin#%EF%B8%8F-build-from-source) (Flutter 3.29.2, pinned by `flutter_dashboard`)
- [Rider: build from source](https://github.com/vaibhavhariramani/delivery-app-using-flutter#%EF%B8%8F-build-from-source) (Flutter 3.50)

All three share one Firebase project; the admin panel repository deploys the Firestore rules, indexes and Cloud Functions. To build, smoke-test and deploy the three web apps together:

```bash
./scripts/deploy-web.sh              # build, smoke-test and deploy all three
./scripts/deploy-web.sh --build-only # build and smoke-test only
cd e2e && npm install && npx playwright test   # smoke tests against the deployed apps
```

## 🧭 How it works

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
├── e2e/                        Playwright smoke tests against the deployed web apps
├── scripts/deploy-web.sh       build, smoke-test and deploy all three web apps
├── Dockerfile                  landing page image (nginx)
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
**The clever part:** the three apps never talk to each other. They coordinate only through order documents in Firestore, and the order's `status` field is the whole protocol: the shop moves it to `ready_for_pickup`, a Cloud Function pushes it to riders in range, `acceptDelivery` assigns exactly one rider inside a transaction, and the customer app just listens. Shop scoping (`shopId` on every order, product and bill) is enforced by the shared, tested security rules, so a new client, or a modified one, can't widen what it sees.

## 🗺️ Roadmap

- [x] One Firebase project for all three apps
- [x] Delivery app rewrite (GetX, FCM, pickup and delivery flow, earnings)
- [x] Landing page and blog
- [x] Offline Docker demos, CI and real screenshots for every app
- [ ] Online payments (Razorpay)
- [ ] In-app account deletion in the shop and rider apps (store requirement)
- [ ] Order cancellation
- [ ] Store releases with the new app ids
- [ ] Admin panel off `flutter_dashboard` so all apps build on current Flutter
- [ ] Security hardening (see [SECURITY.md](SECURITY.md))

## 🤝 Contributing

Read [CONTRIBUTING.md](CONTRIBUTING.md) and the [Code of Conduct](CODE_OF_CONDUCT.md). Most changes belong in an app's own repository; the [Sync submodules](.github/workflows/sync-submodules.yml) workflow then moves the pointer here within the hour. Docs, the landing page and the blog are edited here directly. Start with [ARCHITECTURE.md](ARCHITECTURE.md) and [docs/development/GIT_SUBMODULES.md](docs/development/GIT_SUBMODULES.md).

## 🔐 Privacy & security

- No API key, Firebase config file, service account or keystore is committed in any of the repos; generated config files are git-ignored and CI reads them from secrets.
- Riders share location only while online; customers' addresses go only to the shop and rider handling their order.
- Known findings and their status are tracked openly in [SECURITY.md](SECURITY.md), including keys that still need rotating.
- Found a vulnerability? Please report it privately, as described in [SECURITY.md](SECURITY.md).

## 📄 License

[MIT](LICENSE) © 2026 Vaibhav Hariramani. See [CHANGELOG.md](CHANGELOG.md) for what's new.

---

<div align="center">

**If this project helps you, please give it a ⭐. It helps others find it.**

<a href="https://github.com/vaibhavhariramani/local-bazaar/stargazers"><img src="https://img.shields.io/github/stars/vaibhavhariramani/local-bazaar?style=for-the-badge&color=0F9D6C&logo=github" alt="Star on GitHub"></a>

Made with ❤️ in 🇮🇳 by [Vaibhav Hariramani](https://github.com/vaibhavhariramani)

</div>
