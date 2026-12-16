# CommerceFlow — Requirements

CF-001 | Consolidated baseline; targets remain unverified.

## Business scope

### 1. Purpose
CommerceFlow is a single-retailer commerce and order fulfillment platform for physical goods in India. It connects product discovery, checkout, inventory, payment, fulfillment and after-sales operations through customer and operations portals and integration APIs.

### 2. Business objectives
- Prevent overselling and duplicate orders or charges.
- Provide accurate order, stock and payment visibility.
- Coordinate fulfillment across multiple warehouses.
- Support online payments and cash on delivery (COD).
- Enable traceable returns, refunds and operational reporting.

### 3. Confirmed scope
Single retailer; physical products; multiple warehouses; India; INR; online payment and COD. Customer and admin web portals and external REST integrations are planned. Initial payments and shipping integrations are simulated; real provider onboarding is deferred.

### 4. Actors
| Actor | Responsibility |
|---|---|
| Customer | Browse, checkout, track, cancel and request returns |
| Administrator | Manage catalog, promotions and operations |
| Warehouse operator | Manage stock, pick, pack and dispatch |
| Support agent | Assist customers within authorized permissions |
| Finance operator | Reconcile payments, COD settlements and refunds |
| External provider | Supply payment or delivery outcomes through authenticated integrations |

### 5. Business rules
- BR-001: Money is represented in INR with explicit rounding rules; order totals retain historical price, discount and tax snapshots.
- BR-002: Available stock equals on-hand stock less active reservations; reservation and release must be atomic and auditable.
- BR-003: Checkout validates current price, stock and delivery eligibility before confirmation. Price changes require customer acknowledgement.
- BR-004: Online orders require successful payment and valid stock allocation before confirmation; COD orders require valid stock allocation and COD eligibility, not upfront payment.
- BR-005: Order, payment, reservation, shipment and return states are independent but coordinated. A COD order may be delivered while remittance is outstanding.
- BR-006: Duplicate checkout requests and provider callbacks must not create duplicate business effects.
- BR-007: Expired reservations release stock. Late successful payments for expired orders require reconciliation and refund or explicitly authorized recovery.
- BR-008: Dispatch consumes allocated stock once. Cancellation releases unconsumed allocations; returned stock is made sellable only after inspection.
- BR-009: Refunds cannot exceed eligible captured or collected amounts; COD refunds require an approved payout method.
- BR-010: Historical order records retain product, price and delivery-address snapshots; access is restricted and retention policies apply.

### 6. Delivery priorities
P0: Identity, customer profiles, catalog, cart, inventory, orders and simulated payments (including COD lifecycle).
P1: Promotions, shipping, notifications, returns, reconciliation and basic reporting.
P2: AI assistant, advanced reporting, real integrations and advanced fulfillment optimization.

### 7. Out of scope for initial release
Multi-vendor marketplace, multi-tenant SaaS, digital goods, international currencies, native mobile apps, real card storage, real-money payment processing, automated statutory tax filing and advanced warehouse robotics.

### 8. Assumptions and open decisions
- Initial allocation prefers one eligible warehouse; split fulfillment is a later enhancement. If no single warehouse can fulfill the cart, reject checkout initially.
- Customer accounts are required for checkout initially; guest checkout is deferred.
- Reservation expiry, return windows, COD limits, warehouse ranking, GST treatment and invoice rules require explicit policy decisions before implementation.
- Indian tax and privacy compliance must be reviewed before any real commercial launch; this portfolio project does not establish legal compliance.
- No production traffic, budget or service-level agreement has been established.

### 9. Success criteria
Demonstrate a complete online and COD order journey, prevent overselling and duplicate charges in tests, recover from payment and messaging failures, and trace fulfillment and returns end to end. These are future release criteria, not Sprint 0 completion criteria.

## Functional requirements

P0 = core release; P1 = operational expansion; P2 = advanced capability. IDs are stable requirement identifiers, not GitHub issue numbers. Each requirement will be decomposed into stories and tests in later sprints.

| ID | Priority | Requirement | Acceptance outcome |
|---|---|---|---|
| FR-001.1 | P0 | Authenticate customers and staff through an identity provider. | Valid identities can sign in; invalid credentials or tokens are rejected. |
| FR-001.2 | P0 | Enforce role and resource ownership authorization. | Customers cannot access other customers' orders; staff actions require permissions. |
| FR-002.1 | P0 | Manage customer profiles and delivery addresses. | Customers can maintain their own addresses; invalid required fields are rejected. |
| FR-003.1 | P0 | Manage products, categories, variants, SKUs, prices and status. | Authorized staff can create and update products; duplicate SKUs are rejected. |
| FR-003.2 | P0 | Browse, search, filter and paginate active products. | Inactive products are excluded from public results; pagination is deterministic. |
| FR-004.1 | P0 | Add, update and remove cart items. | Valid quantities persist; invalid quantities are rejected. |
| FR-004.2 | P0 | Revalidate cart prices and availability at checkout. | Changed prices require acknowledgement; unavailable items prevent checkout. |
| FR-005.1 | P0 | Manage warehouses, stock balances and adjustments by SKU. | Authorized adjustments are audited and stock invariants are preserved. |
| FR-005.2 | P0 | Allocate stock from an eligible warehouse and reserve atomically. | Concurrent reservations never exceed available stock; initial allocation uses one warehouse. |
| FR-005.3 | P0 | Expire, release and consume reservations. | Repeated release or consumption does not alter stock twice; expiry restores availability. |
| FR-006.1 | P0 | Create orders with immutable commercial and address snapshots. | Repeated checkout with the same idempotency key and payload returns the same order; conflicting payload is rejected. |
| FR-006.2 | P0 | Coordinate order confirmation with inventory and payment outcomes. | Online confirmation requires successful payment and valid allocation; COD confirmation requires valid allocation and eligibility. |
| FR-006.3 | P0 | Track order history and enforce valid transitions. | Invalid transitions are rejected; customers can view their own order history. |
| FR-006.4 | P0 | Cancel eligible orders and compensate completed steps. | Pre-dispatch cancellation releases allocation and initiates eligible refund if payment was collected. |
| FR-007.1 | P0 | Process simulated online payments with success, failure and timeout outcomes. | Duplicate requests or callbacks cannot create duplicate charges; uncertain outcomes remain pending reconciliation. |
| FR-007.2 | P0 | Support COD eligibility and payment tracking. | COD orders can be confirmed unpaid; collection and remittance are separately tracked. |
| FR-007.3 | P0 | Initiate and track eligible simulated refunds. | Refunds are idempotent and cumulative refunds cannot exceed eligible collected funds. |
| FR-007.4 | P1 | Reconcile payment and COD settlement records. | Missing or inconsistent provider records are flagged for authorized review. |
| FR-008.1 | P1 | Apply eligible promotions and coupons. | Expired or ineligible coupons are rejected; redemption limits are enforced under concurrency. |
| FR-009.1 | P1 | Validate delivery serviceability and manage fulfillment. | Unsupported PIN codes are rejected before confirmation; eligible orders can be picked, packed and dispatched. |
| FR-009.2 | P1 | Track shipments and delivery outcomes. | Duplicate tracking events are harmless; delivery updates are visible to customers. |
| FR-010.1 | P1 | Send order, shipment and refund notifications. | Failed deliveries are retried without blocking the core order workflow; attempts are recorded. |
| FR-011.1 | P1 | Request, approve and inspect eligible returns. | Return quantities cannot exceed delivered eligible quantities; rejected returns do not trigger refunds. |
| FR-011.2 | P1 | Coordinate return refunds and restocking. | Refunds and restocking occur only after applicable approval and inspection; duplicate events have no duplicate effect. |
| FR-012.1 | P2 | Provide AI product discovery and customer assistance. | AI retrieves authorized information through APIs; it cannot bypass access controls or directly modify business databases. |
| FR-013.1 | P1 | Provide sales, inventory and fulfillment reports. | Authorized users can view defined metrics with a documented freshness timestamp. |
| FR-014.1 | P2 | Provide versioned external integration APIs. | Authorized clients can access documented contracts; incompatible changes require versioning. |
| FR-015.1 | P0 | Validate delivery PIN code and initial serviceability rules at checkout. | Invalid or unsupported destinations are rejected using a configurable local eligibility policy. |
| FR-015.2 | P0 | Calculate and snapshot order pricing, discounts and applicable tax inputs. | Totals reconcile with line items and rounding policy; initial tax rules are configurable and explicitly simulated until validated. |

### Order and payment lifecycle baseline
Online: Pending → InventoryReserved → PaymentPending → Confirmed → Processing → Shipped → Delivered.
COD: Pending → InventoryReserved → Confirmed → Processing → Shipped → Delivered.
Cancellation and failure transitions are allowed only under documented policies. Payment status is separate (e.g. Pending, Succeeded, Failed, RefundPending, Refunded); COD additionally tracks collection and remittance. Partial refunds and returns are tracked by amounts and quantities, not only a single status flag. Timeouts are not proof of payment failure. Detailed transition tables will be designed in the Order and Payment epics.

### Scope notes
Basic delivery eligibility is P0; full carrier integration and fulfillment are P1. Initial single-warehouse allocation is intentional; split shipments are deferred. Real provider contracts, tax rules, invoice format and return policies remain open decisions.

## Non-functional requirements

Targets below are design and test hypotheses, not measured performance or production SLAs. P0 means foundational or core-release requirement, not necessarily Sprint 0 implementation.

| ID | Quality attribute | Proposed requirement and verification |
|---|---|---|
| NFR-001 | Performance | Catalog read API p95 ≤ 300 ms at 20 requests/sec for 10 minutes, with 10,000 seeded SKUs, warmed service and documented cache state. Measure error rate (target <1%) and latency using a load test; record hardware and environment. |
| NFR-002 | Scalability | Stateless API instances should support horizontal scaling without losing durable business state. Verify with two instances in a suitable environment later. |
| NFR-003 | Availability | Aspirational production availability target 99.9% monthly for core customer APIs. Define measurement boundaries and validate against actual deployment budget before adopting an SLA. |
| NFR-004 | Consistency | Enforce stock, payment and order invariants transactionally within the owning service; coordinate cross-service workflows with eventual consistency. Verify concurrent checkout and compensation tests. |
| NFR-005 | Idempotency | Duplicate requests, messages and callbacks must not duplicate orders, charges or stock movements. Verify replay and concurrent duplicate tests; document key retention and scope. |
| NFR-006 | Resilience | External calls have bounded timeouts and safe retries with backoff; uncertain payment outcomes are reconciled rather than blindly retried. Verify fault injection and recovery. |
| NFR-007 | Messaging reliability | Persist state and outgoing events atomically using an outbox where needed; support at-least-once delivery, consumer deduplication and dead-letter handling. Verify broker outage and duplicate delivery. |
| NFR-008 | Security | Use OIDC/OAuth 2.0, token validation, least privilege, resource ownership checks and HTTPS outside isolated local development. Verify unauthorized and forbidden request tests. |
| NFR-009 | Secrets and privacy | Never commit secrets or store card numbers/CVV. Redact tokens and personal data from logs; restrict access to addresses and payment metadata. Verify secret scanning and log inspection. |
| NFR-010 | Observability | Structured logs, correlation IDs, traces and metrics must support diagnosis of order and payment workflows. Verify correlation across participating services. |
| NFR-011 | Auditability | Record actor, timestamp, action and relevant state changes for critical operations; restrict modification of audit records. Verify inventory and refund audit trails. |
| NFR-012 | Recoverability | Proposed production RPO ≤ 24 hours and RTO ≤ 4 hours, subject to business approval. Demonstrate backup restoration and measure actual recovery time; revisit stricter payment/order recovery needs before launch. |
| NFR-013 | Maintainability | Document service boundaries, enforce architecture dependency rules, and test critical domain invariants. Verify CI and architecture tests. |
| NFR-014 | Deployability | Each service owns its build and migrations and can be independently deployed with compatible contracts. Verify CI builds and migration procedures. |
| NFR-015 | Local development | Support incremental development on Windows 11 with 8 GB RAM. Sprint 0 requires only PostgreSQL plus the Catalog API and development tools; start other infrastructure on demand. Verify documented startup on the actual laptop. |
| NFR-016 | Accessibility | Customer portal targets WCAG 2.2 AA for core journeys; verify keyboard navigation, labels and contrast, supplemented by manual testing. |
| NFR-017 | Data retention | Define retention and deletion policies for personal data, orders and audit records before production; reconcile deletion requests with applicable recordkeeping obligations. |
| NFR-018 | API compatibility | Version public API and event contracts; use backward-compatible changes where practical and contract tests for critical integrations. |

### Verification stages
Sprint 0: reproducible local setup, build, basic tests, health checks and CI. Core release: concurrency, idempotency, authorization and failure recovery tests. Later: load, accessibility, backup restoration and cloud deployment validation. Do not claim production readiness until applicable targets are measured and compliance obligations reviewed.

### Open decisions
Production traffic model, infrastructure budget, retention periods, exact timeout/retry limits, recovery targets and availability measurement boundaries require refinement. The performance workload and recovery numbers above are provisional engineering defaults selected for testability, not user-approved business commitments.
