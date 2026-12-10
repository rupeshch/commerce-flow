# CommerceFlow — Communication architecture

Status: Proposed baseline | CF-001 | Version 1.0

## Decision and scope
Use REST/HTTPS for immediate reads and checkout validation; use durable asynchronous commands and events for order execution. Azure Service Bus is the target broker. Start with PostgreSQL only in Sprint 0; introduce a broker when the Saga is implemented. Evaluate a local emulator or RabbitMQ adapter against memory and semantic compatibility; validate Azure-specific behavior on Azure. Do not assume broker portability or exactly-once processing. gRPC and Kafka are deferred.

## Synchronous contracts

| Caller | Owner | Operation |
|---|---|---|
| Portal via YARP | Catalog, Cart, Order, Customer | User queries and mutations |
| Cart | Catalog | Current product details and estimated prices |
| Order | Cart, Catalog, Customer | Checkout snapshot, current prices, address |
| Order | Promotion (when enabled) | Discount quote |
| Order | Payment | COD eligibility policy |
| AI | Authorized business APIs | Scoped retrieval |

Order owns initial PIN eligibility; later integrate Shipping. Revalidate prices and obtain acknowledgement of changes before acceptance. Use bounded timeouts, cancellation tokens, structured Problem Details and correlation IDs. Retry transient failures only for safe or explicitly idempotent operations, with jitter and a total deadline; respect Retry-After. Circuit breakers protect remote dependencies. Avoid nested synchronous chains and cycles. Services validate tokens and resource permissions independently; internal callers use scoped service credentials. Public clients never access broker or databases.

## Asynchronous contracts and routing
Commands request an action from one logical owner; events describe committed facts. Use a queue per command-owning service and a topic for integration events with independent filtered subscriptions per consumer. Names below are logical proposals, not deployed resources.

| Command queue | Example commands | Owner |
|---|---|---|
| inventory-commands | ReserveInventory, CommitAllocation, ReleaseAllocation, ConsumeAllocation | Inventory |
| payment-commands | ProcessPayment, ReconcilePayment, RefundPayment, RecordCODCollection | Payment |
| shipping-commands | CreateFulfillment (if explicit command needed) | Shipping |
| promotion-commands (P1) | ReserveRedemption, CommitRedemption, ReleaseRedemption | Promotion |

| Published fact | Publisher | Consumers |
|---|---|---|
| InventoryReserved, ReservationRejected, ReservationExpired, AllocationCommitted, AllocationRejected | Inventory | Order |
| PaymentSucceeded, PaymentFailed, RefundCompleted | Payment | Order; Returns for relevant refunds |
| OrderConfirmed | Order | Shipping, Notification, Reporting |
| OrderCancelled | Order | Notification, Reporting; Shipping when applicable |
| ShipmentDispatched | Shipping | Inventory, Order |
| ShipmentDelivered | Shipping | Order, Notification, Reporting |
| CODCollectionRecorded | Shipping | Payment |
| CODCollected | Payment | Order, Reporting |
| ReturnInspected | Returns | Reporting; Returns coordinates refund/restock commands |
| ProductUpdated, ProductPriceChanged | Catalog | Interested projections only |

Shipping may create fulfillment from OrderConfirmed; do not also send a redundant CreateFulfillment command unless the contract explicitly replaces that trigger. Reporting consumes relevant facts with its own subscription. Notification failure cannot reverse a confirmed order.

## Order Saga
Order is the durable orchestrator. Checkout validates input, snapshots and eligibility; persist pending order, idempotency record and outbox in one transaction. Return 202 Accepted with order ID and status URL; repeated equivalent requests return the original outcome, conflicting payload with same scoped key returns 409. Inventory reserves stock atomically. Online payment is requested only after reservation; COD remains unpaid and requires eligibility. In both paths, request allocation commit and confirm only on AllocationCommitted. Committed allocation does not expire as a checkout hold; dispatch consumes it. One warehouse per order initially.

```mermaid
sequenceDiagram
 participant C as Client
 participant O as Order
 participant B as Broker
 participant I as Inventory
 participant P as Payment
 C->>O: Checkout + idempotency key
 O-->>C: 202 + order ID
 O->>B: ReserveInventory
 B->>I: ReserveInventory
 I->>B: InventoryReserved
 B->>O: InventoryReserved
 alt Online
 O->>B: ProcessPayment
 B->>P: ProcessPayment
 P->>B: PaymentSucceeded
 B->>O: PaymentSucceeded
 else COD
 Note over O: Eligible COD, unpaid
 end
 O->>B: CommitAllocation
 B->>I: CommitAllocation
 I->>B: AllocationCommitted
 B->>O: AllocationCommitted
 O->>B: OrderConfirmed
```

Successful path only. Reservation rejection rejects order. Definitive payment failure releases allocation. Unknown payment outcome triggers reconciliation, not another charge. Allocation failure after successful payment triggers idempotent refund or authorized reconciliation; late success after cancellation follows the same rule. Durable deadlines and recovery workers advance stuck Sagas. Cancellation versus dispatch requires an explicit concurrency protocol (open). Promotion redemption coordination is deferred to P1. COD delivery, collection and remittance are distinct facts.

## Transactional Outbox and Inbox
Persist business changes and outgoing messages in the same local PostgreSQL transaction. Relay claims pending rows with a lease or safe locking, publishes with stable message ID, then marks published after broker acknowledgment. A crash after publish can duplicate delivery. Consumer receives using peek-lock, inserts unique inbox key (consumer + message ID), applies domain transition and writes outgoing outbox in one local transaction; acknowledge only after commit. Duplicate delivery is acknowledged without repeating effects. External payment calls cannot participate in that transaction: persist attempt, use stable provider idempotency key, reconcile unknown results, and persist outcome before publishing. Simulated provider must support these behaviors.

## Envelope example

```json
{
  "messageId": "<uuid>",
  "messageType": "InventoryReserved",
  "schemaVersion": 1,
  "occurredAtUtc": "2026-12-10T12:00:00Z",
  "correlationId": "<workflow-uuid>",
  "causationId": "<command-uuid>",
  "producer": "inventory",
  "aggregateId": "<reservation-uuid>",
  "payload": { "orderId": "<uuid>", "reservationId": "<uuid>" }
}
```

Illustrative schema only. Map messageId to broker MessageId; use correlation metadata and W3C trace context. Commands carry requested action and target IDs; events carry occurred time. Prefer additive compatible changes; incompatible changes require new version and migration period. Consumers tolerate unknown optional fields and validate required fields. No card data, secrets or unnecessary personal data in messages. Keep schemas versioned and contract-tested.

## Reliability and operations

| Failure | Policy |
|---|---|
| Broker unavailable | Outbox retains pending messages; alert on age/backlog |
| Transient consumer failure | Bounded retry with backoff; avoid hot retry loops |
| Invalid schema or poison message | Dead-letter with sanitized reason; alert |
| Duplicate delivery | Inbox and business idempotency constraints |
| Out-of-order delivery | Validate state/version; defer or reconcile missing prerequisite; never silently discard valid future state |
| Payment timeout | Reconcile provider before retrying charge |
| Saga deadline | Persist timeout decision; compensate or reconcile according to known state |

Azure Service Bus sessions may provide per-session ordered processing where required, not global ordering; state guards remain necessary. Duplicate detection is optional and bounded, not a replacement for inbox. Configure lock renewal for bounded processing; long external operations use durable attempts. DLQ replay requires operator authorization, root-cause fix and audit; preserve business idempotency identity and account for broker duplicate detection when selecting replay transport ID. Monitor queue depth, oldest message age, DLQ count, outbox lag, Saga age, retry rate and trace correlation. Retention, retry counts, lock duration and deadlines are provisional until workload tests and provider constraints are known.

## Verification scenarios
- Concurrent checkout and duplicate command do not oversell stock.
- Crash after publish and after consumer commit produces no duplicate business effect.
- Payment timeout and late success reconcile without duplicate charge.
- Expired reservation after successful payment prevents confirmation and triggers refund/reconciliation.
- COD confirms only with committed allocation; delivery does not imply remittance.
- Notification and reporting outages do not block core order completion.
- Poison message reaches DLQ; authorized replay is safe.
- Out-of-order outcomes cannot bypass state transitions.

## Open decisions
Broker local setup, queue/topic names, exact schemas, retention, retry budgets, reservation TTL, COD limits, promotion coordination, dispatch/cancellation protocol and provider reconciliation schedules remain implementation decisions. See [service boundaries](service-boundaries.md) and [order flow](diagrams/order-flow.md). No infrastructure has been deployed or tested by this document.
