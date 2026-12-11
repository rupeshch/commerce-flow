# CommerceFlow – Database Ownership Strategy

Status: Proposed baseline | CF-001 | Version 1.0

## 1. Decision and scope
Use PostgreSQL with a logical database per service. Locally, share one PostgreSQL instance to conserve memory; provision only catalog_db in Sprint 0. Production placement will depend on workload, cost, recovery and isolation needs. Shared instances retain a common failure domain and resource contention. A schema-per-service approach is a valid alternative but is not selected. A modular monolith would be simpler operationally; independent data ownership is a learning objective here.

## 2. Ownership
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

## 3. Access and boundaries
- Each service owns its writes, reads, schema and migrations. No cross-service SQL, foreign keys, FDW, dblink or shared EF entities. Use authorized APIs or event-derived projections.
- Separate database owner/migration role from least-privilege runtime login. Runtime role gets CONNECT, schema USAGE and necessary table/sequence permissions only; no DDL, superuser or other service access. Revoke default PUBLIC CONNECT on service databases and unnecessary schema CREATE privileges; configure default privileges for objects created by the migration role. Test negative access explicitly.
- Bootstrap with an administrative role only for provisioning. Keep passwords in local user secrets or environment variables, production secret manager; never commit secrets. Use TLS in deployed environments and private network access. Local database port binds to loopback when host access is required.

## 4. Data modeling conventions
- PostgreSQL snake_case identifiers, plural table names, UUID primary keys, explicit NOT NULL, unique and check constraints. Use foreign keys within a service only. External IDs are UUID references without database-enforced cross-service integrity.
- Monetary values: C# decimal and PostgreSQL numeric(19,4) as proposed storage precision, currency ISO 4217 INR; round payable amounts to paise using explicit business rules. Never use floating point for money. Tax/rounding rules require separate validation.
- UTC instants: timestamptz and UTC DateTime or zero-offset DateTimeOffset; local dates use date. Store time zone separately when business meaning requires it.
- Use JSONB selectively for flexible attributes or message payloads, not as a replacement for relational constraints. Index actual query patterns; unique SKU and provider transaction identifiers where appropriate. Review EXPLAIN ANALYZE on safe representative queries.
- Order items store purchased SKU, name, quantity, agreed price, discount and tax snapshots; delivery address is captured at checkout. Changes in Catalog or Customer must not rewrite historical orders. Minimize personal data and define retention/redaction policies before production.

## 5. Consistency and inventory concurrency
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

## 6. EF Core and migrations
Use compatible EF Core 10 and Npgsql provider versions, one service-owned DbContext per initial service, scoped lifetime, asynchronous operations and cancellation. Domain remains independent of persistence. Configure mappings in Infrastructure. Commit migrations and model snapshot with the owning service. Generate and review migration SQL; use a controlled deployment migration job with separate credentials, not concurrent API startup migrations in production. Use expand/contract changes for rolling deployments. Test upgrades against representative data and document recovery for destructive changes. Local development may use dotnet ef database update. CF-007 will establish actual Catalog migration and schema.

## 7. Reporting and recovery
Reporting consumes versioned integration events into its own read model; tolerate projection lag, deduplicate, monitor freshness and plan rebuild/backfill. No assumption that Service Bus is an indefinite replay log. Backups must cover service databases, identity and relevant configuration; encrypt, restrict access and test restore. Proposed RPO <= 24h and RTO <= 4h are design targets, not proven guarantees. Production point-in-time recovery and retention depend on infrastructure. Independent restores can leave workflows inconsistent; reconcile Saga, payment, inventory and broker state before reopening traffic. Local Docker volume persistence is not a backup.

## 8. Verification and open decisions
- Verify runtime credentials cannot connect to another service database or execute DDL.
- Test concurrent reservations, duplicate requests, all-or-nothing multi-item reservation, expiry/commit races and dispatch/release races using real PostgreSQL.
- Test historical order snapshots, migrations from prior versions, backup restoration and outbox/inbox replay.
- Open: exact entity schemas, warehouse allocation policy, reservation TTL, tax precision rules, retention, production sizing, backup schedule and recovery drill. These belong to subsequent feature/infrastructure tickets.
