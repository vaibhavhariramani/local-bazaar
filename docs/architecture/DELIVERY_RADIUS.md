# Delivery Radius

The rule: a rider can only accept a delivery when the distance from their last known location to the shop is within the configured radius (default 50km, platform-wide).

## Why this isn't a Firestore security rule

Firestore's rules language supports `math.sqrt`, `math.pow`, `math.abs` — but no `sin`, `cos`, or `atan2`. A proper great-circle (haversine) distance calculation needs trigonometry the rules engine simply doesn't have. A flat-earth approximation without `cos(latitude)` either over- or under-counts longitude distance depending on how far from the equator the platform operates, which isn't a tradeoff worth making for a security boundary. So the radius check runs in a Cloud Function, which has a full JS math library, not in `firestore.rules`.

## The actual enforcement point: `acceptDelivery`

`firestore.rules` deliberately does **not** let a rider set their own `riderId` on an `OnlineOrders` doc — the allowed rider update fields are `status`, `pickedUpAt`, `deliveredAt`, `DateOfDelivery` only (see `docs/architecture/ORDER_LIFECYCLE.md`). The only way an order gets assigned to a rider who assigned themself is the `acceptDelivery` callable Cloud Function (`Multi-Store-Admin-Panel/functions/index.js`), which:

1. Confirms the caller is signed in and has `userType: 'RIDER'`.
2. Reads the rider's last known location from `Riders/{uid}.location`. No location on file → rejected (`failed-precondition`).
3. Reads the order; rejects if it's already claimed (`riderId` set) or not `ready_for_pickup`.
4. Reads the shop's `latitude`/`longitude` (stored as strings on `Shops/{shopId}`, parsed to floats).
5. Computes haversine distance rider → shop. Rejects if it exceeds the configured radius.
6. Assigns the order inside a Firestore transaction that re-reads `riderId` at write time — closing the race window if two riders tap "Accept" within milliseconds of each other.

Because this runs with the Admin SDK (server-side, bypasses `firestore.rules` entirely), a modified or reverse-engineered client cannot skip the distance check the way it could if "accept" were just a direct Firestore write gated by a rule.

Staff can still assign a rider directly from the Admin panel's order detail screen (`order_details.dart`) — that path is trusted via `isStaff()` and intentionally does not re-run the radius check, since a human staff member assigning a specific rider is a deliberate override, not a rider self-selecting nearby work.

## Configurable radius

`PlatformConfig/delivery.radiusKm` (Firestore doc, publicly readable, writable only by a platform admin) overrides the 50km default without a redeploy. **Status: Planned** — per-shop radius overrides (the spec asks "should the radius be configurable per store/platform?") aren't implemented; today it's platform-wide only. If a shop-level override is needed later, `acceptDelivery` would check `Shops/{shopId}.deliveryRadiusKm` before falling back to the platform default.

## Coordinates

| Whose | Where stored | Type |
|---|---|---|
| Rider | `Riders/{uid}.location.{latitude,longitude}` | numbers, written by the Delivery app itself (owner-write only, see `firestore.rules`) |
| Shop | `Shops/{shopId}.{latitude,longitude}` | **strings** (inherited from the existing schema — see `docs/architecture/CURRENT_ARCHITECTURE.md`), parsed with `parseFloat` wherever used |
| Customer | `OnlineOrders/{orderId}.{latitude,longitude}` | numbers, written by the Client app at checkout |

## Real-time push when work becomes available

`notifyNearbyRidersOnReadyForPickup` (Firestore trigger on `OnlineOrders` update) fires when an order's status becomes `ready_for_pickup`, computes the same haversine distance against every rider with `Riders/{uid}.isOnline == true`, and sends FCM to whichever of those riders are within radius and have a saved `fcmToken`. This is the actual implementation of the FCM push the original Delivery app's README claimed but never sent — see `CURRENT_ARCHITECTURE.md`.

Capped at 200 online riders per query today; if the online-rider pool grows large enough for that to matter, the fix is a geohash-scoped query (e.g. `geoflutterfire`-style) on `Riders`, not raising the limit.

## Edge cases

- **Rider has no location on file**: `acceptDelivery` rejects with a clear message rather than treating "no location" as "anywhere" (fail closed, not open).
- **Shop has no parseable lat/lng**: rejected rather than silently treated as distance-zero.
- **Two riders accept simultaneously**: the transaction's re-read of `riderId` ensures exactly one wins; the loser gets a `failed-precondition` error to show as "already claimed."
- **Rider goes offline mid-delivery**: `isOnline` only gates the *notification* fan-out and the "nearby available orders" feed's eligibility — it does not un-assign an already-accepted delivery. An offline rider can still complete a delivery they already accepted.
- **Stale location**: `Riders/{uid}.location` is only as fresh as the last write from the Delivery app's location service (movement-threshold + interval based — see the app's `RiderService`). A rider who traveled far since their last update could be accepted for a delivery based on a stale position. Acceptable for now; a max-age check on the location timestamp is a reasonable future hardening if this proves to matter in practice.
