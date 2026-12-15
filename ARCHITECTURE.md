# Architecture

This is the system-level entry point. Detailed docs live under [docs/architecture/](docs/architecture/), the admin panel's [`firestore.rules`](https://github.com/vaibhavhariramani/multi-store-ecommerce-admin/blob/main/firestore.rules), [docs/development/](docs/development/), and [docs/deployment/](docs/deployment/) — this file is the map, not the territory.

## The product shape

Three Flutter apps, one Firebase backend, three sides of one marketplace:

```mermaid
graph TD
    Merchant[Merchant] -->|manages| Admin[Admin Panel]
    Customer[Customer] -->|shops via| Client[Client App]
    Rider[Rider] -->|delivers via| Delivery[Delivery App]

    Admin --> Firebase[(Shared Firebase Project)]
    Client --> Firebase
    Delivery --> Firebase

    Firebase --> Stores[Stores / Products / Categories]
    Firebase --> Orders[Orders]
    Firebase --> Users[Users / Roles]
```

Local Bazaar is not "another ecommerce app" — it's infrastructure for local commerce: a merchant gets a storefront and becomes locally discoverable, a customer finds and orders from stores actually near them, and a rider fulfills that order. See the roadmap in the [root README](README.md) for where each piece currently stands.

## Current vs. target

This project started from three separately-built Flutter apps with real, working functionality and real architectural debt — it is being evolved, not rewritten from scratch. Two documents anchor that distinction:

- [docs/architecture/CURRENT_ARCHITECTURE.md](docs/architecture/CURRENT_ARCHITECTURE.md) — what actually exists today, verified by reading the code (not the READMEs, which are in several places stale).
- `docs/architecture/TARGET_ARCHITECTURE.md` (planned) — where each app is heading and why, one section per major change.

Anything stated as fact in the target docs that isn't yet true of the shipped code is marked `Status: Planned`. If you find a doc claiming something works and it doesn't, that's a bug in the doc — file it.

## Firebase: one project, three apps

All three apps target a single Firebase project. As found in the Phase 1 audit, this wasn't actually true yet — the Delivery app was on a separate project (`ecommerce-26b18`) while Admin and Client shared `vaibhav-s-ecommerce-app`. Consolidating Delivery onto the shared project (new platform config files, rider account migration) is an active, tracked piece of work — see `docs/firebase/FIREBASE_SETUP.md` (planned) for the target state and the root README's roadmap for status.

## Multi-tenancy

Shop-owned resources (`Products`, `Bills`, `OnlineOrders`, etc.) are modeled as flat top-level Firestore collections carrying a denormalized `shopId` (increasingly also `regionId`/`Country`), rather than nested under `stores/{storeId}/...`. This was a deliberate choice already present in the inherited codebase and is being kept rather than migrated to a nested structure — see `docs/architecture/MULTI_TENANCY.md` (planned) for the isolation analysis and why a flat-with-tenant-key model was judged not to need restructuring.

Two category collections exist by design, not by accident: `Category` classifies **stores** (what kind of shop this is — grocery, bakery, pharmacy, etc.), and `ShopCategories` classifies **products within a store**. Both are canonical; they answer different questions.

## Authentication & authorization

Firebase Auth backs all three apps. Role/authorization today is a plain Firestore field (`Users/{uid}.userType`) rather than a Firebase custom claim — see [SECURITY.md](SECURITY.md) for why that's being hardened, and `docs/architecture/AUTHORIZATION.md` (planned) for the target model.

## Order lifecycle

One state machine, understood identically by all three apps (an order created by Client must mean the same thing to Admin and Delivery). See `docs/architecture/ORDER_LIFECYCLE.md` (planned) for the full state diagram and where each transition is triggered from.

## Why GetX, why not a rewrite

Admin and Client are already built on GetX with a real modular structure (`bindings/controllers/views` per feature) — that foundation is being kept and extended, not replaced. Delivery's repo is nominally on a `main` branch but doesn't actually use GetX (no `get` dependency, no controllers, just raw `StatefulWidget`s and `Navigator.push`) — its rewrite brings it in line with its siblings rather than introducing a new pattern. See the blog post on GetX (`blog/03-why-we-used-getx.md`, planned) for the reasoning in more depth.

## Non-goals

- Not migrating away from GetX in Admin or Client — no compelling technical reason to.
- Not restructuring Firestore from flat-with-`shopId` to nested `stores/{storeId}/...` — the flat model is scalable enough and a migration would touch every write path in all three apps for no functional gain.
- Not building a generic multi-vendor marketplace UI — the product point is *local* discovery, not "Amazon but with more sellers."
