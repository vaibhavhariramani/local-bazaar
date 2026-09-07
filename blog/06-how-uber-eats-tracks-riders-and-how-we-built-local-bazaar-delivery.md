# How Uber Eats Tracks Riders — And How We Built the Same Thing Into Local Bazaar's Delivery App

The part of Uber Eats that feels like magic is the live dot moving toward your door. Under that dot is a much less glamorous problem: how do you know, at any moment, which of your riders is close enough to a given restaurant to actually take the order — without asking every rider's phone to scream its GPS position at your servers every second, which would be slow, expensive, and drain every rider's battery in an hour? [Multi-Store-Delivery-App](../Multi-Store-Delivery-App) has a genuinely working answer to that question, and it's smaller and more deliberate than it looks from the outside.

## The rider side: write less, not more

The naive version of rider tracking is "stream GPS, write every point to the database." That's wrong on purpose to avoid: it costs battery, it costs Firestore writes, and most of those points are useless — a rider standing still generates the same volume of noise as one actually moving toward a pickup.

[RiderService](../Multi-Store-Delivery-App/lib/services/rider_service.dart) writes location under two conditions only: the rider has moved at least a configured minimum distance (enforced by `Geolocator`'s own `distanceFilter`, so the OS throttles callbacks before our code even sees them), or a maximum interval has elapsed with no movement, so a stationary rider's "last seen" timestamp doesn't go stale forever:

```dart
_positionSub = Geolocator.getPositionStream(
  locationSettings: LocationSettings(
    accuracy: LocationAccuracy.high,
    distanceFilter: AppConstants.locationMinMovementMeters,
  ),
).listen((position) => _writeLocation(rider.uid, position, isOnline: true));
```

That's the entire "how do we know where the rider is" mechanism: no background isolate, no native background-location service — foreground GPS while the app is open, throttled by distance and time. It's simpler than Uber Eats' actual infrastructure, and it's simple on purpose: a rider's location only needs to be fresh enough to answer "is this rider close enough to accept this delivery," not fresh enough to animate a dot at 60fps.

## The part that actually matters: who's allowed to accept a delivery

Here's the piece that separates "we show a map" from "we built a dispatch system": when an order is ready for pickup, which rider gets to claim it, and how do you stop two riders from claiming the same order at the same instant?

That logic doesn't live on the rider's phone — it can't, because a modified client could just lie about its own distance. It lives server-side, in a Cloud Function called `acceptDelivery` ([functions/index.js](../Multi-Store-Admin-Panel/functions/index.js)), and the sequence is exactly what you'd want a delivery platform to enforce:

1. Confirm the caller is actually signed in as a rider.
2. Read that rider's last known location from Firestore — no location on file means the request is rejected outright, not treated as "could be anywhere."
3. Confirm the order is actually unclaimed and ready for pickup.
4. Compute real haversine (great-circle) distance from rider to shop — not a flat-earth approximation, because that under- or over-counts distance depending on latitude.
5. Reject if the rider is outside the delivery radius (50km platform-wide by default).
6. Assign the order **inside a Firestore transaction that re-reads the order's claim status at write time** — so if two riders tap "Accept" within milliseconds of each other, exactly one wins and the other gets a clear "already claimed" error instead of a silent data race.

Firestore's security-rules language can't do this itself — it has `sqrt`, `pow`, `abs`, but no `sin`/`cos`/`atan2`, so a real haversine calculation isn't expressible as a rule. That's precisely why this lives in a Cloud Function with the Admin SDK: it's the one place a client — modified, reverse-engineered, or just buggy — cannot skip the distance check the way it could if "accept" were a direct Firestore write gated only by a rule. The full reasoning, including how a stale rider location or an offline rider mid-delivery is handled, is written up in [docs/architecture/DELIVERY_RADIUS.md](../docs/architecture/DELIVERY_RADIUS.md).

## Push, not poll

The other half of "how does a rider even know work exists" is a Firestore trigger, `notifyNearbyRidersOnReadyForPickup`, that fires the moment an order flips to `ready_for_pickup`: it runs the same haversine check against every currently-online rider and sends an FCM push to whichever ones are in range. On the rider's phone, that arrives through the same `RiderService`, which also handles the case where the app is open in the foreground — FCM doesn't auto-show a banner while the app is active, so a small in-app snackbar covers that gap instead of leaving an online rider unaware that new work just appeared.

## What this isn't, and why that's fine

This is not Uber's actual routing engine — there's no ETA prediction, no multi-stop batching, no dynamic re-routing around traffic. What it is: a correct, race-safe, radius-gated dispatch system built on tools a small team can actually run — Firestore, Cloud Functions, FCM — instead of a custom geospatial backend. The interesting engineering in a delivery app isn't the map; it's making sure two riders can't both get paid for the same delivery, and that a rider three cities away can't accept an order at a shop they'll never reach. That's the part we actually built, and it's server-enforced, not just UI-enforced — which is the difference that matters.
