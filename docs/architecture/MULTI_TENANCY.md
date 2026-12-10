# Multi-Tenancy

## Model: flat collections, denormalized `shopId`

Local Bazaar keeps the tenant model already present in the inherited codebase rather than migrating to nested `stores/{storeId}/...` paths: `Shops`, `Products`, `OnlineOrders`, `Bills` are all top-level collections, and every shop-owned document carries a `shopId` field (increasingly also `regionId`/`Country` for the region/country hierarchy above shops). This was a deliberate choice, not an oversight — a migration to nested paths would touch every read/write path in all three apps for no functional gain, since Firestore security rules and queries handle a denormalized tenant key just as well as a nested path.

```mermaid
graph TD
    Country --> Region
    Region --> Shop
    Shop -->|shopId| Product
    Shop -->|shopId| OnlineOrder
    Shop -->|shopId| Bill
    Shop -->|shopId, draft/published| Storefront
```

## Shop ownership: one primary admin, optional additional admins

`Shops.shopAdmin` is a single uid — the original model assumed exactly one admin per shop. Rather than migrate that field to an array platform-wide (touching every shop's data to support the, so far, one-off case of a shop needing two admins), `Shops.additionalAdmins` (an optional array, absent on every shop that predates it and defaulting to empty) was added alongside it. `isShopOwner()` in `firestore.rules` and `fetchShopId()` in the Admin app both check `shopAdmin` first (the common case, one query/comparison) and fall back to `additionalAdmins` only if that doesn't match. Every other shop is completely unaffected — this is additive, not a migration.

## Roles

| Role (`UserType`) | Scope | Notes |
|---|---|---|
| `ADMIN` | Platform-wide | "Super Admin" in the UI. |
| `COUNTRY_HEAD` | One country | "Country Admin". |
| `MERCHANT` | One region | Labeled "Region Admin" in the UI — the enum value stayed `MERCHANT` to avoid a data migration; see the doc-comment on `UserTypeLabel`. |
| `SHOP_ADMIN` | One shop | |
| `AFFILIATES` | Referral-only | "Referral Partner". |
| `CUSTOMER` | Own data only | |
| `RIDER` | Own profile + assigned deliveries | Added in this pass — see below. Does not use the Admin panel at all; the role exists so the Delivery app's Firestore access can be gated by the same rule helpers (`isRider()`) as every other role, instead of a separate, parallel authorization scheme. |

Role is stored as a plain string on `Users/{uid}.userType` and re-read by Admin's `firestore.rules` on every request. The field is locked: a user can give themselves only a self-service role (`CUSTOMER`, `SHOP_ADMIN`, `RIDER`), and only `ADMIN`/`SUPERADMIN` can grant anything else. See `SECURITY.md` for why this uses locked rules rather than custom claims.

## Categories — two, by design

`Category` and `ShopCategories` are two intentionally separate collections, not duplication to clean up:
- **`Category`** classifies **stores** — what kind of shop this is (grocery, bakery, pharmacy, ...).
- **`ShopCategories`** classifies **products within a store** — a shop's own product categories (produce, dairy, snacks, ...).

Admin currently only reads `Category` as a dropdown source with no CRUD screen; building that screen is separate, tracked work (see the root README roadmap) and should not be confused with merging the two collections.

## Riders

Added this pass, as part of migrating the Delivery app onto the shared Firebase project (`vaibhav-s-ecommerce-app`):

- **`Users/{uid}`** with `userType: 'RIDER'` — identity and role, same collection every other account type uses.
- **`Riders/{uid}`** (new, `Status: Planned` — no reader/writer exists yet, this is the reserved shape) — operational data that changes far more often than an identity profile: online/offline state, last known location, vehicle info, running earnings summary. Kept separate from `Users/{uid}` deliberately: a location ping shouldn't be a write to the same document that holds account identity, and staff oversight access to operational data is a different concern from account management.
- Firestore rules: a rider can read/write only their own `Riders/{uid}` doc; staff can read (not write) any rider's operational doc for oversight; `OnlineOrders` update access is scoped to a rider only touching an order where `riderId == request.auth.uid`, and only status/timestamp fields — see `docs/architecture/ORDER_LIFECYCLE.md`.

## Tenant isolation — what's enforced

Rules live in Admin's `firestore.rules` and are tested in `tests/rules/firestore.rules.test.mjs` (`npm run test:rules`).

- `SHOP_ADMIN` is self-service, so it is a per-shop role: `Products`, `Bills`, `OnlineOrders`, `Items` and storefront config are readable/writable only for shops where the caller is `shopAdmin` or in `additionalAdmins` (re-derived server-side from the `Shops` doc). Queries from a shop admin must filter on `shopId` (or `orderID` for `Items`), or Firestore rejects the whole query.
- `COUNTRY_HEAD` / `MERCHANT` manage every shop. `AFFILIATES` get read-only cross-shop views. `ADMIN` / `SUPERADMIN` get everything.
- `OnlineOrders`: a customer reads/creates only their own (`customerUid`), and a new order must start as `placed` with no rider. A rider reads and advances only orders assigned to them.
- The platform `Users` directory is readable only by oversight roles; a shop admin can read rider profiles but not customers or other staff.
- Collections without their own rule are manager-only. The catch-all is deliberately non-recursive, because Firestore ORs rules together and a recursive one would override every restriction above.

## Status: Planned

- Region scoping for `COUNTRY_HEAD` / `MERCHANT` (needs a `regionId` on their `Users` doc).
- Optionally mirror `userType` into custom claims to save the per-request role read.
