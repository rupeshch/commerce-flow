# C4 Level 3 — Catalog API components

Status: Proposed | Work item: CF-001

```mermaid
flowchart TD
 Client[Gateway or authorized client] --> API[Controllers and middleware]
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
