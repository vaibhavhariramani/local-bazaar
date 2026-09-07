# How Blinkit Works — And How Local Bazaar's Client App Connects You to Merchants Near You

Blinkit's whole pitch is one sentence: show me what's near me, right now, and let me get it fast. That sounds simple, but it rests on a specific piece of engineering most shopping apps don't bother with — the app has to know where *you* are, know where every store *is*, and only ever show you the ones close enough to matter. Everything else — the sticky cart bar, the category grid, the search box — is decoration on top of that one idea. [Multi-Store-Client-App](../Multi-Store-Client-App) is built around the same idea, for the same reason: Local Bazaar only makes sense if what you see is actually near you.

## The part that actually matters: proximity, not a product catalog

A generic ecommerce app shows you its whole catalog and lets you filter. A quick-commerce app inverts that — it decides what's even eligible to show you *before* you start browsing, based on where you're standing. That's the real architectural difference, and it's not a UI choice, it's a data-fetching one: the query has to run against your location first.

In our code, that's [DataService.getAllNerbyShops()](../Multi-Store-Client-App/lib/services/data_service.dart) — it pulls shop documents, then computes real distance from the customer's saved address (or live GPS) to every shop using `Geolocator.distanceBetween`, and keeps only what's within a configured radius:

```dart
final List<Shop> nearby =
    _withinRadius(listOfShops, originLat, originLng, _nearbyRadiusKm);
```

This is honest, not dressed up: the filtering happens client-side in Dart after fetching, not as a geo-indexed Firestore query (no geohashing). For a platform at this scale that's a completely reasonable tradeoff — it's real proximity math, computed correctly, just not the geo-sharded query you'd eventually want at Blinkit's actual scale. There's also a sane fallback: if literally nothing is within radius (say, you're testing from a city with no seeded shops yet), it falls back to a hardcoded region rather than showing an empty screen and calling it done.

## Cart behavior that respects the "local store" model

Here's a detail that's easy to get wrong: what happens when a customer's cart has items from two different shops? Blinkit-style apps generally don't let you check out across stores in one order, because fulfillment is per-store — one store, one pick, one delivery. Our [CartController.placeOrder()](../Multi-Store-Client-App/lib/app/modules/cart/controllers/cart_controller.dart) handles this by grouping cart items by `shopId` and writing **one order per shop**, even if it came from a single checkout tap:

```dart
// a cart spanning multiple shops is split into one order per shop
// because the admin panel scopes order queries to shopId
```

That's not an edge case we patched around — it falls directly out of how the Admin Panel is built (orders are scoped per shop, see the Shopify article), so the Client App has to respect that boundary at checkout time, not pretend a single order can belong to two merchants at once.

The persistent mini-cart — the "N items · ₹total → View cart" pill that sits above the bottom nav — is the other half of the Blinkit-style pattern: it's meant to be always visible while you're browsing, so adding to cart never interrupts what you're doing. It's a real, working widget ([mini_cart_bar.dart](../Multi-Store-Client-App/lib/widgets/mini_cart_bar.dart)), reactive to cart state, shown on Home/Categories/Search.

## What's real versus what's still simple

In the interest of not overselling this: search is client-side substring filtering over whatever's already loaded, debounced, with recent searches remembered — it's real and it works, but it's not a search index, and the code says so in its own comments. Checkout is cash-on-delivery only; there's no payment gateway wired in yet. Order tracking, though, is genuinely live — the orders screen listens to a Firestore snapshot stream filtered by the customer's own uid, so status changes made from the Admin Panel (see the delivery-assignment flow) show up on the customer's screen without a refresh.

None of this needs to be Blinkit's actual engineering — geohash-sharded proximity queries, dark-store inventory, ten-minute delivery SLAs. What it needs to prove is the one idea that makes local commerce work in an app: don't show a customer the internet's catalog, show them what's actually close enough to buy from. That's the part we built for real, and it's the part everything else in this app is downstream of.
