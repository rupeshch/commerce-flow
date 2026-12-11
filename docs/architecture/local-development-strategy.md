# CommerceFlow — Local Development Strategy

**Issue:** CF-001 | **Version:** 1.0 | **Status:** Proposed for review

## 1. Context and goals
Windows 11, 8 GB RAM, Intel i7-8650U and Visual Studio 2026 constrain concurrent workloads. Optimize for reproducible, incremental development rather than running the entire target architecture. Resource budgets are estimates, not benchmarks.

## 2. Execution model
Run .NET 10 APIs natively using Visual Studio or dotnet CLI. Run React/Vite apps natively, one at a time: Admin uses MUI; Customer uses CSS Modules and CSS variables. Run Python in a virtual environment when needed. Use Docker Desktop with WSL 2 for dependencies. Containerize applications for deployment and targeted integration testing later. Open individual service solutions rather than all services.

## 3. Resource management
Proposed starting configuration in `%USERPROFILE%/.wslconfig`:
```ini
[wsl2]
memory=3GB
processors=2
swap=2GB
```
Stop containers and save WSL work before `wsl --shutdown`; restart Docker Desktop. The memory setting is a cap, not a reservation. Measure Windows Task Manager, `docker stats --no-stream`, and build/test duration; reduce concurrent workloads before changing limits. Swap is not a substitute for RAM. Do not run Kubernetes, local LLMs or full telemetry stacks initially.

## 4. Compose topology
Use `infrastructure/docker/compose.yaml` and `.env.example`; ignore real `.env` files. PostgreSQL is the only default service. Add optional profiles progressively: cache (Redis), identity (Keycloak), messaging (broker), ai (Qdrant), observability (telemetry). Pin supported image versions when implementing; avoid latest tags. Use health checks, named volumes and loopback-bound host ports. One PostgreSQL instance hosts independent logical databases and credentials; provision only catalog_db in Sprint 0. Bootstrap scripts execute only on fresh PostgreSQL data directories; subsequent provisioning must be explicit and repeatable. Separate runtime and migration roles; deny cross-database access. Never use production data locally.

From repository root, after CF-004 implements the file:
```powershell
docker compose -f infrastructure/docker/compose.yaml up -d
docker compose -f infrastructure/docker/compose.yaml ps
docker compose -f infrastructure/docker/compose.yaml logs postgres
docker stats --no-stream
docker compose -f infrastructure/docker/compose.yaml stop
```
Optional profiles use `--profile cache` etc. Stop unused profile containers explicitly; changing profiles does not automatically stop them. `down` removes containers/networks but normally retains named volumes; `down -v` destroys declared named volumes and is not routine cleanup.

## 5. Proposed port registry
All ports are host-side development defaults, subject to conflict checks. HTTPS endpoints require trusted development certificates; container-to-container traffic uses service DNS and container ports, not localhost.

| Component | Port |
|---|---:|
| Customer Vite | 5173 |
| Admin Vite | 5174 |
| YARP | 7000 |
| Catalog | 7101 |
| Customer | 7102 |
| Cart | 7103 |
| Inventory | 7104 |
| Order | 7105 |
| Payment | 7106 |
| Promotion | 7107 |
| Shipping | 7108 |
| Notification | 7109 |
| Returns | 7110 |
| Reporting API | 7111 |
| AI API | 8000 |
| PostgreSQL | 5432 |
| Redis | 6379 |
| Keycloak | 8080 |
| RabbitMQ (conditional) | 5672 / 15672 |
| Qdrant | 6333 |

Use launchSettings.json for nonsecret .NET development endpoints and Vite strictPort for frontend ports. Document any additional HTTP/HTTPS bindings. Do not expose local databases to the LAN.

## 6. Configuration and secrets
Commit safe defaults in appsettings.json and appsettings.Development.json; use .NET User Secrets or environment variables for credentials. Example (run in API project directory after creation):
```powershell
dotnet user-secrets init
dotnet user-secrets set 'ConnectionStrings:CatalogDb' 'Host=localhost;Port=5432;Database=catalog_db;Username=catalog_app;Password=<local-password>'
```
User Secrets are not encrypted and are development-only. Avoid actual secrets in shell history, logs, screenshots or Git. Compose .env is plaintext local configuration, not a vault. VITE_ variables are public browser configuration; never place secrets there. Use Key Vault in cloud. Explicit CORS origins; never disable TLS validation or authentication globally.

## 7. Development scenarios
| Scenario | Active workload |
|---|---|
| Sprint 0 | Catalog API + PostgreSQL |
| Catalog UI | Catalog API + PostgreSQL + one Vite app |
| Authentication | One API + Keycloak + PostgreSQL; monitor memory |
| Checkout | Selected one or two real services + database + controlled stubs; full workflow in CI or suitable remote environment |
| AI | FastAPI + hosted model/mock + Qdrant only when required |

Use typed interfaces and deterministic fakes for unavailable dependencies, with failure and timeout cases. Frontend can use MSW or fixture responses. Mock mode must be explicit and development/test-only; production must fail closed. Use simulated payment and shipping providers, never real card data. Fakes do not establish distributed correctness. Validate real broker, database, auth and Saga behaviour in integration environments.

## 8. Messaging decision gate
Azure Service Bus is the target. Evaluate emulator resource consumption and feature support before choosing local implementation; its additional dependencies may exceed the laptop budget. RabbitMQ is a conditional local alternative, not a semantic substitute. Prefer a single real broker implementation for initial workflow development where feasible; use a controlled fake for isolated tests. Verify Service Bus-specific locks, settlement, redelivery, DLQ and duplicate handling before Azure deployment. Cloud resources require explicit budget approval.

## 9. Testing and debugging
Use Visual Studio breakpoints, Swagger/OpenAPI and structured logs. Run targeted dotnet test commands. Testcontainers uses isolated real PostgreSQL instances; avoid running unnecessary Compose services concurrently and limit test parallelism if memory pressure occurs. CI must run full relevant integration tests with clean databases. Use health endpoints, correlation IDs and sanitized logs. Keep development auth representative of production; test-only authentication handlers must never ship enabled.

## 10. Daily workflow and troubleshooting
Pull intended branch, start required dependencies, verify health, run selected API, optionally run one frontend, test and stop unused processes. Check port conflicts with `Get-NetTCPConnection`, Docker logs, database credentials, and health status. Use named volumes for persistence, not backup; export important local fixtures separately. Keep seed data deterministic and free of personal data. Never delete volumes to resolve a routine startup failure without confirming data loss is acceptable.

## 11. Implementation and acceptance
CF-004 implements Compose and database bootstrap; CF-005 validates connectivity; CF-006 creates Catalog solution; CF-007 establishes migrations; CF-008 health and API documentation; CF-009 tests; CF-010 CI. Verify fresh checkout startup, database isolation, persistence across restart, secret exclusion, health checks and targeted tests on the actual laptop. Record memory usage and revise limits if needed. No performance or compatibility tests have been performed by this document. Port choices, WSL limits, image versions and broker selection remain subject to implementation verification.
