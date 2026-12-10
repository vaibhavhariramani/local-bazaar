# Local Bazaar

<p>
  <a href="https://local-bazaar-shop.web.app"><img alt="Shop live" src="https://img.shields.io/badge/shop-live-12a06b?logo=firebase&logoColor=white"></a>
  <a href="https://local-bazaar-admin-panel.web.app"><img alt="Admin live" src="https://img.shields.io/badge/admin-live-12a06b?logo=firebase&logoColor=white"></a>
  <a href="https://local-bazaar-delivery.web.app"><img alt="Delivery live" src="https://img.shields.io/badge/delivery-live-12a06b?logo=firebase&logoColor=white"></a>
  <img alt="Flutter" src="https://img.shields.io/badge/Flutter-GetX-02569B?logo=flutter&logoColor=white">
  <img alt="Firebase" src="https://img.shields.io/badge/Firebase-Firestore%20%7C%20Functions%20%7C%20FCM-FFCA28?logo=firebase&logoColor=black">
</p>

A multi-store local commerce platform: independent local merchants get an online storefront, customers discover and order from nearby stores, and independent riders deliver. One shared Firebase backend, three Flutter apps.

## Screenshots

Captured from the live web builds on 2026-12-10.

| Customer app: home | Customer app: sign in | Rider app: sign in |
|---|---|---|
| <img src="docs/screenshots/shop-home-mobile.png" width="240" alt="Customer app home with categories and nearby shops"> | <img src="docs/screenshots/shop-mobile.png" width="240" alt="Customer app sign-in"> | <img src="docs/screenshots/delivery-mobile.png" width="240" alt="Rider app sign-in"> |

**Admin panel (shop owners)**

<img src="docs/screenshots/admin-desktop.png" width="820" alt="Admin panel landing page with dashboard preview">

**Customer app on desktop**

<img src="docs/screenshots/shop-desktop.png" width="820" alt="Customer app desktop sign-in">

## The problem

Local merchants often have good products and no real digital presence. Quick-commerce apps and large marketplaces dominate discovery, and a customer standing three streets from a good grocer has no way to find them online. Local Bazaar exists to close that gap without asking a merchant to become a software company.

## The three apps

| App | Role | Repo (submodule) |
|---|---|---|
| [Multi-Store-Admin-Panel](Multi-Store-Admin-Panel) | Merchant/admin platform — products, orders, storefront, billing, team | [VDS-Admin-Panel-Ecommerce-App](https://github.com/vaibhavhariramani/VDS-Admin-Panel-Ecommerce-App) (`getx-architecture`) |
| [Multi-Store-Client-App](Multi-Store-Client-App) | Customer shopping app — discover stores, order, track | [Ecommerce-App-using-Flutter-and-Firebase](https://github.com/vaibhavhariramani/Ecommerce-App-using-Flutter-and-Firebase) (`getx_Architecture`) |
| [Multi-Store-Delivery-App](Multi-Store-Delivery-App) | Delivery rider app — accept, pick up, deliver, earn | [delivery-app-using-flutter](https://github.com/vaibhavhariramani/delivery-app-using-flutter) (`main`) |

Each is a real, independently-cloneable repository, wired into this master repo as a **git submodule** — see [docs/development/GIT_SUBMODULES.md](docs/development/GIT_SUBMODULES.md) before touching any app's code from inside this master repo. Submodules do not auto-sync; that document explains exactly what does and doesn't happen automatically.

## Live

| App | URL |
|---|---|
| Admin Panel | https://local-bazaar-admin-panel.web.app |
| Client App | https://local-bazaar-shop.web.app |
| Delivery App | https://local-bazaar-delivery.web.app |

Delivery's web build exists mainly for testing and desktop/dispatcher use — live GPS tracking only runs while the browser tab is foregrounded, since there's no background-location equivalent on web. See [docs/deployment/WEB.md](docs/deployment/WEB.md) for the full caveat, and for the `scripts/deploy-web.sh` pipeline that builds and deploys all three web apps above.

## Architecture at a glance

```mermaid
graph TD
    Admin[Admin Panel<br/>Merchants]
    Client[Client App<br/>Customers]
    Rider[Delivery App<br/>Riders]

    Admin --> FB[(Firebase Project<br/>vaibhav-s-ecommerce-app)]
    Client --> FB
    Rider --> FB

    FB --> Auth[Authentication]
    FB --> FS[Firestore]
    FB --> Storage[Cloud Storage]
    FB --> Fns[Cloud Functions]
```

All three apps target one Firebase project — the Delivery app was migrated onto it (it previously ran on a separate project entirely). See [docs/architecture/CURRENT_ARCHITECTURE.md](docs/architecture/CURRENT_ARCHITECTURE.md) for the full audit history.

## Documentation

- [ARCHITECTURE.md](ARCHITECTURE.md) — system-level architecture and design decisions
- [docs/architecture/](docs/architecture/) — current-state audit, target architecture, multi-tenancy, data model, order lifecycle, performance
- [docs/firebase/](docs/firebase/) — Firebase project setup, Firestore schema, security rules, auth
- [docs/development/](docs/development/) — local dev setup, git submodule workflow, debugging
- [docs/deployment/](docs/deployment/) — Android/iOS/Web/Firebase deployment
- [SECURITY.md](SECURITY.md) — security audit findings and remediation status
- [CONTRIBUTING.md](CONTRIBUTING.md) — how to contribute across the master repo and submodules
- [blog/](blog/) — engineering write-ups on how this is built (also published at [/blogs](landing-page/blogs/) on the landing page)
- [landing-page/](landing-page/) — the public marketing site
- [e2e/](e2e/) — Playwright end-to-end tests against the deployed web apps

## Getting started

```bash
git clone --recurse-submodules https://github.com/vaibhavhariramani/local-bazaar.git
cd local-bazaar
```

If you already cloned without `--recurse-submodules`:

```bash
git submodule update --init --recursive
```

Each app is a normal Flutter project once its submodule is checked out — `cd Multi-Store-Admin-Panel && flutter pub get`, etc. See [docs/development/LOCAL_DEVELOPMENT.md](docs/development/LOCAL_DEVELOPMENT.md) for Firebase configuration each app needs before it will run.

## Status

This repository is under active restructuring. `docs/architecture/CURRENT_ARCHITECTURE.md` documents the as-found state of all three apps as of the Phase 1 audit; anything described elsewhere in these docs that isn't yet true of the code is explicitly marked `Status: Planned`.

## Roadmap

1. ~~Repository + architecture audit~~
2. ~~Git submodule setup~~
3. ~~Firebase project consolidation (Delivery app onto the shared project)~~
4. Admin panel UX redesign (dashboard, product management, orders/billing/customers, Team & Permissions done; Storefront's sub-screens, Settings deeper polish still open)
5. Client app UX redesign (Blinkit-style patterns; persistent mini-cart bar done; categories/search/checkout polish still open)
6. ~~Delivery app rewrite (GetX architecture, FCM, pickup/delivery flow, earnings, profile)~~
7. Performance optimization
8. Security hardening (Firestore rules, secret remediation)
9. Documentation completion
10. ~~Landing page~~ (hero, how-it-works, merchant/customer/rider sections, blog at `/blogs` — see [landing-page/](landing-page/))
11. ~~Blog series~~ (3 posts published: Shopify/Admin, Blinkit/Client, Uber Eats geolocation/Delivery — see [blog/](blog/))
12. Testing and validation (Playwright e2e suite covers boot/render/console-errors/responsive/visual-regression for all 3 web apps — see [e2e/](e2e/); authenticated flows still need manual coverage or real test credentials)
13. ~~Web deployment pipeline (Admin + Client + Delivery → Firebase Hosting)~~

## License

See [LICENSE](LICENSE).
