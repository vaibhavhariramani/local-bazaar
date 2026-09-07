# Security

This document tracks security findings across all three Local Bazaar apps and their remediation status. It is kept current as work progresses — an entry marked `Fixed` means the fix has landed in the relevant app's repo, not just been planned.

Reporting a new vulnerability: open an issue in this repo (or the specific app's repo if it's app-specific) rather than a public disclosure, since this repo is private but the three app repos may not all be.

## Findings from the Phase 1 audit (2026-09-06)

### Committed credentials / keys

| Finding | App | Location | Status | Notes |
|---|---|---|---|---|
| Hardcoded Google Maps API key | Client | `lib/constants/constants.dart` | Planned | Move to build-time injection (`--dart-define`) or a git-ignored config file; **rotate the key in Google Cloud Console** — removing it from HEAD does not remove it from git history. |
| Hardcoded AWS AppSync GraphQL API key + endpoint | Client | `lib/constants/constants.dart` | Planned | Dead code path (`graphQl/queries.dart` is unused) — delete both the key and the dead code rather than just hiding the key. |
| Hardcoded Google Maps/Directions API key (x2) | Delivery | `lib/live_tracking.dart`, `android/app/src/main/AndroidManifest.xml` | Planned | Being addressed as part of the full Delivery rewrite (see roadmap) — new code will read this from platform-appropriate secure config, not a Dart literal. |
| Firebase Storage URLs with embedded access tokens pointing at unrelated legacy projects (`your-firebase-project`, `atus-kart`) | Admin | `lib/app/widgets/components/import_button.dart`, `lib/app/modules/orders/views/onlineorders.dart` | Planned | These are stale placeholder assets, not this platform's data — replace with an asset hosted in this project's own Storage bucket. |
| Unauthenticated CSV bulk-upload endpoint (AWS API Gateway) | Admin | `lib/services/data_service.dart` (`uploadCSV`) | Planned | Needs either a real auth header (e.g. a Firebase ID token verified server-side) or migration to a Cloud Function using the existing `defineSecret` pattern already used for `sendInvitationEmail`. |
| Plaintext test-account credentials in `credentials.txt` | Client | repo root | No action needed | Confirmed **not tracked in git** (untracked local file). Recommend the file stay out of the repo; no rotation needed unless the accounts it lists are real production accounts. |

**On rotation:** deleting a key from the current codebase does not remove it from git history — anyone who clones the repo can still find it in an old commit. Keys already committed and pushed (all of the above) should be treated as compromised and rotated/restricted in the relevant console (Google Cloud Console for Maps keys, AWS IAM for the AppSync key) regardless of when the code fix lands. This requires access to those consoles and is not something that can be done from inside this repository.

### Firestore / backend

| Finding | Status | Notes |
|---|---|---|
| Client and Delivery repos carry no `firestore.rules` of their own | Planned | Only Admin's repo has a rules file; the other two apps depend on rules they can't see or verify. Rules should live in one place (see `docs/firebase/FIRESTORE_SECURITY.md`, planned) and be the single source of truth all three apps are built against. |
| No custom claims — role/authorization is a client-writable `Users/{uid}.userType` field, mirrored (not independently derived) in Firestore rules | Planned | A compromised or miswritten `Users` doc currently grants privilege directly. Target: move authoritative role to Firebase custom claims, set only by a trusted Cloud Function, with `Users.userType` becoming a denormalized display copy rather than the authorization source. Tracked as part of the multi-tenancy/authorization work. |
| Delivery app: no Firestore rules at all in its own repo | Fixed | Delivery now targets the shared project (`vaibhav-s-ecommerce-app`) and its single rules file — see `docs/architecture/MULTI_TENANCY.md`. |
| `isStaff()` grants any staff account write access to any shop's `Products`/`Bills`/`OnlineOrders`, not just their own shop's | Planned | "Staff" is currently a platform-wide trust boundary in the rules, not a per-shop one — a `SHOP_ADMIN` for one shop can technically write another shop's `Products` doc since the collection-level rule only checks `isStaff()`. `OnlineOrders` update access was tightened this pass for riders (see `ORDER_LIFECYCLE.md`) but the general staff case is unchanged. |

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
