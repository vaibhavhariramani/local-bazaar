# How Shopify Works — And How I Built Local Bazaar Admin to Take a Local Business Online

A neighborhood grocer or a small bakery doesn't need "an app." They need a way to say: here's what I sell, here's what I have in stock, here's how you order it, and here's how I get paid — without hiring a developer to build any of that. That's the actual problem Shopify solved for millions of small merchants, and it's the same problem [Multi-Store-Admin-Panel](../Multi-Store-Admin-Panel) solves for the merchant side of Local Bazaar.

## What Shopify actually is, underneath the marketing

Strip away the marketing language and Shopify is three things stacked on top of each other:

1. **A multi-tenant data layer.** Millions of merchants, one platform, each merchant's products/orders/customers completely isolated from every other merchant's, even though it's all sitting in shared infrastructure.
2. **A storefront rendering engine.** A merchant picks a theme, drops sections onto a page (hero banner, featured products, collection grid), and Shopify renders that as a real public website — without the merchant touching HTML.
3. **An operations dashboard.** Behind that public storefront is a private admin surface where the merchant manages inventory, watches orders come in, and changes prices — and none of that private surface is visible to a shopper.

The trick that makes it all work is that #2 and #3 are separate views over the *same* underlying data, and #2 only ever shows what the merchant has explicitly published. That separation is what lets a merchant redesign their storefront without breaking their live store while they do it.

## The same three things, in our code

Local Bazaar Admin is that same shape, built with Flutter/GetX against Firebase instead of Shopify's Ruby stack. Concretely:

**Multi-tenancy.** Every shop-owned Firestore document — products, orders, bills — carries a `shopId`. There's no per-merchant database; isolation is a query filter (`where('shopId', isEqualTo: shopId)`), not a separate schema. It's a deliberate choice, not an oversight — see [docs/architecture/MULTI_TENANCY.md](../docs/architecture/MULTI_TENANCY.md) for why a flat-with-tenant-key model was judged good enough without the operational cost of per-tenant databases.

**The storefront engine is a real draft/publish pipeline**, not a settings form. [StorefrontService](../Multi-Store-Admin-Panel/lib/services/storefront_service.dart) reads and writes two separate Firestore documents per shop — `Shops/{shopId}/Storefront/draft` and `.../published` — and a merchant can edit branding, theme colors, button styles, fonts, banners, and page sections freely in the draft without any customer seeing a thing:

```dart
Future<bool> publish(String shopId) async {
  final draftSnap = await _storefrontDoc(shopId, 'draft').get();
  // ...snapshots draft onto `published` — the Client App only ever
  // reads `published`, so nothing goes live until this runs.
}
```

That one line — Client App only reads `published` — is the whole trick Shopify's theme editor relies on too. [StorefrontConfig](../Multi-Store-Admin-Panel/lib/models/storefront/storefront_config.dart) models the theme itself: primary/secondary/accent colors, a closed list of button styles (`rounded`/`pill`/`square`) and font families, so the Client App only ever has to render known values instead of parsing arbitrary CSS. There's a real theme editor here (`storefront_appearance_view.dart`, `storefront_banners_view.dart`, `storefront_navigation_view.dart`, `storefront_pages_view.dart`), a live preview (`storefront_preview_view.dart`), and a store-code system (`storefront_service.dart`'s `reservedStoreCodes` list and `_storeCodePattern`) so each merchant gets a clean, unique, URL-safe slug for their storefront — the same idea as `yourstore.myshopify.com`, just simpler.

**The operations dashboard** is everything else in the app: product management, the orders table, billing, a customer list, and a Team & Permissions screen so a shop owner can bring on staff without handing over their own login. None of it is visible outside the admin app; the storefront a customer sees is served entirely from the Client App reading `published` data.

## What's genuinely different from Shopify — on purpose

Shopify is a platform for *any* kind of store, sold on top of generic ecommerce. Local Bazaar Admin is narrower by design: it assumes the merchant is a *local* business — a shop with a physical address, opening hours, and a delivery radius — because the other two apps in this system (Client, Delivery) are built around "what's near me right now," not "browse the internet's catalog." A merchant here isn't just getting a storefront; they're becoming discoverable to customers standing a few streets away, and getting a rider network to actually reach them. That's the "make your offline business online" part — the storefront is necessary but not the whole point.

It's also honest about what it isn't yet. There's no payments platform, no app marketplace, no theme marketplace — this is one theme, configurable, not an ecosystem of installable themes. The [README's roadmap](../README.md) tracks what's shipped versus still open; the storefront's sub-screens and deeper settings polish are explicitly still in progress. The goal was never to out-build Shopify. It was to take the one idea that actually matters for a corner-shop owner — *turn what you already sell into something people can find and order online* — and build exactly that, without the years of surface area Shopify has that a local merchant will never touch.
