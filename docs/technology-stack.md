# CommerceFlow — Technology Stack

Issue: CF-001 | Version: 1.2 | Status: Proposed baseline pending review

## Context
Single retailer, physical products, multiple warehouses, INR, online payments and COD. The target architecture supports independent service ownership and distributed-system learning. Local development must fit an 8 GB Windows laptop. Adopt technologies incrementally rather than deploying the entire target stack.

## Backend

| Choice | Purpose and rationale | Alternative / trade-off | Adoption |
|---|---|---|---|
| .NET 10 LTS, C#, ASP.NET Core | Familiar supported runtime and REST APIs | Other runtimes increase learning and operational overhead | Sprint 0 |
| EF Core 10, compatible Npgsql | PostgreSQL mapping and migrations | Dapper/raw SQL for measured hot paths; ORM abstraction has costs | Sprint 0 |
| OpenAPI, Swagger UI, Asp.Versioning | Discoverable versioned contracts; development-only interactive UI | Handwritten contracts require synchronization | Sprint 0 |
| FluentValidation | Explicit application input rules | Built-in validation for simple cases; domain invariants remain in domain | Feature development |
| MediatR, Mapster | Optional dispatch and mapping | Direct handlers and manual mapping reduce indirection; review licenses and compatibility | When justified |
| ASP.NET Core BFF, IHttpClientFactory, typed clients, Task.WhenAll | Client-specific response composition; parallel independent reads | Single mandatory shared BFF; route groups and permission policies; no bypass; added network hop and failure handling | Before first frontend business integration |
| YARP | Programmable reverse proxy | Managed APIM at cloud edge; avoid redundant policies | Integration |
| Microsoft.Extensions.Http.Resilience / Polly | Bounded timeouts, retry and circuit breaking | Custom policies increase maintenance; never blindly retry charges | Integration |
| BackgroundService | Outbox publishing and recovery workers | Dedicated worker deployment when scale warrants | Messaging |

Clean Architecture dependency rules: Domain independent; Application references Domain; Infrastructure implements application ports; API composes dependencies. Use DDD for complex domains, selective CQRS, EF DbContext as unit of work, aggregate repositories only where useful. Saga orchestration, transactional outbox and inbox support at-least-once processing, not exactly-once delivery.

## Frontend and design

| Choice | Rationale / alternative | Adoption |
|---|---|---|
| Figma | Browser-based wireframes and prototypes; Penpot alternative | UI/UX phase |
| React, TypeScript, Vite | Shared ecosystem and typed SPA development; Angular alternative | Frontend foundation |
| MUI (Admin Portal only) | Operational forms, tables, dialogs and dashboards; MUI X Data Grid Community where suitable | Frontend foundation |
| Custom CSS (Customer Storefront) | Distinctive branded experience using CSS Modules, CSS Variables, Grid and Flexbox; greater styling and accessibility effort | Frontend foundation |
| Radix UI, Lucide React | Optional accessible headless primitives and icons for storefront; adopt only when needed | Feature development |
| React Router | Client navigation; framework router if architecture changes | Frontend foundation |
| TanStack Query | Server state and caching | Avoid duplicating API data in Redux | Feature development |
| Redux Toolkit | Shared client state only when needed | Local state/context for simple needs | Feature development |
| Axios | HTTP client and interceptors | Native fetch is a viable simpler option | Feature development |
| React Hook Form, Zod | Form state and validation | Native forms for simple cases; server validates independently | Feature development |
| pnpm workspaces | Customer/admin apps and selected shared packages | Separate repos add coordination overhead | Frontend foundation |
| Storybook | Isolated component documentation | Defer until component reuse warrants it | Later |

### Independent frontend UI strategies

- Admin Portal: React + TypeScript + Material UI, with a dedicated MUI theme.
- Customer Storefront: React + TypeScript + custom CSS. Use CSS Modules for component styles, CSS Variables for design tokens, and global CSS for resets and typography. Use responsive layouts and accessible semantic HTML. No MUI dependency by default.
- Both applications share routing, server-state, form and testing technology choices above, but remain independently deployable.
- Share API clients, contract types, utilities, validation and design tokens only when actual reuse warrants it. Do not force shared visual components across different UI systems. Keep server-side validation authoritative.
- Test keyboard navigation, focus management, contrast, responsive layouts and screen-reader behavior. Evaluate MUI X licensing before using advanced grid features. Tailwind is not required initially.
- Vite SPA remains the initial baseline; evaluate storefront SEO and rendering requirements before public production deployment.

See [development guide](development-guide.md#repository-and-code-organization) for the canonical frontend layout. See ADR-007 in [architecture decisions](architecture-decisions.md).

## Data and communication

| Choice | Rationale / trade-off | Adoption |
|---|---|---|
| PostgreSQL | ACID transactions, constraints, logical databases per service; SQL Server alternative | Sprint 0, Catalog only |
| Redis / StackExchange.Redis | Cache-aside for measured read bottlenecks; invalidation and memory costs | Later |
| REST over HTTPS | Immediate queries and validation; gRPC deferred until a concrete need | Sprint 0 onward |
| Azure Service Bus | Durable command queues and event subscriptions; cost and cloud dependency | Messaging phase |
| RabbitMQ | Conditional local alternative if emulator is too heavy; semantics differ | Messaging phase only |
| Kafka | Replay/streaming alternative; not needed for initial workflows | Deferred |
| Azure Blob Storage | Product images and documents; local adapter first | Cloud phase |

Use one local PostgreSQL instance with separate databases and credentials. No cross-service joins or direct database access. Redis is not the source of truth for stock. Test actual Service Bus behavior before cloud release; local broker success is insufficient.

## Identity and security
Keycloak provides local OIDC authentication. Browser clients use Authorization Code with PKCE; services validate issuer, audience, signature and lifetime and enforce resource-level authorization. Entra ID is a future option for workforce identity; customer identity requirements must be evaluated separately. Use .NET User Secrets locally, environment injection for containers and Key Vault/managed identities in Azure where supported. Never commit secrets or store card details. Simulate payments and shipping initially. Review OWASP risks and dependency vulnerabilities.

## AI (deferred)
Python, FastAPI and Pydantic provide a separate AI API. Use a hosted LLM and embeddings through provider adapters, with mock adapters for tests. Qdrant is a candidate vector store; PostgreSQL pgvector is an alternative if operational simplicity wins. RAG and constrained tool calling support product discovery and assistance. Enforce user authorization on business API calls; no direct business database access, payment secrets or unrestricted write tools. Evaluate prompt injection, retrieval quality, cost and latency. No local LLM on the 8 GB laptop initially.

## Infrastructure and delivery

| Choice | Purpose / trade-off | Adoption |
|---|---|---|
| Docker Compose | Reproducible local dependencies, named volumes and profiles | Sprint 0 |
| GitHub Actions | PR restore/build/test; later image publishing and deployment | Sprint 0 |
| Azure Container Apps | Initial managed container hosting candidate, less operational overhead than AKS | Cloud phase |
| Azure Database for PostgreSQL, Service Bus, Blob, Key Vault, ACR | Managed persistence, messaging, storage, secrets and images | Cloud phase |
| Azure Static Web Apps | Candidate SPA hosting | Cloud phase |
| APIM | Optional managed API edge, evaluate overlap with YARP | Cloud phase |
| Azure Managed Redis | Managed caching candidate; verify pricing and availability | Optimization/cloud |
| AKS, Kubernetes, Helm | Orchestration learning and advanced deployment; substantial overhead | Later |
| Terraform | Proposed infrastructure as code; Bicep alternative | Cloud phase |

Cloud resources are not assumed free. Estimate costs, set budgets and verify service availability before provisioning. Use least-privilege deployment identities and protected branches. Keep production migrations in a controlled job.

## Testing and observability

| Choice | Purpose | Adoption |
|---|---|---|
| xUnit, built-in assertions or Shouldly, Moq where useful | Unit tests and test doubles; check package licenses | Sprint 0 |
| WebApplicationFactory, Testcontainers | API and real PostgreSQL integration tests; avoid EF InMemory for relational correctness | Sprint 0 baseline |
| Architecture tests | Enforce dependency direction | Sprint 0 |
| pytest | Python unit and integration tests | AI phase |
| Vitest, React Testing Library | Frontend unit/component tests | Frontend phase |
| Playwright | End-to-end browser workflows | Integration |
| k6, OWASP ZAP | Load and security testing in authorized environments | Later |
| Serilog | Structured logs; redact PII and secrets | Early development |
| OpenTelemetry | Traces, metrics and correlation across services | Integration |
| Azure Monitor / Application Insights | Cloud telemetry | Cloud phase |
| Prometheus / Grafana | Optional local/cluster observability learning | Later |

## Sprint 0 scope
Install/use only the .NET SDK, IDE, Git, Docker/Compose, PostgreSQL, EF Core/Npgsql, OpenAPI/versioning, health checks, test baseline and GitHub Actions. Provision catalog_db only. Do not start Redis, Keycloak, broker, frontend, Kubernetes or AI infrastructure yet. Exact dependency versions will be pinned and compatibility verified in implementation tickets; no package or infrastructure tests are claimed by this document.

## Open decisions
- Local broker versus cloud development namespace; evaluate memory and cost.
- Customer identity provider for cloud deployment; Entra workforce identity is not automatically customer identity.
- Container Apps versus AKS, APIM need, Terraform versus Bicep.
- Mapping/mediator packages, licenses and exact versions.
- AI provider, vector store, data retention and cost limits.

## Review criteria
Every adopted technology has a business or learning purpose, an adoption phase and an acknowledged trade-off. Verify consistency with service boundaries, communication patterns, database strategy and NFRs. Record major decisions in ADRs; revise this baseline when evidence changes.
