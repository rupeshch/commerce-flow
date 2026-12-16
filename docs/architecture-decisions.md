# CommerceFlow — Architecture Decisions

CF-001 | Review each record before changing its status to Accepted. Preserve superseded decisions and link replacements. Implementation is not yet validated.

## ADR-001: Microservices architecture

**Status:** Proposed for final review (direction previously agreed).

**Decision:** Use bounded business services in a monorepo, introduced incrementally. Identity is external; reporting is a projection.

**Rationale:** The learning objective justifies distribution, not an assumed production scale requirement.

**Alternatives Considered:** Traditional monolith: simplest deployment but weak independent boundaries. Modular monolith: credible and cheaper for a small team; less direct experience with distributed operations.

**Consequences:** Independent evolution; higher operational cost, latency and eventual consistency.

**Revisit Conditions:** Revisit if operational overhead prevents feature delivery or boundaries prove unstable.

**Implementation:** See [architecture](architecture.md).

## ADR-002: Clean Architecture

**Status:** Proposed for final review (direction previously agreed).

**Decision:** Use API, Application, Domain and Infrastructure projects per business service.

**Rationale:** Explicit dependency boundaries isolate business rules from frameworks.

**Alternatives Considered:** Traditional layers: simpler but can couple business rules to infrastructure. Vertical slices: useful for feature organization and compatible with selected architecture.

**Consequences:** More projects and mapping; risk of unnecessary abstraction.

**Revisit Conditions:** Revisit project granularity if simple services incur disproportionate ceremony.

**Implementation:** See [technology stack](technology-stack.md).

## ADR-003: PostgreSQL as primary database

**Status:** Proposed for final review (direction previously agreed).

**Decision:** Use PostgreSQL with EF Core and compatible Npgsql provider.

**Rationale:** Relational integrity and portable local/cloud tooling meet current requirements.

**Alternatives Considered:** SQL Server: familiar and capable; MySQL: viable relational alternative; MongoDB: useful document model but not required for core relational invariants.

**Consequences:** New PostgreSQL-specific skills; provider-specific SQL and migration testing required.

**Revisit Conditions:** Revisit if measured workloads or regulatory constraints require another engine.

**Implementation:** See [architecture](architecture.md).

## ADR-004: Database per service

**Status:** Proposed for final review (direction previously agreed).

**Decision:** Separate logical databases and credentials per service on one local PostgreSQL instance.

**Rationale:** Logical isolation without one container per service.

**Alternatives Considered:** Shared database: easy joins but tight coupling. Schema per service: useful intermediate isolation but shared database boundary.

**Consequences:** Shared server failure domain; distributed consistency and reporting complexity.

**Revisit Conditions:** Revisit physical placement for measured resource contention, security or recovery requirements.

**Implementation:** See [architecture](architecture.md).

## ADR-005: Hybrid communication strategy

**Status:** Proposed for final review (direction previously agreed).

**Decision:** Use REST for immediate requests and Azure Service Bus for commands/events; Order orchestrates checkout Saga.

**Rationale:** Explicit workflow state and asynchronous recovery suit distributed business operations.

**Alternatives Considered:** REST only: simple but temporal coupling. Event-only: awkward for immediate queries. gRPC: useful for typed RPC but not currently necessary.

**Consequences:** Eventual consistency, duplicate delivery, contract evolution and operational overhead.

**Revisit Conditions:** Revisit broker topology and local option after resource and integration tests; Kafka only for demonstrated streaming needs.

**Implementation:** See [architecture](architecture.md).

## ADR-006: Resource-efficient local development

**Status:** Proposed for final review (direction previously agreed).

**Decision:** Run selected .NET and frontend processes natively; containerize dependencies with Compose profiles.

**Rationale:** Minimizes simultaneous workloads while retaining reproducible infrastructure.

**Alternatives Considered:** Fully containerized: consistent but heavier. Fully native: fewer container resources but more dependency setup drift.

**Consequences:** Native/container differences require CI and deployment tests.

**Revisit Conditions:** Revisit after measuring memory, build times and full workflow test requirements.

**Implementation:** See [development guide](development-guide.md).

## ADR-007: Independent frontend UI strategies

**Status:** Proposed for final review (direction previously agreed).

**Decision:** React/TypeScript/Vite for both; MUI for admin; custom CSS Modules and CSS variables for storefront.

**Rationale:** Match component strategy to each portal rather than forcing visual reuse.

**Alternatives Considered:** MUI everywhere: faster reuse but less storefront visual control. Custom CSS everywhere: greater control but unnecessary admin component effort.

**Consequences:** Two styling approaches; additional storefront accessibility and responsive testing.

**Revisit Conditions:** Revisit if accessibility, SEO, maintenance or measured performance requires a different approach.

**Implementation:** See [technology stack](technology-stack.md).

## ADR-008: Mandatory shared API composition layer

**Status:** Proposed for final review (supersedes selective routing and separate BFFs).

**Decision:** One private `CommerceFlow.BFF` behind YARP for every frontend business API request. Separate Customer/Admin/Common routes, feature modules and permission policies. Forward simple requests; aggregate selected reads. No trusted client-type header, gateway bypass, business database or Saga ownership. Order owns checkout orchestration.

**Rationale and alternatives:** Gateway-only or selective BFF routing reduces hops and cost, but weakens the uniform client contract boundary. Separate BFFs improve independent scaling, deployment and isolation, but add operational overhead for two developers. One shared service balances learning and maintainability; this is a shared composition layer rather than classical one-BFF-per-client.

**Consequences:** Extra latency and shared failure domain; require bounded calls, authorization, tracing, explicit partial failures and contract tests. Introduce before first UI integration, not Sprint 0. Avoid duplicating business logic or blindly mirroring internal endpoints.

**Revisit:** Measure latency, resource use, release coupling and customer/admin interference. Split only for demonstrated independent scaling, security, availability or team needs; reconsider mandatory forwarding if it adds no contract value. Use reporting projections for expensive reads. See [architecture](architecture.md#gateway-bff-and-api-aggregation).

## ADR-009: Feature-based code organization

**Status:** Proposed for final review.

**Decision:** Group backend application use cases and React business modules by feature while retaining Clean Architecture project boundaries for business services. Use lightweight Gateway/BFF and modular FastAPI layouts.

**Rationale and alternatives:** Global folders by technical type are simple initially but scatter related changes. Full vertical-slice projects per feature add ceremony. Feature folders balance discoverability and consistency.

**Consequences:** Requires explicit dependency direction and disciplined shared code; do not create empty folders or enforce identical internal structures across all components.

**Revisit:** Validate Catalog in CF-006 and frontend foundation when implemented. See [development guide](development-guide.md#repository-and-code-organization).
