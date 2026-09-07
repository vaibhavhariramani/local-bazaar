# Current Architecture — Phase 1 Audit

Status: **as-found**, before any Local Bazaar changes. Written from direct inspection of the three source trees on 2026-09-06. Where a claim in an existing README/DESIGN doc doesn't match the code, that's called out explicitly — this document reports what actually exists, not what was intended.

Source trees audited:
- Admin: `C:\Projects\flutter\VDS\VDS admin panel\VDS-Admin-Panel-Ecommerce-App\getx architecture _ google login\VDS-Admin-Panel-Ecommerce-App` (git repo, branch `getx-architecture`)
- Client: `C:\Projects\flutter\VDS\VDS ecommerce app\getx architecture`
- Delivery: `C:\Projects\flutter\VDS\VDS Delivery App\getx_architecture`

---

## 1. Firebase project topology — critical finding

The three apps are **not** all on one Firebase project today:

| App | Firebase project | Notes |
|---|---|---|
| Admin | `vaibhav-s-ecommerce-app` | Hosting targets: `admin-panel` (legacy) + `local-bazaar-admin` (new). CI workflow comments reference a *second* project, `ecommerce-26b18` (site `vishal-store-admin`), used by other branches not in this checkout. |
| Client | `vaibhav-s-ecommerce-app` | `.firebaserc` hosting target `client-app` → site `local-bazaar-shop`. Matches Admin. |
| Delivery | `ecommerce-26b18` | Different project entirely from Admin/Client's primary project. Matches the *secondary* project referenced in Admin's CI comments — so it's possible `ecommerce-26b18` was an earlier shared project that Admin/Client migrated away from and Delivery never followed. |

**This means the "one shared Firebase backend" premise of Local Bazaar does not hold yet.** The delivery app cannot read `Shops`, `Users`, or `OnlineOrders` written by Admin/Client because it's pointed at a different project. This has to be resolved (project consolidation + data/auth migration) before any cross-app feature (order → rider assignment, shared auth, shared roles) can work. This is flagged as a decision point below.

## 2. Firestore data model (as it exists, merged across apps that share `vaibhav-s-ecommerce-app`)

Flat top-level collections with a denormalized tenant key (`shopId`, increasingly also `regionId`/`Country`) — **not** nested under `stores/{storeId}/...`:

- `Shops` — store profile, `shopAdmin` (owner uid), `regionId`/`Country`, lat/lng **stored as strings**, `brandColor`, currency, license dates.
- `Shops/{shopId}/Storefront/{draft|published}` — per-shop white-label config (the most mature/recently-built part of the schema).
- `StoreCodes/{code}` → `shopId` — slug reservation for storefront URLs.
- `Regions`, `Countries` — hierarchy above Shops.
- `Category` / `ShopCategories` — two different, inconsistently-used category collections (Admin only reads `Category`, as a dropdown source, no CRUD; rules reference `ShopCategories`, which the client app writes/reads instead). These are two separate, unreconciled category systems.
- `Products` — `shopId`, `regionId`/`Country` denormalized, `barcode` (doubles as app-level id — fragile), `dealType`, `isPublished`, `availableFrom`/`expiresOn`.
- `Banners` — home carousel.
- `OnlineOrders` — real orders from client checkout; one doc **per shop** when a cart spans multiple shops. `DeliveryBoy` field exists but is always empty (no assignment logic anywhere).
- `Items` — order line items, **top-level with an `orderID` back-reference**, not a subcollection of `OnlineOrders`. Same flat pattern in the delivery app's `Items` collection — consistent at least.
- `Orders` — legacy/unused-by-client collection, explicitly noted in Admin's rules comments as "not currently written by the client app."
- `Bills` / `BillLineItem` — Admin POS/billing, separate from `OnlineOrders`.
- `Users` — one collection for **all** account types (staff and customers), discriminated by `userType`. No `role` field is ever set by the client app itself (roles are Admin-only vocabulary).
  - `Users/{uid}/Favorites`, `Users/{uid}/Addresses` — client-app-owned subcollections.
- `InvitedUsers`, `ActivityLogs`, `Notifications` — Admin-side team/audit/notification collections.
- `Employee` — read by both Admin (`fetch_data.dart`, unbounded `.snapshots()`, no visible writer) and the Delivery app (rider profile, project `ecommerce-26b18` — a **different, disconnected** `Employee` collection since it's a different project).

**Notifications are Firestore-polled, not push, everywhere.** No app actually delivers FCM push despite `firebase_messaging` being a dependency in both Client and Delivery — tokens are fetched and logged but never persisted or used.

## 3. Authentication & authorization

- All three apps use Firebase Auth directly (email/password everywhere; Google + Facebook in Admin and Client; phone OTP in Client only). Delivery now has Google sign-in too, and — as of the self-service rider onboarding flow — email/password sign-up: a brand-new account (no `Users/{uid}` doc yet) is routed to an in-app onboarding flow instead of being rejected outright, and finishes by writing its own `Users/{uid}` doc with `userType: 'RIDER'`. Staff can still provision a rider account out-of-band the old way; onboarding is an additional path, not a replacement. Notably, this self-service path has no identity verification or staff review step — `firestore.rules` already permitted a user to write their own `Users` doc with no restriction on `userType`, so onboarding is the first legitimate use of a write that was already technically possible, not a new permission.
- **No custom claims anywhere** (verified: zero hits for `customClaims`/`setCustomUserClaims`/`getIdTokenResult` across all three repos). Role/authorization is a plain Firestore field, `Users/{uid}.userType`, trusted by both the client-side route gating **and** mirrored server-side in Admin's `firestore.rules` (`isStaff()`/`isPlatformAdmin()` re-derive the same field). This is workable but fragile: a compromised or miswritten `Users` doc directly grants privilege, and there's no cryptographic binding between the token and the role.
- Admin's role model (`UserType` enum): `ADMIN`, `COUNTRY_HEAD`, `MERCHANT` (mislabeled — actually "Region Admin"), `SHOP_ADMIN`, `AFFILIATES`, `CUSTOMER` — 6 roles, not the 7 described in Admin's own README (README is stale).
- Admin also has a real, granular string-keyed **permission system** (`products.read`, `orders.write`, `pos.access`, etc., with per-role defaults and an optional per-user override array) — but it's wired to exactly one call site (POS access gating) and has **no UI** to view/edit a user's permissions. It's backend plumbing today, not a working feature.
- Admin sign-up is broken by design: `AuthService.register()`, `_checkUser()`, `_saveUser()` are all stubs that return hardcoded values — the "create account if new" path for Google/Facebook social login is dead code.
- Delivery has zero role/hierarchy concept — it's a single flat rider identity type.

## 4. Location / "nearby" / delivery-radius logic

This is close to a blank slate, contrary to what a "quick-commerce + delivery radius" platform needs:

- **Client "nearby stores"**: `DataService.getAllNerbyShops()` does `collection('Shops').limit(50).get()` — no geo filter of any kind. There's a user-adjustable `locationRadius` setting (`GetStorage`-persisted) that is **set but never read** by any query — changing it has zero effect. Shop lat/lng are stored as strings, not `GeoPoint` or geohash, which blocks a real geo-query without a data migration.
- **Delivery app**: no location is ever written to Firestore/RTDB at all. No haversine/distance/radius code exists anywhere in the repo. Orders are shown to a rider purely via a pre-existing `deliveryBoy == uid` field match — there is no assignment mechanism, no "nearby jobs" feed, no accept/claim flow.
- **The 50km delivery-radius rule (spec §24) has no existing implementation to build on in any of the three apps.** This is new functionality, not a refactor.

## 5. GetX / architecture per app

| | Admin | Client | Delivery |
|---|---|---|---|
| Actually uses GetX | Yes — modular, `bindings/controllers/views` per feature, ~20 modules | Yes — modular, same convention, plus a more disciplined newer `storefront/` module layered on an older `dashboard/` tree | **No.** Folder is named `getx_architecture` and branch is `getx-architecture`, but `get` isn't even a pubspec dependency. Flat 9-file `lib/`, raw `StatefulWidget`s, `Navigator.push`/`MaterialPageRoute`, a single global `DataProvider` singleton. |
| Services/repositories | 5 separate services each redeclaring their own `FirebaseFirestore` field; CRUD split awkwardly across "verb" services (fetch/create/update) rather than per-collection repositories | `GetxService` singletons (`DataService`, `UserService`, `LocationService`, etc.), reasonably centralized | None — one `DataProvider` god-object with 5 stream methods |
| Notable | Newest module (`storefront/`) is materially better-written than the rest — visible two-era split | Visible AWS-Amplify-era leftovers (`amplifyUser` naming, dead GraphQL query file, dead AWS API Gateway offer-magazine integration) alongside a modern Firebase-only layer | `lib/data.dart` is a 337-line grab-bag containing ~11 model classes for a *different app's* domain (products/cart/offers) that are entirely dead code here |

**Recommendation flagged for Phase 4/6, not decided yet:** the Delivery app needs an actual GetX restructure (matching its siblings and its own branch name/README claims) — this isn't "migrating away from GetX," it's implementing the GetX architecture the branch already claims to have. Also needs its own Firebase project migration first (see Decision Points).

## 6. Feature completeness

**Admin** — dashboard (real, uses real order data; rebuilt since this audit was first written — see §7), product management (consolidated into one module since this audit was first written — see §7), order management (implemented; filters/search/status color-coding added since — see §7), storefront/white-label config (most mature module, has its own Cloud Functions backfill), billing/POS (implemented), team invitations (implemented, email sent via Cloud Function with a secret-manager token — correctly not hardcoded; a genuine "Team & Permissions" screen now exists too — see §7), permissions UI (**built** — `lib/app/utilities/team/`, checkbox editor over `Users/{uid}.permissions`, previously editable only by hand in the Firestore console). **Still missing or stubbed:** category CRUD (read-only dropdown, no create/edit/delete anywhere), a "Deletion Status" module whose Approve/Reject buttons are empty no-ops and whose controller has a literal `//TODO: Implement DeletionStatusController`.

**Client** — search (client-side, debounced, but only over already-fetched/limited data), categories, product listing, cart (local-only, `GetStorage`, no server sync), checkout (COD only, no payment gateway), order placement (works, splits multi-shop carts into one order per shop), order tracking (realtime status field, no timeline/rider location), addresses (full CRUD), favorites (full CRUD). **Missing:** store pickup option (delivery is hardcoded everywhere), any coupon/discount-code engine (deals are just a `dealType` enum on Product), working FCM push.

**Delivery** — order list (real, reads pre-assigned orders), live tracking map with a client-drawn route (real but one-shot, not turn-by-turn), mark-as-completed (works). **Missing:** online/offline toggle, nearby-order discovery, order acceptance/claiming, pickup confirmation, earnings tracking, rider profile screen (literal empty `Scaffold()` stub), working FCM push (dependency present, unused, despite README claiming it works).

## 7. Code quality highlights (see agent reports for full detail; kept short here)

- **Admin product management — consolidated.** What used to be 5 separate modules (Master List, Products Listing, Hot Deals, Published Products, Scheduled Products) — only 2 of which were actually reachable from navigation, one of which (Hot Deals) was fully dead with its nav slot silently serving Billing instead — is now one page, `lib/app/modules/products/product_management/`, with one card widget, one create/edit dialog, and status filter chips (All/Published/Scheduled/Hot Deals) computed from a single fetch. Bulk CSV upload remains a distinct capability in the old `products_listing/` module (accessed via a button on the new page), since it's a genuinely separate flow, not duplicated logic. Also fixed along the way: `Product.is_published` was hardcoded to always return `true` (the Master List page's publish-status badge and "Publish Now" button were non-functional as a result — every product always showed as published); the admin dashboard showed a hardcoded fake "21,459 Total Users" card with no backing data; and a "Performance" date-range dropdown/calendar picker whose `onChanged`/`onSelectionChanged` only called `print()` — all fixed, not just documented.
- Two unreconciled category collections (`Category` vs `ShopCategories`) — resolved by decision, not code change: `Category` classifies stores, `ShopCategories` classifies products within a store. See `MULTI_TENANCY.md`.
- ~200 lines of commented-out nav items left in `app_pages.dart` — still present; not touched in this pass.
- Client: dead AWS Amplify/AppSync code (a 331-line orphaned GraphQL query file), `Product.id` derived from a `barcode` field rather than the Firestore doc id (fragile identity), debug `print()`s dumping full document maps in production parse paths.
- Delivery: `home.dart`/`order.dart` are ~90% duplicate list-rendering code that should be one `OrderCard` widget; `order_details.dart` has ~200 lines of dead commented-out code sitting next to the widget it duplicates; `lib/data.dart` carries ~11 unused model classes from another app's domain.
- Common pattern across all three: Firestore collection name strings are hardcoded as literals at dozens of call sites rather than centralized as constants.

## 6a. Admin: Orders, Billing, Customers, Team — polish pass findings

- **Orders had a fully orphaned duplicate screen.** `onlineorders.dart` was a complete second implementation of the order list/table, never referenced from anywhere in the app (confirmed zero call sites) — deleted. The live table had its status color-coding logic present but commented out, no search, and no status filter at all; all three are now real.
- **A no-op "Create" button that would have crashed.** Orders' header wired `onCreateNew` to a getter (`isInviting`) hardcoded to return `null`, then called `.toggle()` on it — any admin who tapped it would have hit a null-check crash. There's no legitimate "create an order" action for an admin (orders originate from customer checkout), so the button was removed rather than wired to something.
- **A quick-view dialog with two mislabeled fields showing the same data.** The order detail popup had a line labeled "Email" and another labeled "Country," both actually displaying the order's `Address` field — neither an email nor a country field exists on an order. Fixed to show real, correctly-labeled fields.
- **A delete button that did nothing.** `onPressed: () {}` on the order list's delete icon — now a real confirmation dialog + Firestore delete.
- **Team & Permissions didn't exist as a screen at all**, despite the underlying `Permission`/`kDefaultPermissionsByRole` model existing since an earlier pass. The only two invite flows (Merchants, Shop Listing) each hardcode a single fixed role — there was no way to invite a Country Head or another platform Admin, and no way to grant/revoke an individual permission without editing Firestore by hand. Built as `lib/app/utilities/team/`, linked from Settings.

## 7a. Found, not fixed: Admin's discount field likely never reaches customers

While rebuilding the product form, found a cross-app pricing inconsistency that's out of scope to fix inside a UI pass (it touches live pricing data, not just presentation): Admin's product create/update (`DataService.CreateNewHotProduct`/`updateProductData`/`updateHotDealProductData`) write `price` (base price) and `discount` (intended as the offer/selling price) — it never writes an `mrp` field. Client's own sale-price display logic (`ProductCard._strikePrice`/`_discountPercent` in the Client repo) computes everything from `price` vs `mrp` and never reads `discount` at all. Net effect: whatever "offer price" an admin sets when creating/editing a product is stored in a field the customer-facing app never looks at — a product's discount as configured by the merchant likely never shows up as a strikethrough/percent-off to a shopper. **Status: Planned.** Fixing this means picking one canonical mapping (e.g. Admin's `price` → Client's `mrp`, Admin's `discount` → Client's `price`) and updating whichever side is wrong, plus a data backfill for existing products — deliberately not done as a drive-by fix here since it changes real pricing data.

## 8. Performance red flags (common across apps)

- Overfetch-then-filter-in-Dart is the dominant pattern: Admin pulls a shop's *entire* `Products` collection for three different screens (scheduled/published/master-list) and filters client-side instead of using compound `.where()` queries — explains why only 4 composite indexes exist for the whole app.
- Client's "nearby shops" query is functionally a random-50 fetch, not a geo query (see §4).
- Unbounded, non-`.limit()`'d queries are common: Admin's customer list (all customers, no paging), `Regions`/`Employee` unbounded live listeners; Client's per-shop/per-category product queries.
- Several undisposed stream subscriptions: Client's `OrdersController.onInit()` raw `.listen()` with no `onClose()`; Delivery's `live_tracking.dart` never cancels its location stream or overrides `dispose()` at all.
- Image loading is inconsistent everywhere: `cached_network_image` is used in most places but plain `Image.network` (no caching/sizing) still appears in several files per app.

## 9. Security findings (preliminary — full pass belongs in Phase 8 / `FIRESTORE_SECURITY.md`)

- Admin's `firestore.rules` (135 lines) is the only rules file that exists in any of the three repos and is reasonably structured (helper functions, role-derived checks, fail-closed catch-all). Client and Delivery repos carry **no rules files at all** — they depend on rules they can't see or verify from their own repo.
- Delivery has **no firebase.json, no rules, no indexes tracked anywhere** in its repo.
- Committed secrets found (client-embedded Firebase config keys are expected/normal and not the concern here):
  - Client: a live Google Maps API key and a leftover AWS AppSync GraphQL API key, both hardcoded in `lib/constants/constants.dart` and committed to git (its `.gitignore` also lists `google-services.json`/`GoogleService-Info.plist`/`firebase_options.dart` as ignored, but all three are already tracked — the ignore rules are currently ineffective).
  - Delivery: a Google Maps/Directions API key hardcoded twice in `live_tracking.dart` and again in `AndroidManifest.xml`.
  - Admin: two Firebase Storage download URLs with embedded access tokens pointing at **unrelated legacy Firebase projects** (`your-firebase-project`, `atus-kart`), and one unauthenticated AWS API Gateway CSV-upload endpoint hardcoded in `data_service.dart`.
  - Untracked local file `credentials.txt` in the Client repo root holds plaintext test-account passwords — confirmed **not** committed to git, but still a local hygiene issue worth a `.gitignore` entry going forward (it doesn't currently need one since it's untracked, but a stray `git add .` would catch it).
- Admin's Cloud Functions already correctly moved a previously-hardcoded invitation-email bearer token into Secret Manager — evidence the team has already been doing real remediation, not just accumulating debt.

## 10. Documentation vs. reality

- Every README (Admin, Client, Delivery) is stale relative to the code: role lists, "FCM notifies the rider," "turn-by-turn navigation," and "multi-chain store toggle" are all either partially or entirely aspirational.
- Admin's repo contains a 517-line `DESIGN.md` describing a fully-specified "Shopifi-inspired" black/cream marketing design system (Neue Haas Grotesk Display, Inter Variable, pill buttons, pricing tiers, cinematic hero) — **this does not match the actual app in any respect.** The real app is a Material/`google_fonts` Poppins admin dashboard built on the third-party `flutter_dashboard` package. This looks like a document written for a different (marketing-site) exercise and never applied. It should not be treated as the admin panel's design target without confirming that with the user (see Decision Points).
- Delivery's README claims features (FCM alerts, lat/lng-based routing, turn-by-turn directions) that don't exist in code at all — the most significant doc/code gap of the three.

---

## Decision points requiring product/business input before Phase 2+

1. **Firebase project consolidation.** Delivery runs on `ecommerce-26b18`; Admin/Client run on `vaibhav-s-ecommerce-app`. Making Local Bazaar a real shared-backend platform requires migrating Delivery to the shared project (new `google-services.json`/`GoogleService-Info.plist`, rider account re-creation or migration, re-pointing `firebase_options.dart`). This is a one-way-feeling, moderately risky migration — confirm before starting it.
2. **The stray Admin `DESIGN.md`.** Is this a genuine design north-star you want the admin redesign to move toward, or unrelated leftover content that should be deleted/ignored? It currently contradicts the "Shopify-familiar SaaS dashboard" brief in the task (which asks for a data-dense, functional commerce UI, not a cinematic marketing aesthetic).
3. **Two unreconciled category systems** (`Category` vs `ShopCategories`) — need a decision on which is canonical before building category CRUD in Admin.
4. **GitHub repo/submodule setup.** Per my operating rules, I'll confirm with you before creating the master GitHub repo, adding submodules pointing at the three existing GitHub URLs, or pushing anything — these are shared/external-state actions. Local scaffolding (docs, scripts, this repo's own git init) I can do without asking each time.

Everything else in this document is a direct, verifiable finding — proceeding to Phase 2 (submodule wiring) and Phase 3 (multi-tenancy/data-model target) can begin once the above are resolved.
