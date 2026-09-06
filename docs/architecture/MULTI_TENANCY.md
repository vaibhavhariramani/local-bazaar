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

Role is stored as a plain string on `Users/{uid}.userType`, read by each app's own client-side route/UI gating and independently re-derived (not just trusted) in Admin's `firestore.rules`. **Status: Planned** — this is not yet backed by Firebase custom claims; a compromised or miswritten `Users` doc currently grants privilege directly. See `SECURITY.md`.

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

## Tenant isolation — what's enforced today

- `Shops/{id}`, `Products/{id}`, storefront config: writes gated by `isShopOwner(shopId)` (re-derived server-side from `Shops/{shopId}.shopAdmin`, never trusted from a client-supplied path segment) or platform/staff roles.
- `OnlineOrders`: a customer reads/creates only their own (`customerUid`); a shop's staff reads/writes orders for their own shop implicitly through the app's own shop-scoped queries (the rule itself grants any staff account broad access — see `SECURITY.md` for the planned tightening of `isStaff()` to also check shop ownership on `OnlineOrders`, not just staff-ness).
- Everything not explicitly matched falls through to a fail-closed catch-all (`allow read, write: if isStaff();`) rather than a fail-open default.

## Status: Planned

- Firebase custom claims replacing the client-writable `Users.userType` field as the authorization source.
- Scoping `isStaff()` write access on `OnlineOrders`/`Products`/`Bills` to the specific shop a staff member belongs to, rather than any staff account being able to touch any shop's data (currently, "staff" is a platform-wide trust boundary, not a per-shop one — a `SHOP_ADMIN` for Shop A can technically write to Shop B's `Products` doc since the rule only checks `isStaff()`, not shop ownership, on that collection).
