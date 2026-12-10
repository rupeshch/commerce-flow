# C4 Level 2 — Target containers

Status: Proposed | Work item: CF-001

```mermaid
flowchart TB
 subgraph CF[CommerceFlow]
 CP[Customer portal - React] -->|HTTPS| GW[YARP gateway]
 AP[Admin portal - React] -->|HTTPS| GW
 CP -->|OIDC PKCE| AUTH[Keycloak]
 AP -->|OIDC PKCE| AUTH
 AUTH --> ADB[(Identity DB)]
 GW --> CAT[Catalog API]
 GW --> CUS[Customer API]
 GW --> CART[Cart API]
 GW --> ORD[Order API and saga worker]
 GW --> INV[Inventory API and worker]
 GW --> PAY[Payment API and worker]
 GW --> PRO[Promotion API]
 GW --> SH[Shipping API and worker]
 GW --> RET[Returns API and worker]
 GW --> REP[Reporting API and projection worker]
 GW --> AI[FastAPI AI service]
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
 AI -->|Authorized business API calls| GW
 end
 PAY --> PP[Simulated payment adapter initially]
 SH --> SP[Simulated shipping adapter initially]
 NOT --> EMAIL[Email provider]
 AI --> LLM[Hosted LLM later]
```

All business APIs enforce authorization independently of the gateway. Internal service calls use authenticated service identities; AI calls must also preserve user authorization. Database names denote logical ownership, not separate physical servers. Workers may share a deployable with their owning API initially; separate deployment is optional. Broker target: Azure Service Bus; local implementation to be decided after resource testing. No cross-service database joins. Reporting uses projections, not operational database access. Telemetry and secrets management are omitted from the diagram for readability.

P0: identity, customer, catalog, cart, inventory, order, simulated payments and basic delivery eligibility. P1: promotion, shipping, notifications, returns, reporting. P2: AI and advanced integrations. Sprint 0: Catalog skeleton and PostgreSQL only.
