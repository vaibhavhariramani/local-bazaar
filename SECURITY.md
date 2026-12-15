# Security

This document tracks security findings across all three Local Bazaar apps and their remediation status. It is kept current as work progresses — an entry marked `Fixed` means the fix has landed in the relevant app's repo, not just been planned.

Reporting a new vulnerability: please **do not open a public issue**. Use [GitHub private vulnerability reporting](https://github.com/vaibhavhariramani/local-bazaar/security/advisories/new) (or the same page on the affected app's repo), or contact the maintainer through the details on [their GitHub profile](https://github.com/vaibhavhariramani). You should get a reply within a week.

## Findings from the Phase 1 audit (2026-09-06)

### Committed credentials / keys

| Finding | App | Location | Status | Notes |
|---|---|---|---|---|
| Hardcoded Google Maps API key | Client | `lib/constants/constants.dart` | Code fixed 2026-12-10 · **rotation pending** | The constant was unused (nothing in the app referenced it), so it was deleted rather than moved to `--dart-define`. The key is still in git history: **rotate or delete it in Google Cloud Console.** |
| Hardcoded AWS AppSync GraphQL API key + endpoint | Client | `lib/constants/constants.dart` | Code fixed 2026-12-10 · **rotation pending** | Both constants were unused and are deleted (the old `graphQl/` folder was already gone). **Delete the key in the AppSync console** (Settings → API keys); it remains in history. |
| Hardcoded Google Maps/Directions API key (x2) | Delivery | `lib/live_tracking.dart`, `android/app/src/main/AndroidManifest.xml` | Code fixed (Delivery rewrite) · **rotation pending** | Verified 2026-12-10: no Maps key and no `live_tracking.dart` on `main`. The old keys are in history: **rotate or delete them in Google Cloud Console.** |
| Firebase Storage URLs with embedded access tokens pointing at unrelated legacy projects (`your-firebase-project`, `atus-kart`) | Admin | `lib/app/widgets/components/import_button.dart`, `lib/app/modules/orders/views/onlineorders.dart` | Fixed | Removed in Admin commit `ebbd864` (sample CSV is now an inline `data:` URI). Verified 2026-12-10: no reference to either bucket left on `main`. |
| Unauthenticated CSV bulk-upload endpoint (AWS API Gateway) | Admin | `lib/services/data_service.dart` (`uploadCSV`) | Fixed | `uploadCSV` was deleted in Admin commit `4782f02`; the bulk import now parses the CSV in the browser, and any product it saves goes through Firestore under the shop-scoped `Products` rules below. Nothing calls the AWS endpoint any more; **shut the API Gateway stage down in AWS** so it can't be called directly. |
| Customer location sent to a legacy AWS endpoint | Client | `lib/services/data_service.dart` (`_getAllOfferMagazines`) | Open (found 2026-12-10) | On every home-screen load the app sends the customer's GPS coordinates to an unauthenticated legacy API Gateway URL (`…/magzine_test`) to fetch "offer magazines". It still feeds the home screen, so it wasn't removed in this pass. Move magazines into Firestore (or drop the feature) and stop sending location to that host. |
| Plaintext test-account credentials in `credentials.txt` | Client | repo root | No action needed | Confirmed **not tracked in git** (untracked local file). Recommend the file stay out of the repo; no rotation needed unless the accounts it lists are real production accounts. |

**On rotation:** deleting a key from the current codebase does not remove it from git history — anyone who clones the repo can still find it in an old commit. Keys already committed and pushed (all of the above) should be treated as compromised and rotated/restricted in the relevant console (Google Cloud Console for Maps keys, AWS IAM for the AppSync key) regardless of when the code fix lands. This requires access to those consoles and is not something that can be done from inside this repository.

### Firestore / backend

| Finding | Status | Notes |
|---|---|---|
| Client and Delivery repos carry no `firestore.rules` of their own | Fixed by decision | Admin's `firestore.rules` is the single source of truth for the shared project, and its header now says so. It is tested against all three apps' access patterns in `tests/rules/firestore.rules.test.mjs` (`npm run test:rules` in the Admin repo). |
| Role came from a client-writable `Users/{uid}.userType` field | Code fixed 2026-12-10 · **rules deploy pending** | **This was exploitable:** the old rules' recursive catch-all (`match /{document=**} { allow read, write: if isStaff(); }`) is OR'ed with every other rule, so it overrode the `Users` self-escalation check. Any account that signed up as `SHOP_ADMIN` could set its own `userType` to `ADMIN` and read every user's profile (confirmed in the emulator against the old rules). Fix: `userType` is now locked. A user can give themselves only a self-service role (`CUSTOMER`, `SHOP_ADMIN`, `RIDER`) and can never set `permissions`. Only `ADMIN`/`SUPERADMIN` can grant any other role. The catch-all now matches only top-level collections with no rule of their own, so it can't override anything. **Why locked rules, not custom claims:** the rules read the role from the doc on every request, so revoking a role takes effect at once. Claims would stay in a user's ID token for up to an hour after a change, and moving to claims would need a backfill plus a token refresh in all three apps. Claims are still worth adding later as a performance optimisation. |
| Delivery app: no Firestore rules at all in its own repo | Fixed | Delivery now targets the shared project (`vaibhav-s-ecommerce-app`) and its single rules file — see `docs/architecture/MULTI_TENANCY.md`. |
| `isStaff()` grants any staff account write access to any shop's `Products`/`Bills`/`OnlineOrders`, not just their own shop's | Code fixed 2026-12-10 · **rules deploy pending** | `SHOP_ADMIN` is self-service, so it is now a per-shop role everywhere. A shop admin can read and write `Products`, `Bills`, `OnlineOrders`, `Items` and storefront config only for shops where they are `shopAdmin` or in `additionalAdmins`. They can't move a doc into another shop, edit another shop's `Shops` doc, change `shopAdmin`/region/moderation fields on their own shop, or switch a restricted shop back on. They also lose access to the platform-wide `Users` directory (the Customers page now lists only customers who ordered from their shop), `InvitedUsers`, and other internal collections. They may send `mail` only to their own sign-in address (closes a spam/phishing route through the Trigger Email extension), and may notify only their own shop's customers. `COUNTRY_HEAD`/`MERCHANT` still manage every shop: region scoping needs a `regionId` on `Users` and is a follow-up. New customer orders must start as `placed` with no rider and point at a real shop. |

### Authentication (found and fixed while debugging a live login failure, 2026-09-06)

| Finding | Status | Notes |
|---|---|---|
| `globalLogin()` (Google/Facebook/phone sign-in) called `_checkUser()`, hardcoded to always `return true` regardless of whether a Firestore `Users` doc existed for the signed-in uid | Fixed | Any successful Firebase Auth sign-in via these providers was treated as a valid login, but the "success" path (`refreshUserDetails`) only ever built a bare `Users(fullname: ...)` object — no role, no permissions, never an actual Firestore read. Net effect: a real security-relevant check was faked, though the practical outcome was fail-closed-by-accident (no role → zero nav routes) rather than fail-open. Now uses the same real `Users/{uid}` lookup (`fetchUserDetails`) the email/password path already used correctly, and rejects with an accurate message (signing the user back out) if no matching team-member doc exists. |
| Web Google sign-in's failure path was `catch (e) { print(e); }` — any real error (popup blocked, unauthorized domain, network failure) was silently discarded and replaced with a hardcoded `'User not found'` message shown to the user regardless of the actual cause | Fixed | This is what was actually reported as a bug ("Google login says user not found") — the real cause was an unauthorized domain (below), not a missing account. Now surfaces the real `FirebaseAuthException` code/message. |
| Firebase Auth's authorized domains list never had Admin's deployed Hosting domain (`local-bazaar-admin-panel.web.app`) added | Fixed | Checked/updated via the Identity Platform Admin API (no `firebase.json` control for this) — see `docs/deployment/WEB.md`'s "Gotcha" section. This alone would block every OAuth-based sign-in method on that domain, independent of the app-level bug above. |
| Admin's Hosting config was missing the `Cross-Origin-Opener-Policy: same-origin-allow-popups` header `signInWithPopup` needs on browsers with a strict default COOP policy | Fixed | Client's config already had this; Admin's didn't. Added to both of Admin's hosting targets. |

### Data integrity (found and fixed while debugging a live blank-orders-table report, 2026-09-07)

| Finding | Status | Notes |
|---|---|---|
| `Orders.fromJson()` assigned Firestore's `total` field (an `integerValue`, which deserializes to a Dart `int`) directly into a `double?` field, throwing a runtime `TypeError` on every real order | Fixed | The throw happened inside `fetchOnlineOrdersUsingShopId()`'s per-document loop, which only had an *outer* try/catch — so the exception silently discarded the entire orders list after the first document, not just the malformed one. The Online Orders table was blank for every shop, not a data-scoping bug. Fixed by parsing as `(data['total'] as num?)?.toDouble()` (accepts either `int` or `double`) and wrapping each `Orders.fromJson()` call in its own try/catch, so one bad document can never again take down the whole list. This is the general risk pattern worth remembering when adding any new Firestore-backed list: a single unguarded cast inside a shared loop has blast radius far beyond the one bad document. |

### Already fixed (found during audit, not newly introduced)

- Admin's invitation-email flow previously had a bearer token and sender address hardcoded into the compiled Flutter Web bundle. This has already been moved server-side into a Cloud Function using Secret Manager (`defineSecret`) — confirmed by reading `functions/index.js` and the code comment documenting the change. No further action needed here; noted as the pattern to replicate for the other findings above.

## Store/tenant isolation

Firestore documents for shop-owned resources (`Products`, `Bills`, `OnlineOrders`) carry a denormalized `shopId` and are gated by Admin's Firestore rules (`isShopOwner`/`isStaff` helpers) rather than being nested under `stores/{storeId}/...`. This is a workable isolation model as long as every rule and every query consistently filters on `shopId` — see `docs/architecture/MULTI_TENANCY.md` (planned) for the full analysis of where this is and isn't currently enforced consistently across all three apps.

## What "Fixed" will mean going forward

An entry moves to `Fixed` only when: the vulnerable code is actually changed (not just documented), the fix is merged to the relevant app's tracked branch, and — for any exposed key — the key has been rotated/restricted at the provider, not merely removed from new commits.
