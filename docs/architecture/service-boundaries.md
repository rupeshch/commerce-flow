# CommerceFlow — Service boundaries and responsibilities

Status: Proposed for review | CF-001 | Version 1.0

## Principles

A bounded context owns its vocabulary, invariants and data. Independent deployment is a target, not a requirement to run every service locally. A modular monolith is a viable alternative for a small retailer; separate services here serve the distributed-systems learning objective. No shared domain entities, cross-service SQL joins or direct writes to another service's database. IDs and versioned contracts cross boundaries; historical snapshots remain immutable.

## Context ownership and contracts

The following operations and event names are conceptual, not finalized API contracts. Each event describes a committed fact. Commands request an action and may be rejected.

| Context / store | Owns and enforces | Does not own | Example operations | Published facts | Requirements |
|---|---|---|---|---|---|
| Catalog / catalog_db | Products, variants, unique SKU, base price, dimensions, active status | Stock, discounts, order prices | Manage product; search; get current price | ProductUpdated, ProductPriceChanged | FR-003.1–2 |
| Customer / customer_db | Profile, addresses, preferences linked to identity subject | Passwords, historical order addresses | Get/update own profile and addresses | CustomerProfileUpdated (minimal payload) | FR-002.1 |
| Cart / cart_db | Cart ownership, positive quantities, estimated totals | Stock allocation, authoritative checkout totals | Add/remove item; get cart; request quote | CartUpdated (only if needed) | FR-004.1–2 |
| Inventory / inventory_db | Warehouses, stock ledger, reservations, committed allocations; no overselling | Product descriptions, payments, shipments | Reserve, commit, release, consume, adjust stock | InventoryReserved, ReservationRejected, AllocationCommitted, AllocationRejected, ReservationExpired | FR-005.1–3 |
| Order / order_db | Order snapshots, totals, state transitions, checkout idempotency, Saga state | Provider transactions, stock balances | Checkout, get order, cancel | OrderConfirmed, OrderCancelled | FR-006.1–4, FR-015.1–2 |
| Payment / payment_db | Payment attempts, provider references, refunds, COD collection and remittance; no duplicate charges or excess refunds | Order state, shipment state | Request payment, reconcile, refund, record COD collection | PaymentSucceeded, PaymentFailed, RefundCompleted, CODCollected | FR-007.1–4 |
| Promotion / promotion_db | Eligibility, discount rules, redemption limits | Base prices, final order snapshots | Quote discount, reserve/release/commit redemption | RedemptionCommitted, RedemptionRejected | FR-008.1 |
| Shipping / shipping_db | Fulfillment, pick/pack/dispatch, tracking, carrier outcomes | Stock ledger, payment settlement | Create fulfillment, dispatch, update tracking | ShipmentDispatched, ShipmentDelivered | FR-009.1–2 |
| Notification / notification_db | Templates, delivery attempts and retry policy | Order transitions | Send notification, retry | NotificationDelivered (if needed) | FR-010.1 |
| Returns / returns_db | Return eligibility, approved quantities, inspection, disposition | Refund ledger, stock adjustments | Request/approve/inspect return | ReturnApproved, ReturnInspected | FR-011.1–2 |
| Reporting / reporting_db | Read projections, freshness and rebuild checkpoints | Transactional source of truth | Query reports, rebuild projections | None initially | FR-013.1 |
| AI / Qdrant | Retrieval index and assistant orchestration | Authorization decisions, transactional data | Search products, answer authorized questions | None initially | FR-012.1 |

Identity provider owns credentials, tokens and identity lifecycle (FR-001.1); each service enforces resource authorization (FR-001.2). Gateway routes requests and supports versioned external APIs (FR-014.1); it does not orchestrate checkout. Reporting may begin as one worker plus read API. AI and reporting are deferred.

## Context relationships

```mermaid
flowchart LR
  Cart -->|current product data| Catalog
  Order -->|validate price| Catalog
  Order -->|address snapshot| Customer
  Order -->|cart snapshot| Cart
  Order -->|discount quote when enabled| Promotion
  Order -->|reserve and commit commands| Inventory
  Order -->|payment and refund commands| Payment
  Order -->|confirmed event| Shipping
  Shipping -->|dispatch event| Inventory
  Shipping -->|delivery event| Order
  Shipping -->|COD collection evidence| Payment
  Returns -->|eligible order data| Order
  Returns -->|approved refund request| Payment
  Returns -->|approved restock request| Inventory
  Order -->|business events| Notification
  Order -->|business events| Reporting
```

Arrows represent logical dependencies, not necessarily direct HTTP calls. Broker-mediated commands/events are described in the next architecture phase. Reporting and notifications also consume relevant payment, inventory and shipping events. Avoid synchronous cycles.

## Checkout ownership and consistency

Order validates cart, current catalog prices, customer address and local PIN eligibility before accepting checkout. Changed prices require acknowledgement. The order stores immutable commercial and address snapshots. Initial taxes are simulated and configurable; Promotion is optional until P1. Order owns initial delivery eligibility until full Shipping integration is introduced; COD eligibility policy belongs to Payment and must be checked before confirmation. The Order Saga coordinates reservation, payment (online only), and allocation commit. Inventory must commit a still-valid allocation before Order confirms. COD is confirmed unpaid; collection and remittance remain separate from delivery. A committed allocation is consumed on dispatch, not expired like a checkout hold. See [order flow](diagrams/order-flow.md).

## Failure and concurrency boundaries

- Inventory rejects reservations that exceed available stock; initial orders allocate from one warehouse only. Allocation commit, release and consumption are idempotent state transitions.
- Payment timeout is uncertain, not failure. Reconcile provider state before retrying a charge. Late success after cancellation or failed allocation requires refund or authorized reconciliation.
- Order owns cancellation eligibility and Saga compensation. Dispatch and cancellation must coordinate through explicit state transitions; do not assume a stale shipment read is sufficient to cancel.
- Returns validates eligible delivered quantities and prevents duplicate approvals; Payment enforces refundable amount and Inventory enforces idempotent restocking.
- Notification failure never rolls back a confirmed order. Reporting may lag and must expose freshness.
- Use transactional outbox for durable outgoing messages, inbox/deduplication for consumers, bounded retries and dead-letter handling. At-least-once delivery does not imply exactly-once business effects.

## Delivery sequencing

P0: Catalog, Identity, Customer, Cart, Inventory, Order, Payment; local delivery eligibility and simulated pricing/tax policy. P1: Promotion, Shipping, Notification, Returns, Reporting and reconciliation. P2: AI and external integrations. Sprint 0 only establishes Catalog skeleton and PostgreSQL. Run only necessary services on the 8 GB development machine.

## Open decisions

Reservation duration, warehouse selection algorithm, COD limits, dispatch/cancellation protocol, tax and invoice policy, return eligibility, promotion redemption timing, and event schemas remain to be finalized in their respective design tickets. Customer and Reporting are proposed separate deployables; revisit if operational cost outweighs isolation. No real provider integrations or production guarantees are implied.
