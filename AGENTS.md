# CommerceFlow — repository agent instructions

## Before changing code
- Read the assigned ticket and acceptance criteria; inspect existing code and applicable nested instructions. If issue access is unavailable, ask for its contents.
- Consult relevant sections of [requirements](docs/requirements.md) for business behavior, [architecture](docs/architecture.md) for boundaries and workflows, [technology stack](docs/technology-stack.md) for dependencies, [development guide](docs/development-guide.md) for layout/setup, and [decisions](docs/architecture-decisions.md) for trade-offs. Do not load every document for trivial changes.
- Identify conflicts, assumptions and affected components; report material conflicts before changing architecture. Proposed ADRs are not approval to implement future scope.

## Engineering rules
- .NET 10 business services follow Clean Architecture and feature-based use cases. Domain stays independent; no cross-service database access or shared domain entities. Follow reference layouts without empty scaffolding or unnecessary abstractions.
- UI business API calls must target YARP only; never expose private service or BFF endpoints. Local direct API diagnostics are permitted. Every frontend business request must traverse YARP then the single CommerceFlow.BFF; no gateway bypass. Separate Customer/Admin/Common route groups and permission policies; never trust client headers for authorization. Aggregate only when needed. Order owns checkout Saga; Inventory owns stock; Payment owns charges/refunds. Never treat uncertain payment as failure or retry blindly.
- Use PostgreSQL, safe migrations, scoped credentials, input validation, cancellation and bounded remote calls. Respect idempotency and authorization; never commit secrets or log sensitive data.
- Admin uses React/MUI; storefront uses React/custom CSS Modules and variables. TanStack Query for server state; Redux Toolkit only as needed. Keep shared code feature-independent. AI accesses authorized business APIs only.
- Keep local workloads small (8 GB RAM); follow Compose profiles. Do not start unrelated services or provision cloud resources without approval.

## Delivery
- Keep changes within ticket scope; justify new dependencies and significant design changes. Add relevant tests and run applicable builds/tests. Report actual results, skipped checks and blockers. Update affected documentation only when behavior or decisions change.
- Do not commit, push, merge, delete branches, or perform destructive database operations without explicit authorization. Never work directly on main/develop for feature changes.
- Challenge proposed designs against business value, security, reliability, cost, maintainability and learning value; explain alternatives and avoid speculative complexity. Prefer existing conventions and simple working code. Do not invent requirements or claim unexecuted tests passed.
