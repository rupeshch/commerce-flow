# CommerceFlow — Architecture

CF-001 | Revision 1.3 | Target design, not deployed infrastructure. See [decisions](architecture-decisions.md) for rationale and [technology stack](technology-stack.md) for adoption.

## System context

CommerceFlow serves one retailer selling physical goods in India, in INR, with multiple warehouses and online/COD payments.

```mermaid
flowchart TD
 C[Customer] -->|Browse, buy, track, return| CF[CommerceFlow]
 A[Administrator] -->|Manage commerce| CF
 W[Warehouse operator] -->|Stock and fulfillment| CF
 S[Support agent] -->|Authorized support| CF
 F[Finance operator] -->|Reconciliation and refunds| CF
 X[External API client] -->|Versioned APIs| CF
 CF -->|Payments and refunds| P[Payment provider]
 CF -->|Shipping and COD outcomes| H[Shipping provider]
 CF -->|Notifications| E[Email provider]
 CF -->|AI inference, later| L[LLM provider]
```

Payment and shipping providers are simulated initially. Real integrations and external API access are deferred. Identity infrastructure is inside the system boundary in the local target design. Finance access is permission-controlled. See BR-001 through BR-010 in [requirements](requirements.md).

## Target containers

```mermaid
flowchart TB
 subgraph CF[CommerceFlow]
 CP[Customer portal - React] -->|HTTPS| GW[YARP gateway]
 AP[Admin portal - React] -->|HTTPS| GW
 CP -->|OIDC PKCE| AUTH[Keycloak]
 AP -->|OIDC PKCE| AUTH
 AUTH --> ADB[(Identity DB)]
 GW --> BFF[CommerceFlow.BFF - private]
 BFF --> CAT[Catalog API]
 BFF --> CUS[Customer API]
 BFF --> CART[Cart API]
 BFF --> ORD[Order API and saga worker]
 BFF --> INV[Inventory API and worker]
 BFF --> PAY[Payment API and worker]
 BFF --> PRO[Promotion API]
 BFF --> SH[Shipping API and worker]
 BFF --> RET[Returns API and worker]
 BFF --> REP[Reporting API and projection worker]
 BFF --> AI[FastAPI AI service]
 ORD <-->|Commands and events| BUS[Message broker]
 INV <--> BUS
 PAY <--> BUS
 SH <--> BUS
 RET <--> BUS
 PRO <--> BUS
 BUS --> NOT[Notification worker]
 BUS --> REP
 CAT --> CATDB[(catalog_db)]
 CUS --> CUSDB[(customer_db)]
 CART --> CARTDB[(cart_db)]
 ORD --> ORDDB[(order_db)]
 INV --> INVDB[(inventory_db)]
 PAY --> PAYDB[(payment_db)]
 PRO --> PRODB[(promotion_db)]
 SH --> SHDB[(shipping_db)]
 RET --> RETDB[(returns_db)]
 NOT --> NOTDB[(notification_db)]
 REP --> REPDB[(reporting_db)]
 CAT --> CACHE[(Redis)]
 AI --> V[(Qdrant)]
 AI -->|Authorized internal business API calls| CAT
 end
 PAY --> PP[Simulated payment adapter initially]
 SH --> SP[Simulated shipping adapter initially]
 NOT --> EMAIL[Email provider]
 AI --> LLM[Hosted LLM later]
```

All business APIs enforce authorization independently of the gateway. Internal service calls use authenticated service identities; AI calls must also preserve user authorization. Database names denote logical ownership, not separate physical servers. Workers may share a deployable with their owning API initially; separate deployment is optional. Broker target: Azure Service Bus; local implementation to be decided after resource testing. No cross-service database joins. Reporting uses projections, not operational database access. Telemetry and secrets management are omitted from the diagram for readability.

P0: identity, customer, catalog, cart, inventory, order, simulated payments and basic delivery eligibility. P1: promotion, shipping, notifications, returns, reporting. P2: AI and advanced integrations. Sprint 0: Catalog skeleton and PostgreSQL only.

## Gateway, BFF and API aggregation

YARP is the sole public business API entry point. Every frontend business API request follows UI → YARP → one private `CommerceFlow.BFF` → owning service(s). No gateway-to-business-service bypass. The shared composition service has Customer, Admin and Common route groups and feature modules; it forwards single-service requests and aggregates only when useful. No separate aggregator or business database. Keep public contracts independent of internal service contracts.

Use `/api/v1/customer`, `/api/v1/admin` and `/api/v1/common` route prefixes with explicit authorization policies. Validate JWTs and permissions; enforce resource ownership downstream. Client-type headers are optional telemetry, never authorization or trusted identity. Public catalog reads may explicitly allow anonymous access; default other endpoints to authenticated access. Use authenticated internal service identities and preserve user authorization; do not blindly forward tokens with incompatible audiences. Allowlist gateway routes and enforce private ingress. OIDC redirects, local diagnostics and future external integration endpoints have separate access rules.

```mermaid
flowchart TD
 C[Customer UI] --> G[YARP]
 A[Admin UI] --> G
 subgraph B[Single private CommerceFlow.BFF]
 CR[Customer routes] --> F[Feature handlers]
 AR[Admin routes] --> F
 CO[Common routes] --> F
 F --> H[Typed service clients]
 end
 G --> CR
 G --> AR
 G --> CO
 H --> O[Order - commands and Saga]
 H --> CA[Catalog]
 H --> I[Inventory]
 O --> M[Message broker]
 M --> I
```


| Example read endpoint (proposed) | Dependencies | Failure policy |
|---|---|---|
| Customer product details | Catalog, Inventory, Promotion when enabled | Catalog required; stock or promotion may be explicitly unknown |
| Customer order details | Order, Payment, Shipping when enabled | Order required; optional status may be unavailable |
| Admin order details | Order, Customer, Payment, Shipping | Order required; optional sections may be unavailable |

Use typed HTTP clients, parallel independent calls, bounded fan-out, cancellation, total deadlines and per-dependency timeouts. Retry only safe/idempotent operations within the deadline; use circuit breakers and concurrency limits. Required dependency failures return appropriate errors; optional failures use explicit availability metadata, never fabricated prices, zero stock or successful payment. Preserve authorization and trace context; avoid leaking personal data in caches or logs. Cache only suitable reads with scoped keys and documented freshness. Test partial failure, timeout, authorization and latency. Use Reporting projections for expensive cross-service dashboards.

The BFF owns response composition, not authoritative pricing, stock, payment, order state or checkout orchestration. Checkout preview is advisory; Order revalidates and runs the Saga. Introduce YARP and the single BFF before the first frontend business integration, not in Sprint 0. Add aggregation when a real screen needs it. See ADR-008.

### Aggregation example: order details

```mermaid
sequenceDiagram
 participant UI as Customer UI
 participant G as YARP
 participant B as CommerceFlow.BFF
 participant O as Order
 participant P as Payment
 participant S as Shipping
 UI->>G: GET order details
 G->>B: Route authenticated request
 B->>O: Read authorized order
 O-->>B: Order details
 par Payment status
 B->>P: Read authorized payment status
 P-->>B: Payment status
 and Shipping status (when enabled)
 B->>S: Read authorized shipment status
 S-->>B: Shipment status
 end
 B-->>G: Composed response with availability metadata
 G-->>UI: Order details
```

Authorize order access before fan-out; downstream services enforce their own authorization. Optional unavailable sections are explicitly marked. Order creation, cancellation and other commands route via YARP and the BFF to their owning service; Order orchestrates checkout, not the BFF.

## Catalog components

```mermaid
flowchart TD
 Client[BFF or authorized internal caller] --> API[Controllers and middleware]
 subgraph Catalog[Catalog service]
 API --> APP[Application use cases and validators]
 APP --> DOMAIN[Domain entities and invariants]
 APP --> PORT[Persistence and cache ports]
 INF[Infrastructure adapters] -.->|Implements| PORT
 INF --> DOMAIN
 end
 INF --> DB[(Catalog PostgreSQL DB)]
 INF --> CACHE[(Redis - later)]
```

Compile-time dependencies: API references Application and Infrastructure for composition; Application references Domain; Infrastructure references Application and Domain; Domain references neither. Runtime calls through ports are distinct from compile-time references. EF Core manages persistence and transactions; introduce repositories only when useful. Catalog owns SKUs, product details, prices and categories, not stock quantities. Cache-aside is deferred until Sprint 2; PostgreSQL remains authoritative. Sprint 0 has no product CRUD requirement.

## Code organization and dependency rules

Business services use four projects as described above. Application use cases are grouped by feature; Domain holds business invariants; Infrastructure implements ports; API owns transport and composition. No shared domain models across services. Gateway and BFF use lightweight projects, not mandatory four-layer solutions.

React portals use feature-based modules: app/providers and routes compose pages; pages compose features; features depend on shared UI and technical utilities, never the reverse. Keep feature-specific API calls, hooks, schemas and components together. Avoid circular feature imports; expose deliberate public interfaces. Admin uses MUI; storefront uses CSS Modules and variables. Python AI modules separate API, retrieval, model adapters and authorized business clients. See [development guide](development-guide.md#repository-and-code-organization) for reference layouts and ADR-009 for rationale.

```mermaid
flowchart TD
 A[App providers and routing] --> P[Route pages]
 P --> F[Business features]
 F --> U[Shared UI and utilities]
 F --> C[API client]
 C --> G[YARP public business API]
 G --> B[Private shared BFF]

 B --> S
```

## Service ownership and boundaries

### Principles

A bounded context owns its vocabulary, invariants and data. Independent deployment is a target, not a requirement to run every service locally. A modular monolith is a viable alternative for a small retailer; separate services here serve the distributed-systems learning objective. No shared domain entities, cross-service SQL joins or direct writes to another service's database. IDs and versioned contracts cross boundaries; historical snapshots remain immutable.

### Context ownership and contracts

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

### Context relationships

Arrows represent logical dependencies, not necessarily direct HTTP calls. Broker-mediated commands/events are described in the next architecture phase. Reporting and notifications also consume relevant payment, inventory and shipping events. Avoid synchronous cycles.

### Checkout ownership and consistency

Order validates cart, current catalog prices, customer address and local PIN eligibility before accepting checkout. Changed prices require acknowledgement. The order stores immutable commercial and address snapshots. Initial taxes are simulated and configurable; Promotion is optional until P1. Order owns initial delivery eligibility until full Shipping integration is introduced; COD eligibility policy belongs to Payment and must be checked before confirmation. The Order Saga coordinates reservation, payment (online only), and allocation commit. Inventory must commit a still-valid allocation before Order confirms. COD is confirmed unpaid; collection and remittance remain separate from delivery. A committed allocation is consumed on dispatch, not expired like a checkout hold. See checkout sequence below.

### Failure and concurrency boundaries

- Inventory rejects reservations that exceed available stock; initial orders allocate from one warehouse only. Allocation commit, release and consumption are idempotent state transitions.
- Payment timeout is uncertain, not failure. Reconcile provider state before retrying a charge. Late success after cancellation or failed allocation requires refund or authorized reconciliation.
- Order owns cancellation eligibility and Saga compensation. Dispatch and cancellation must coordinate through explicit state transitions; do not assume a stale shipment read is sufficient to cancel.
- Returns validates eligible delivered quantities and prevents duplicate approvals; Payment enforces refundable amount and Inventory enforces idempotent restocking.
- Notification failure never rolls back a confirmed order. Reporting may lag and must expose freshness.
- Use transactional outbox for durable outgoing messages, inbox/deduplication for consumers, bounded retries and dead-letter handling. At-least-once delivery does not imply exactly-once business effects.

### Delivery sequencing

P0: Catalog, Identity, Customer, Cart, Inventory, Order, Payment; local delivery eligibility and simulated pricing/tax policy. P1: Promotion, Shipping, Notification, Returns, Reporting and reconciliation. P2: AI and external integrations. Sprint 0 only establishes Catalog skeleton and PostgreSQL. Run only necessary services on the 8 GB development machine.

### Open decisions

Reservation duration, warehouse selection algorithm, COD limits, dispatch/cancellation protocol, tax and invoice policy, return eligibility, promotion redemption timing, and event schemas remain to be finalized in their respective design tickets. Customer and Reporting are proposed separate deployables; revisit if operational cost outweighs isolation. No real provider integrations or production guarantees are implied.

## Communication and checkout workflow

### Synchronous contracts

| Caller | Owner | Operation |
|---|---|---|
| Portal via YARP and BFF | Catalog, Cart, Order, Customer | User queries and mutations |
| Cart | Catalog | Current product details and estimated prices |
| Order | Cart, Catalog, Customer | Checkout snapshot, current prices, address |
| Order | Promotion (when enabled) | Discount quote |
| Order | Payment | COD eligibility policy |
| AI | Authorized business APIs | Scoped retrieval |

Order owns initial PIN eligibility; later integrate Shipping. Revalidate prices and obtain acknowledgement of changes before acceptance. Use bounded timeouts, cancellation tokens, structured Problem Details and correlation IDs. Retry transient failures only for safe or explicitly idempotent operations, with jitter and a total deadline; respect Retry-After. Circuit breakers protect remote dependencies. Avoid nested synchronous chains and cycles. Services validate tokens and resource permissions independently; internal callers use scoped service credentials. Public clients never access broker or databases.

### Asynchronous contracts and routing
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

### Order Saga
Order is the durable orchestrator. Checkout validates input, snapshots and eligibility; persist pending order, idempotency record and outbox in one transaction. Return 202 Accepted with order ID and status URL; repeated equivalent requests return the original outcome, conflicting payload with same scoped key returns 409. Inventory reserves stock atomically. Online payment is requested only after reservation; COD remains unpaid and requires eligibility. In both paths, request allocation commit and confirm only on AllocationCommitted. Committed allocation does not expire as a checkout hold; dispatch consumes it. One warehouse per order initially.

```mermaid
sequenceDiagram
 participant C as Customer UI
 participant G as YARP Gateway
 participant F as CommerceFlow.BFF
 participant O as Order Service
 participant B as Broker
 participant I as Inventory
 participant P as Payment
 C->>G: Checkout + idempotency key
 G->>F: Route checkout
 F->>O: Forward authorized checkout and idempotency key
 O->>O: Validate and persist pending order and outbox
 O-->>F: 202 + order ID and status URL
 F-->>G: 202 + public status URL
 G-->>C: 202 + order ID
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

### Transactional Outbox and Inbox
Persist business changes and outgoing messages in the same local PostgreSQL transaction. Relay claims pending rows with a lease or safe locking, publishes with stable message ID, then marks published after broker acknowledgment. A crash after publish can duplicate delivery. Consumer receives using peek-lock, inserts unique inbox key (consumer + message ID), applies domain transition and writes outgoing outbox in one local transaction; acknowledge only after commit. Duplicate delivery is acknowledged without repeating effects. External payment calls cannot participate in that transaction: persist attempt, use stable provider idempotency key, reconcile unknown results, and persist outcome before publishing. Simulated provider must support these behaviors.

### Envelope example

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

### Reliability and operations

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

### Verification scenarios
- Concurrent checkout and duplicate command do not oversell stock.
- Crash after publish and after consumer commit produces no duplicate business effect.
- Payment timeout and late success reconcile without duplicate charge.
- Expired reservation after successful payment prevents confirmation and triggers refund/reconciliation.
- COD confirms only with committed allocation; delivery does not imply remittance.
- Notification and reporting outages do not block core order completion.
- Poison message reaches DLQ; authorized replay is safe.
- Out-of-order outcomes cannot bypass state transitions.

### Open decisions
Broker local setup, queue/topic names, exact schemas, retention, retry budgets, reservation TTL, COD limits, promotion coordination, dispatch/cancellation protocol and provider reconciliation schedules remain implementation decisions. See service ownership and checkout sections above. No infrastructure has been deployed or tested by this document.

## Persistence and concurrency

### 2. Ownership
| Owner | Database | Candidate tables |
|---|---|---|
| Catalog | catalog_db | products, categories, product_variants, product_images |
| Customer | customer_db | customers, addresses, preferences |
| Cart | cart_db | carts, cart_items, applied_coupons |
| Inventory | inventory_db | warehouses, stock_balances, reservations, reservation_items, stock_movements |
| Order | order_db | orders, order_items, order_addresses, order_status_history, saga_instances, idempotency_keys |
| Payment | payment_db | payments, payment_attempts, refunds, cod_settlements |
| Promotion | promotion_db | campaigns, coupons, redemptions |
| Shipping | shipping_db | shipments, packages, tracking_events |
| Notification | notification_db | notifications, templates, delivery_attempts |
| Returns | returns_db | return_requests, return_items, inspections |
| Reporting | reporting_db | event-derived projections, aggregates |
| Keycloak | identity_db | provider-managed schema |
| AI | Qdrant (later) | derived embeddings and searchable documents |

Table names are candidates, not approved physical schemas. Add outbox/inbox tables to participating services as required. Redis is disposable cache, not authoritative stock or payment storage. AI has no direct access to transactional databases.

### 3. Access and boundaries
- Each service owns its writes, reads, schema and migrations. No cross-service SQL, foreign keys, FDW, dblink or shared EF entities. Use authorized APIs or event-derived projections.
- Separate database owner/migration role from least-privilege runtime login. Runtime role gets CONNECT, schema USAGE and necessary table/sequence permissions only; no DDL, superuser or other service access. Revoke default PUBLIC CONNECT on service databases and unnecessary schema CREATE privileges; configure default privileges for objects created by the migration role. Test negative access explicitly.
- Bootstrap with an administrative role only for provisioning. Keep passwords in local user secrets or environment variables, production secret manager; never commit secrets. Use TLS in deployed environments and private network access. Local database port binds to loopback when host access is required.

### 4. Data modeling conventions
- PostgreSQL snake_case identifiers, plural table names, UUID primary keys, explicit NOT NULL, unique and check constraints. Use foreign keys within a service only. External IDs are UUID references without database-enforced cross-service integrity.
- Monetary values: C# decimal and PostgreSQL numeric(19,4) as proposed storage precision, currency ISO 4217 INR; round payable amounts to paise using explicit business rules. Never use floating point for money. Tax/rounding rules require separate validation.
- UTC instants: timestamptz and UTC DateTime or zero-offset DateTimeOffset; local dates use date. Store time zone separately when business meaning requires it.
- Use JSONB selectively for flexible attributes or message payloads, not as a replacement for relational constraints. Index actual query patterns; unique SKU and provider transaction identifiers where appropriate. Review EXPLAIN ANALYZE on safe representative queries.
- Order items store purchased SKU, name, quantity, agreed price, discount and tax snapshots; delivery address is captured at checkout. Changes in Catalog or Customer must not rewrite historical orders. Minimize personal data and define retention/redaction policies before production.

### 5. Consistency and inventory concurrency
Local business invariants use ACID transactions. Cross-service workflows use persisted Saga state, outbox/inbox, compensation and reconciliation. No distributed database transaction.

Illustrative stock model: on_hand includes allocated units until dispatch; reserved includes temporary and committed allocations. Available = on_hand - reserved. Enforce 0 <= reserved <= on_hand and positive reservation quantities.

```sql
UPDATE stock_balances
SET reserved = reserved + @quantity
WHERE warehouse_id = @warehouse_id AND sku_id = @sku_id
  AND @quantity > 0 AND on_hand - reserved >= @quantity;
```

Require one affected row for each requested SKU. Reserve all items at one warehouse in a single transaction; roll back all on any failure. Use deterministic row ordering to reduce deadlocks. Insert reservation, idempotency record and outbox event in the same transaction; unique operation key and request fingerprint prevent duplicate effects and conflicting replays. Commit allocation changes reservation state without incrementing reserved again. Release decrements reserved once; dispatch decrements on_hand and reserved together. Expiry and dispatch must use conditional state transitions to avoid races. Committed allocations do not expire like temporary holds. Reconcile late payment success before confirmation or refund. Redis locks are not the correctness mechanism.

PostgreSQL READ COMMITTED is the default baseline; atomic conditional updates protect this stock invariant. More complex invariants may require explicit row locks or SERIALIZABLE with bounded whole-transaction retries. Use optimistic concurrency tokens for suitable administrative updates; handle conflicts explicitly. Do not hold transactions open across HTTP or broker calls.

### 6. EF Core and migrations
Use compatible EF Core 10 and Npgsql provider versions, one service-owned DbContext per initial service, scoped lifetime, asynchronous operations and cancellation. Domain remains independent of persistence. Configure mappings in Infrastructure. Commit migrations and model snapshot with the owning service. Generate and review migration SQL; use a controlled deployment migration job with separate credentials, not concurrent API startup migrations in production. Use expand/contract changes for rolling deployments. Test upgrades against representative data and document recovery for destructive changes. Local development may use dotnet ef database update. CF-007 will establish actual Catalog migration and schema.

### 7. Reporting and recovery
Reporting consumes versioned integration events into its own read model; tolerate projection lag, deduplicate, monitor freshness and plan rebuild/backfill. No assumption that Service Bus is an indefinite replay log. Backups must cover service databases, identity and relevant configuration; encrypt, restrict access and test restore. Proposed RPO <= 24h and RTO <= 4h are design targets, not proven guarantees. Production point-in-time recovery and retention depend on infrastructure. Independent restores can leave workflows inconsistent; reconcile Saga, payment, inventory and broker state before reopening traffic. Local Docker volume persistence is not a backup.

### 8. Verification and open decisions
- Verify runtime credentials cannot connect to another service database or execute DDL.
- Test concurrent reservations, duplicate requests, all-or-nothing multi-item reservation, expiry/commit races and dispatch/release races using real PostgreSQL.
- Test historical order snapshots, migrations from prior versions, backup restoration and outbox/inbox replay.
- Open: exact entity schemas, warehouse allocation policy, reservation TTL, tax precision rules, retention, production sizing, backup schedule and recovery drill. These belong to subsequent feature/infrastructure tickets.
