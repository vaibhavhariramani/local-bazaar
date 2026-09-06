# Order Lifecycle

One state machine, on one field (`OnlineOrders.status`), understood identically by Admin, Client, and Delivery. This document is the source of truth — if any app's code disagrees with this, the code is wrong (or this doc is stale; file it).

## Why this doc exists

The Phase 1 audit found the three apps didn't actually agree on order status at all: Client wrote `status: 'placed'` on order creation; Admin's order list badge/filter logic compared against `'Order Placed'`/`'Order Progress'` (values nothing ever wrote); Admin's status-update and rider-assignment buttons wrote to a different, unused Firestore collection (`Orders`) than the one real orders live in (`OnlineOrders`); and the original Delivery app expected yet a third vocabulary (`'Order PickedUp'`, `'Order Completed'`). None of these were talking to each other. All of that is fixed as of this document — see "What changed" at the bottom.

## The state machine

```mermaid
stateDiagram-v2
    [*] --> placed
    placed --> confirmed
    confirmed --> preparing
    preparing --> ready_for_pickup
    ready_for_pickup --> rider_assigned
    rider_assigned --> picked_up
    picked_up --> out_for_delivery
    out_for_delivery --> delivered
    delivered --> [*]

    placed --> cancelled
    confirmed --> cancelled
    preparing --> cancelled
    ready_for_pickup --> cancelled
    cancelled --> [*]
```

| Status | Set by | Meaning |
|---|---|---|
| `placed` | Client, on checkout | Order created, payment method chosen (COD only today), nothing confirmed by the shop yet. |
| `confirmed` | Shop staff (Admin) | Shop has seen and accepted the order. |
| `preparing` | Shop staff (Admin) | Shop is actively preparing the order. |
| `ready_for_pickup` | Shop staff (Admin) | Order is packed and waiting for a rider. |
| `rider_assigned` | Shop staff (Admin), via the rider picker on the order detail screen | A specific rider (`riderId`) has been assigned. Not yet picked up. |
| `picked_up` | Rider (Delivery app — planned, see below) | Rider has collected the order from the shop. |
| `out_for_delivery` | Rider (Delivery app — planned) | Rider is en route to the customer. |
| `delivered` | Rider (Delivery app — planned) | Order handed to the customer. Terminal state. |
| `cancelled` | Shop staff or customer (planned — no cancellation UI exists yet in any app) | Order will not be fulfilled. Terminal state. |

Canonical values live in `lib/constants/order_status.dart` in both Admin and Client (and will in Delivery once its rewrite lands) — same string values, one file per app since they're independent Flutter projects with no shared package.

## Field schema (`OnlineOrders/{orderId}`)

| Field | Type | Written by | Notes |
|---|---|---|---|
| `status` | string, one of the values above | Client (initial `placed`), Admin (confirmed→ready_for_pickup, rider_assigned), Delivery (picked_up→delivered, planned) | |
| `riderId` | string \| null | Admin (assignment), Delivery (planned, on pickup/delivery confirmation) | uid of the assigned rider's `Users` doc. `null` until assigned. |
| `riderName`, `riderPhone` | string \| null | Admin (assignment) | Denormalized from the `Employee`/rider profile at assignment time, for display without an extra read. |
| `customerUid` | string | Client | Ownership — see `firestore.rules`. |
| `shopId`, `merchantId` | string | Client | Tenant scoping — see `docs/architecture/MULTI_TENANCY.md`. |
| `dateOfOrder` | Timestamp | Client | Set via `FieldValue.serverTimestamp()` at creation. |
| `DateOfDelivery` | Timestamp \| null | Delivery (planned, on delivery confirmation) | |

## Who can write what (enforced in `firestore.rules`, Admin repo)

- **Staff** (`isStaff()`) can update any field on an order belonging to their shop.
- **A rider** (`isRider()`) can update an order only if `resource.data.riderId == request.auth.uid`, and only the fields `status`, `pickedUpAt`, `deliveredAt`, `DateOfDelivery` — a compromised rider account cannot alter the amount, address, or reassign the order to someone else.
- **A customer** can only read their own order (`customerUid == request.auth.uid`); they cannot write to `OnlineOrders` at all after creation.

## Status: Planned — Delivery app side

The Delivery app rewrite (tracked separately) is what actually calls `.update({'status': OrderStatus.pickedUp})` etc. from a rider's device. Until that lands:
- `rider_assigned` is reachable (Admin's rider picker works end-to-end as of this fix).
- `picked_up`, `out_for_delivery`, `delivered` have no writer yet — an order can sit at `rider_assigned` indefinitely with no app able to advance it further.
- Cancellation has no UI in any app yet — `cancelled` is a defined state with no path to reach it.

## What changed (this pass)

Fixed, not just documented:
- Admin's order status dropdown and rider-assignment button (`order_details.dart`) were writing to the `Orders` collection — a legacy collection real orders are never stored in. Both now write to `OnlineOrders`, the collection every other read path already used. Before this fix, every status change and rider assignment made through the Admin UI silently did nothing to the order the customer or a rider would ever see.
- Assigning a rider used to immediately set status to `Order PickedUp` — semantically wrong (a rider being assigned doesn't mean pickup already happened). It now sets `rider_assigned`.
- The rider-picker's pre-selected radio button read the wrong field (`deliveryPersonPhoto`, an image URL) when trying to show which rider was already assigned, so it never showed a selection. Now reads `riderId`.
- Client's order-creation write and Admin's order-list badge colors/filters now share the same canonical status vocabulary (`lib/constants/order_status.dart` in both repos) instead of three different, non-overlapping sets of strings.
- Client's order-tracking timeline (`order_details_view.dart`) now reflects the full lifecycle (including a preparing step and a collapsed rider-assignment/pickup step) instead of a 4-stage timeline that didn't recognize most real status values.
