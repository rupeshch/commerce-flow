# CommerceFlow — Development Guide

**Issue:** CF-001 | **Version:** 1.3 | **Status:** Proposed for review

## 1. Context and goals
Windows 11, 8 GB RAM, Intel i7-8650U and Visual Studio 2026 constrain concurrent workloads. Optimize for reproducible, incremental development rather than running the entire target architecture. Resource budgets are estimates, not benchmarks.

## 2. Execution model
Run .NET 10 APIs natively using Visual Studio or dotnet CLI. Run React/Vite apps natively, one at a time: Admin uses MUI; Customer uses CSS Modules and CSS variables. Run Python in a virtual environment when needed. Use Docker Desktop with WSL 2 for dependencies. Containerize applications for deployment and targeted integration testing later. Open individual service solutions rather than all services.

### Run the frontend on Windows

1. Install Node.js **22.18.0** using the Windows installer for your machine from the [Node.js 22.18.0 release directory](https://nodejs.org/dist/v22.18.0/). Open a new PowerShell window in the CommerceFlow repository folder (the folder containing `frontend`). Docker can stay stopped while you run these two starter apps.

2. Check Node, install the workspace's pinned pnpm version once, and check the result. The version commands should print `v22.18.0` and `12.28.0`, respectively.

   ```powershell
   node --version
   npm.cmd install -g pnpm@12.28.0
   pnpm.cmd --version
   ```

3. Install the apps and private API client from the shared lockfile. Run the remaining commands from this same `frontend` folder.

   ```powershell
   cd frontend
   pnpm.cmd install --frozen-lockfile
   ```

4. Start one app and open its address in your browser. Leave PowerShell open while using the app. Press **Ctrl+C** to stop it before starting the other.

   | App | PowerShell command | Open in browser |
   | --- | --- | --- |
   | Customer storefront | `pnpm.cmd dev:customer` | <http://localhost:5173/> |
   | Admin portal | `pnpm.cmd dev:admin` | <http://localhost:5174/> |

5. Run the full frontend check before opening a PR.

   ```powershell
   pnpm.cmd run check
   ```

### Frontend quality checks (CF-020)

Run these commands from `frontend/`. The full check runs formatting verification, lint, type checking, tests with coverage and both production builds. It stops on the first failed step.

| Command | Purpose |
| --- | --- |
| `pnpm.cmd run format` | Apply workspace Prettier formatting to source and configuration files. |
| `pnpm.cmd run format:check` | Check formatting without writing files. |
| `pnpm.cmd run lint` | Lint shared configuration and all three projects. React Hooks and Fast Refresh rules apply only to the apps. |
| `pnpm.cmd run typecheck` | Check both React apps and the API client with the shared strict TypeScript settings. |
| `pnpm.cmd run test` | Run the colocated Vitest suites without coverage. |
| `pnpm.cmd run test:coverage` | Run the same suites once with V8 coverage. |
| `pnpm.cmd run build` | Produce each app's `dist/` output. The API client exports TypeScript source consumed by Vite. |

On an 8 GB machine, stop development servers before a full run. Workspace commands run projects sequentially with one Vitest worker. During development, target a single project or test file.

```powershell
pnpm.cmd --filter customer-storefront run test src/components/TextInput/TextInput.test.tsx
pnpm.cmd --filter admin-portal run test src/app/App.test.tsx
pnpm.cmd --filter @commerceflow/api-client run test:coverage
```

Each project prints a coverage table and writes `coverage/index.html`, `coverage/coverage-summary.json` and `coverage/lcov.info`. Coverage includes TypeScript source under `src/`, including files the tests never import. It excludes test files, test setup and declarations. Keep generated reports out of Git.

The initial CF-020 baseline uses Vitest and V8 coverage 5.1.2 on Node.js 22.18.0. These measurements have no pass/fail thresholds.

| Project | Tests | Statements | Branches | Functions | Lines |
| --- | ---: | ---: | ---: | ---: | ---: |
| Customer storefront | 21 | 97.22% | 96.15% | 100% | 97.22% |
| Admin portal | 12 | 97.18% | 94.44% | 100% | 98.50% |
| API client | 25 | 100% | 93.33% | 100% | 100% |

[Frontend CI](../.github/workflows/frontend-ci.yml) runs on pushes and pull requests targeting `develop` or `main`. For affected projects it reads the Node and pnpm pins from `.node-version` and `package.json`, caches the pnpm store using the lockfile and restores with `--frozen-lockfile`. Download the `frontend-coverage` artifact from the workflow run within seven days. It contains reports from the projects that ran, including available reports from failed tests.

### How CI selects projects

The existing branch and event rules determine which workflows start. [The change detector](../.github/scripts/affected.py) compares the PR head with its merge base or the previous and current tips of a push. A new feature or release branch uses the merge base with `origin/develop`. Renames count on both sides. Manual dispatch and unavailable history run the full eligible workflow. Required Catalog check names still report when the build and test steps are skipped.

| Changed files | Work selected |
| --- | --- |
| One or both directories under `frontend/apps/` | Format-check, lint, typecheck, test with coverage and build only the affected apps. |
| API client, workspace lockfile or shared frontend configuration | Check all three frontend projects and build both apps. Both apps consume the client. |
| Catalog solution, shared backend build inputs, `global.json` or `init-catalog.sh` | Build and test Catalog under the existing backend event policy. |
| Workflow definition | Validate the corresponding workflow's projects. |
| Shared change detector, its tests, `.editorconfig` or `.gitattributes` | Run all eligible checks. |
| Documentation outside the project trees | Skip application setup, builds and tests. |

Mixed changes combine the applicable rows. Catalog is currently the only backend service with a solution. When adding another service, register its inputs and checks separately. Run `python -B -m unittest discover -s .github/scripts` from the repository root to verify the selection rules.

### Frontend routes, fixtures and gateway configuration (CF-019)

The storefront serves Home at `/` and Products at `/products`. Admin replaces `/` with `/products` and also serves `/categories`. Each app uses its own BrowserRouter, nested layout and Not Found page. Configure the web host to serve that app's index for UI deep links. Keep API paths outside the SPA fallback. The admin layout is the future permission boundary for navigation. It grants no access and has no signed-in identity. Server policies must protect all admin data before integration.

Both apps create one QueryClient per mount. Queries stay fresh for 30 seconds and do not refetch on window focus. Queries and mutations have retries disabled. Features can override defaults with their own query options. The workspace test script runs projects sequentially with one Vitest worker each.

Development and tests enable labelled fixture previews. Set `$env:CF_FIXTURES = 'false'` before starting a development server to inspect the unavailable state. Clear it with `Remove-Item Env:CF_FIXTURES` and restart to restore samples. Tests use their own fixture mode. Builds and preview servers always disable fixtures. No page makes a live business request.

The private `@commerceflow/api-client` exports `getJson<T>(group, path, { query, signal })` for future feature queries. Pass a group of `customer`, `admin` or `common` and an unencoded path such as `items/123` without a leading slash. Query values are encoded separately. The caller owns response contracts and domain validation. A 30-second timeout bounds each GET. User cancellation raises AbortError. Other failures expose only a typed kind and optional HTTP status. Do not put credentials or personal data into URLs.

Browser URLs stay relative to `/api/v1/customer`, `/api/v1/admin` or `/api/v1/common`. Development proxying is off by default. Once an approved YARP origin exists, set `COMMERCEFLOW_YARP_ORIGIN` in the PowerShell process before running the dev command. Supply only the gateway origin with no trailing slash, credentials, path, query or fragment. Use HTTPS, or HTTP on loopback for local development. Vite reads this server-side setting and preserves the route prefix. Origin syntax cannot verify service identity. Never target the BFF or a business service. In deployment the same-origin host must send the three prefixes to YARP, which forwards to the single CommerceFlow.BFF.

### How the frontend projects were created

The apps already exist in this checkout. The following steps record how the workspace was assembled for the first time.

1. From the repository root, open the `frontend` folder and scaffold each app with Vite's React + TypeScript template. These were the original generator commands. They used the generator available at the time.

   ```powershell
   cd frontend
   pnpm create vite apps/customer-storefront --template react-ts
   pnpm create vite apps/admin-portal --template react-ts
   ```

2. Configure the workspace in [pnpm-workspace.yaml](../frontend/pnpm-workspace.yaml) with `apps/*` and `packages/*`. The private [workspace package.json](../frontend/package.json) pins pnpm, specifies the Node version also recorded in `.node-version`, and defines the commands for starting and checking the apps.
3. Add a `typecheck` script (`tsc -b --pretty false`) to each app's `package.json`. Set `server.host` to `localhost` and `server.strictPort` to `true` in each app's `vite.config.ts`. Use port `5173` for the storefront and `5174` for admin.
4. Run `pnpm.cmd install` from `frontend` to generate the shared `pnpm-lock.yaml`. Subsequent checkouts use the frozen install above to reproduce those dependency versions.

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
`infrastructure/docker/compose.yaml` starts only PostgreSQL, using the pinned `postgres:18.7-alpine3.25` image. This is a supported PostgreSQL 18 minor release with a smaller image than the Debian variant; review supported patch releases when updating it. The container is capped at one CPU and 512 MB RAM, with 64 MB shared buffers and 30 connections. These are starting limits for local development, not measured production sizing. Containers do not automatically restart when Docker starts; start the database explicitly when needed.

Start Docker Desktop in Linux-container mode. From repository root, generate separate random local passwords into the ignored `infrastructure/docker/.env`, validate configuration without printing credentials, and start PostgreSQL:
```powershell
powershell -NoProfile -File scripts/Initialize-LocalDatabase.ps1
docker compose -f infrastructure/docker/compose.yaml config --quiet
docker compose -f infrastructure/docker/compose.yaml up -d --wait --wait-timeout 120
docker compose -f infrastructure/docker/compose.yaml ps
docker stats --no-stream
```

The initialization script refuses to overwrite an existing `.env`. Alternatively, copy `.env.example` to `.env` and fill in three different strong passwords; empty passwords fail Compose validation. The database defaults to `catalog_db`; role names and passwords come from the environment. Never commit `.env` or share rendered `docker compose config`/`docker inspect` output, which can contain passwords. Compose reads `.env` from the Compose file's directory even when invoked from repository root.

PostgreSQL is exposed only at `127.0.0.1:5433`. Port 5433 avoids this machine's existing native PostgreSQL on 5432; it does not stop or modify that installation. Change `POSTGRES_PORT` in `.env` if needed and use the same port in application configuration. The container still listens on port 5432 internally.

On a fresh named volume, `postgres/init-catalog.sh` provisions only `catalog_db` and three roles:

| Role (default name) | Purpose and permissions |
|---|---|
| `commerceflow_admin` | Bootstrap/admin superuser; never use as an application credential |
| `catalog_migrator` | Database owner; creates schema objects and applies migrations |
| `catalog_app` | Connects to Catalog; uses `public` and accesses tables/sequences created there by the migrator; cannot create schema objects, roles or databases |

Public access to Catalog and connections to `postgres`/`template1` are revoked. Future service provisioning must likewise revoke public connection rights and grant only its owning roles. Default privileges apply to objects created by `catalog_migrator` in `public`; create migrations under that identity. The health check authenticates over TCP as `catalog_app` and executes `SELECT 1`; readiness therefore includes successful role/database initialization.

To verify access through the host port, use an installed PostgreSQL client (`psql` may need its `bin` directory added to PATH). Enter the application password from the local `.env` at its prompt, not on the command line:

```powershell
psql -h 127.0.0.1 -p 5433 -U catalog_app -d catalog_db -W -c "SELECT current_database(), current_user;"
```

Application-level connectivity is CF-005; EF Core and migrations are CF-007. Stop and restart just this database with:

```powershell
docker compose -f infrastructure/docker/compose.yaml stop
docker compose -f infrastructure/docker/compose.yaml up -d --wait --wait-timeout 120
```

The `commerceflow_postgres_data` named volume is mounted at `/var/lib/postgresql`, the official image's PostgreSQL 18+ persistence location. It survives container stops, restarts and removal with ordinary `down`. Never use `down -v` for routine troubleshooting: it destroys the database. Changing passwords, role/database names or bootstrap scripts in `.env` does not update an initialized volume. Apply deliberate role/database changes through an authorized admin connection and keep the local configuration in sync. A failed first initialization may leave a partially initialized volume; inspect the error and repair deliberately rather than deleting data. Major PostgreSQL upgrades require a planned migration, not just changing the image tag.

Add optional profiles only when their tickets need them: cache (Redis), identity (Keycloak), messaging, ai and observability. No other services or profiles are provisioned by CF-004. Stop unused profile containers explicitly when they are introduced.

If Docker Desktop cannot start and its backend log reports `A system reboot is required to roll back changes made` while querying `Win32OptionalFeature`, save your work and restart Windows before retrying. Compose configuration can be validated without the engine, but container health, host connectivity, persistence and resource measurements require a running engine; do not report them as verified from configuration alone.

## 5. Proposed port registry
All ports are host-side development defaults, subject to conflict checks. HTTPS endpoints require trusted development certificates; container-to-container traffic uses service DNS and container ports, not localhost.

| Component | Port |
|---|---:|
| Customer Vite | 5173 |
| Admin Vite | 5174 |
| YARP | 7000 |
| Shared CommerceFlow.BFF (before UI integration) | 7201 |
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
| PostgreSQL (Docker host / container) | 5433 / 5432 |
| Redis | 6379 |
| Keycloak | 8080 |
| RabbitMQ (conditional) | 5672 / 15672 |
| Qdrant | 6333 |

Use launchSettings.json for nonsecret .NET development endpoints and Vite strictPort for frontend ports. Document any additional HTTP/HTTPS bindings. Do not expose local databases to the LAN.

## 6. Configuration and secrets
Commit safe defaults in appsettings.json and appsettings.Development.json; use .NET User Secrets or environment variables for credentials. Catalog's runtime and migration setup is documented below, using hidden prompts to keep credentials out of shell history and command arguments.
User Secrets are not encrypted and are development-only. Avoid actual secrets in shell history, logs, screenshots or Git. Compose .env is plaintext local configuration, not a vault. VITE_ variables are public browser configuration; never place secrets there. Use Key Vault in cloud. Explicit CORS origins; never disable TLS validation or authentication globally.

### Catalog EF Core migrations (CF-007)

The Catalog context and mappings live in `backend/services/CatalogService/CatalogService.Infrastructure/Persistence`; Domain has no EF dependencies. `InitialCreate` is an intentionally empty baseline: EF creates `public."__EFMigrationsHistory"` and records the migration, with no business tables or product entities. The framework-managed history table retains EF's standard identifier names. Product schemas will be added by their feature tickets. Do not replace migrations with `EnsureCreated`.

EF Core and the local `dotnet-ef` tool use 10.0.16; the compatible PostgreSQL provider uses 10.0.4. Explicit Core/Relational references keep runtime dependencies aligned with Design tooling. Restore the repository tool manifest and build from the repository root:

```powershell
dotnet user-secrets init
dotnet user-secrets set 'ConnectionStrings:CatalogDb' 'Host=127.0.0.1;Port=5433;Database=catalog_db;Username=catalog_app;Password=<local-password>'
```

First provision the local database and separate roles using CF-004. CF-004's Compose/bootstrap files must be available when following its startup instructions; CF-007 does not duplicate them. Use the configured host port (CF-004 defaults to 5433), database, and passwords from your ignored local `.env`. Changes to `.env` do not update an initialized volume. The migration role owns `catalog_db` and can create objects in `public`; the runtime role only has schema usage and application table access. Never use the bootstrap admin for EF commands.

**Runtime:** the API uses `ConnectionStrings:CatalogDb`, provided by Development User Secrets or `ConnectionStrings__CatalogDb`. Its committed value is empty, so missing or malformed configuration fails with a sanitized message. Enter a complete runtime connection string at the hidden prompt, for example `Host=127.0.0.1;Port=5433;Database=catalog_db;Username=catalog_app;Password=<local-password>`:

```powershell
$api = 'backend/services/CatalogService/CatalogService.API'
$secureConnection = Read-Host 'Catalog runtime connection string' -AsSecureString
try {
    $connection = [System.Net.NetworkCredential]::new('', $secureConnection).Password
    @{ 'ConnectionStrings:CatalogDb' = $connection } | ConvertTo-Json -Compress |
        dotnet user-secrets set --project $api
} finally {
    $connection = $null
    $secureConnection.Dispose()
}
```

User Secrets load only in Development. Other environments must inject `ConnectionStrings__CatalogDb` through their secret mechanism. Environment variables override User Secrets. Compose `.env` is not automatically loaded into .NET. Use TLS appropriate to the deployment. Connections time out after 5 seconds and commands after 30 seconds; sensitive data logging, parameter logging and server error details are disabled.

**Local migrations.** With CF-004 PostgreSQL running and the repository's .NET tools restored (`dotnet tool restore`), run `.\scripts\Update-LocalDatabase.ps1 -Service Catalog` from the repository root to apply pending Catalog migrations. The same script supports services following the Catalog layout. Pass the service name without the `Service` suffix. For a service named `Order`, it selects `OrderService.Infrastructure`, resolves `ORDER_DB` (default `order_db`), `ORDER_MIGRATION_USER` and `ORDER_MIGRATION_PASSWORD` from the local Compose environment, and supplies `ConnectionStrings__OrderMigrations` to EF. Each service needs its own provisioned database and migration role on the local PostgreSQL instance.

**Manual migration commands.** The design-time factory reads `ConnectionStrings__CatalogMigrations`. For SQL review and individual EF commands, enter a full connection string using `catalog_migrator` and its password at the hidden prompt:

```powershell
$secureConnection = Read-Host 'Catalog migration connection string' -AsSecureString
try {
    $env:ConnectionStrings__CatalogMigrations = [System.Net.NetworkCredential]::new('', $secureConnection).Password
    # Output goes into ignored build artifacts. Inspect before applying.
    New-Item -ItemType Directory -Force .artifacts | Out-Null
    dotnet ef migrations script --idempotent --project $infrastructure --startup-project $infrastructure --configuration Release --output .artifacts/catalog-migrations.sql
    Get-Content .artifacts/catalog-migrations.sql
    dotnet ef database update --project $infrastructure --startup-project $infrastructure --configuration Release
    dotnet ef migrations list --project $infrastructure --startup-project $infrastructure --configuration Release
    dotnet ef migrations has-pending-model-changes --project $infrastructure --startup-project $infrastructure --configuration Release
} finally {
    Remove-Item Env:ConnectionStrings__CatalogMigrations -ErrorAction SilentlyContinue
    $secureConnection.Dispose()
}
```

The baseline script creates only the history table and inserts its migration record. Repeating `database update` reports the database is up to date. Future model changes use `dotnet ef migrations add <DescriptiveName> --project $infrastructure --startup-project $infrastructure --output-dir Persistence/Migrations --configuration Release` with the same migration configuration. Review generated changes and SQL, and include the migration, designer and model snapshot in the feature change. The initial baseline's `Up`/`Down` contain no business operations; rolling back to `0` does not remove the history table. Do not roll back applied migrations, drop schemas or delete volumes as routine troubleshooting. Production migrations belong in a controlled deployment job with separate credentials; the API never runs them on startup.

**Verification:** `dotnet test backend/services/CatalogService/CatalogService.slnx --configuration Release` runs configuration/provider tests and PostgreSQL integration tests. CF-009 replaces externally supplied test connection strings with an isolated Testcontainers database; see [automated testing](#catalog-automated-testing-cf-009). The migration test applies pending migrations twice, verifies migration history ownership, reads through the runtime role and checks it lacks schema/database CREATE permission. It never targets the development or production database.

### Catalog API documentation and health checks (CF-008)

Configure the API's runtime `ConnectionStrings:CatalogDb` as described above, then start the Catalog API. The health, status and documentation routes do not require a running database. The configured runtime role is `catalog_app`; migration credentials are not needed to run the API. From the repository root:

```powershell
dotnet run --project backend/services/CatalogService/CatalogService.API --launch-profile http
```

The current HTTP launch profile binds `http://localhost:5021`. The HTTPS profile uses `https://localhost:7095` and `http://localhost:5021`; its HTTP requests redirect to HTTPS. Trust the local development certificate when using HTTPS. These are the scaffold's actual development ports; the port registry above remains a proposed integration layout.

| Endpoint | Purpose | Expected response |
|---|---|---|
| `/swagger/index.html` | Interactive Swagger UI, Development only | 200 HTML; loads the v1 OpenAPI document |
| `/openapi/v1.json` | Built-in OpenAPI document, Development only | 200 JSON with the `/api/v1/status` operation |
| `/api/v1/status` | Service identity and v1 routing diagnostic; no database query | 200 JSON with `service: Catalog` and `apiVersion: 1.0` |
| `/health/live` | Process liveness, independent of PostgreSQL | 200 `Healthy` |

Both documentation routes and Swagger assets are disabled outside Development. API versioning uses an explicit URL segment (`v1`), reports supported versions in the `api-supported-versions` header and does not silently fall back to v1 for missing or unsupported versions. The health endpoint checks service liveness only: it is operational, unversioned, excluded from OpenAPI and returns `Healthy` without querying PostgreSQL. It continues to return 200 when PostgreSQL is unavailable and does not indicate database readiness or migration status. No `/health/ready` endpoint is exposed. Health responses are not cached. The API still requires valid runtime connection configuration at startup, as established in CF-007, but the health request does not open a database connection.

The API retains `Microsoft.AspNetCore.OpenApi` for document generation. `Swashbuckle.AspNetCore.SwaggerUI` supplies only the UI assets; Asp.Versioning.Mvc, its API explorer and Asp.Versioning.OpenApi connect URL versioning to a document per version using the library's .NET 10 integration. Service liveness uses ASP.NET Core's built-in health-check middleware and has no database probe or additional health-check package.

Use the adjacent `CatalogService.API.http` file in Visual Studio or run these requests in another console:

```powershell
Invoke-RestMethod http://localhost:5021/api/v1/status
Invoke-WebRequest http://localhost:5021/health/live
Invoke-RestMethod http://localhost:5021/openapi/v1.json
```

Swagger is at `http://localhost:5021/swagger/index.html`; expand the v1 status operation and use Try it out. Direct local API calls here are developer diagnostics. Frontend business traffic must still go through YARP and the shared BFF when introduced.

Run `dotnet test backend/services/CatalogService/CatalogService.slnx --configuration Release` for API documentation, versioning, environment exposure and service-liveness checks, alongside database tests. The documentation and liveness checks use `WebApplicationFactory` configured with an unavailable database address to verify that these endpoints do not depend on PostgreSQL. To run just these API checks without Docker, use `dotnet test backend/services/CatalogService/CatalogService.IntegrationTests --configuration Release --filter FullyQualifiedName~ApiEndpointsTests`. The migration tests now use an automatically managed isolated database as described below.

### Catalog automated testing (CF-009)

The existing unit and integration projects use xUnit v2, its built-in assertion library, the Visual Studio test adapter and `Microsoft.NET.Test.Sdk`. Moq 4.20.72 (BSD-3-Clause) is configured in the unit project for test doubles when application ports need them; no artificial production interface is added just to demonstrate mocking. Testcontainers.PostgreSql 4.17.0 (MIT) is a test-only dependency for real PostgreSQL behavior. Versions are pinned in `backend/Directory.Packages.props`. EF InMemory is not used.

From the repository root, with the pinned .NET SDK installed and Docker Desktop running in Linux-container mode:

```powershell
dotnet test backend/services/CatalogService/CatalogService.slnx --configuration Release
```

This restores and builds both test projects and runs all tests. The first database run needs network access to pull the pinned `postgres:18.7-alpine3.25` image and Testcontainers' resource-reaper image. No Compose startup, `.env`, User Secrets, test connection variables or manually provisioned database is needed. A missing Docker engine fails database tests rather than silently skipping them. [Backend CI](#catalog-backend-ci-cf-010) runs unit tests routinely and integration tests for sprint-release PRs into `main` or on manual request.

`PostgresFixture` creates one disposable PostgreSQL container for `CatalogMigrationsTests`, with a unique `catalog_tests_*` database, random host port and generated passwords. It copies the existing `infrastructure/docker/postgres/init-catalog.sh` bootstrap script into the container to provision separate migration and runtime roles. The container has a 512 MB memory limit, one CPU and the same reduced PostgreSQL settings as local Compose. Startup is bounded to three minutes, while database tests use cancellation deadlines and connection/command timeouts. The fixture disposes the container and its temporary storage; resource reaping remains enabled for interrupted runs. It never mounts the local Compose data volume or reads `CATALOG_TEST_*` connection variables.

The migration check applies the real EF migrations twice and checks history ownership and runtime permissions. A second test starts the API through `WebApplicationFactory`, calls the versioned status route and queries PostgreSQL through the API's registered `CatalogDbContext` to verify runtime-role wiring. The status endpoint itself remains independent of the database. Other API tests use an unavailable database address, so they need no container.

Domain has no business types in Sprint 0. `DomainAssemblyTests` is the initial Domain unit check: it guards assembly dependency direction using xUnit assertions. Business-invariant tests belong with the features that introduce those types; this baseline does not invent product behavior for a sample test. Existing persistence configuration tests cover fail-fast configuration, secret-safe errors, scoped context registration and provider settings.

For fast checks without Docker, run either the unit project alone or the solution excluding database tests:

```powershell
dotnet test backend/services/CatalogService/CatalogService.UnitTests --configuration Release
dotnet test backend/services/CatalogService/CatalogService.slnx --configuration Release --filter 'Category!=Database'
```

The filtered command deliberately excludes PostgreSQL validation. Use the unfiltered command before completing changes that affect persistence. Optional coverage collection uses the already configured collector: append `--collect:"XPlat Code Coverage"`; reports go into ignored `TestResults` directories. No coverage threshold is imposed by this baseline.

### Catalog backend CI (CF-010)

Two independent workflows implement the sprint-release policy. `main` is the default branch. Create each sprint's `release/<sprint-or-version>` branch from `develop`, then open its PR into `main`. The table describes eligible work for [changes affecting Catalog](#how-ci-selects-projects). Manual dispatch always runs the selected workflow in full.

| Event | Backend CI | Backend Integration Tests |
|---|---|---|
| Push to `feature/**`, `develop`, `release/**` or `main` | Build solution and run unit tests | No run |
| PR targeting `develop` | Build solution and run unit tests | No run |
| `release/**` → `main` PR | Build solution and run unit tests | Run integration tests |
| Direct `develop` → `main` PR | Build solution and run unit tests | Run integration tests |
| Other source branch → `main` PR | Build solution and run unit tests | Job skipped |
| Manual workflow dispatch | Run the selected workflow | Run the selected workflow |

[`.github/workflows/backend-ci.yml`](../.github/workflows/backend-ci.yml) has the job `Catalog build and unit tests`. It restores and builds the entire solution in Release configuration, so compilation errors anywhere in Catalog are still detected. Its test step targets `CatalogService.UnitTests.csproj` explicitly, so no integration tests execute and no Docker engine is needed. Unit reports are uploaded as `catalog-unit-test-results`. Push filters include `release/**` to keep fast validation on release preparation commits too.

[`.github/workflows/backend-integration.yml`](../.github/workflows/backend-integration.yml) has the job `Catalog integration tests`. It has no push trigger. Its PR filter selects `main` as the destination; the job condition then selects `release/` source branches or `develop`. An ordinary `feature/**` → `develop` PR does not start this workflow. It runs when an eligible PR is opened, updated with new commits, reopened or edited; editing covers retargeting a PR to `main`. Additional commits to an open release PR must be retested because an older passing result does not validate the new code. Merging the PR does not trigger another integration run.

The integration workflow restores and builds `CatalogService.IntegrationTests.csproj` and its referenced projects, then executes all tests in that project, including API and PostgreSQL checks. CF-009's Testcontainers fixture provisions and cleans up an isolated real PostgreSQL database on the hosted runner. No Compose services, external database connection strings or production credentials are needed. Integration reports are uploaded as `catalog-integration-test-results`. `workflow_dispatch` allows an integration run on demand once the workflow is available on the default branch, without requiring a release PR. A manual run validates the selected ref; it is not a substitute for the release PR's check.

Both workflows keep the following mechanics:

1. **Check out repository:** downloads source, using the normal PR merge revision for PR events. This tests the proposed changes combined with their destination branch. `persist-credentials: false` prevents retaining checkout credentials.
2. **Set up .NET SDK:** reads `global.json`, including its `10.0.100` minimum and `latestFeature` policy, instead of maintaining another SDK-version setting in YAML.
3. **Restore, build, test:** separate steps distinguish dependency, compilation and test failures. Build uses `--no-restore`; tests use `--no-build --no-restore` with the same Release configuration to reuse preceding outputs.
4. **Reports:** `--logger trx --results-directory TestResults` writes machine-readable reports into an ignored directory. Upload uses `always()` to preserve available reports even after failure and retains them for seven days. Missing reports produce a warning if an earlier failure prevented their creation; the original failure still fails the job.
5. **Runner controls:** each job uses `ubuntu-24.04`, a 15-minute timeout and concurrency cancellation for superseded runs of the same workflow/ref. Permissions are limited to `contents: read`; official actions are pinned to full commit hashes with major-version comments. No secrets or environment dumps are added. NuGet caching is deferred until restore time justifies its maintenance.

To reproduce routine CI locally, no Docker startup is required:

```powershell
dotnet restore backend/services/CatalogService/CatalogService.slnx
dotnet build backend/services/CatalogService/CatalogService.slnx --configuration Release --no-restore
dotnet test backend/services/CatalogService/CatalogService.UnitTests/CatalogService.UnitTests.csproj --configuration Release --no-build --no-restore --logger trx --results-directory TestResults/unit
```

For release integration validation, start Docker Desktop in Linux-container mode and run:

```powershell
dotnet restore backend/services/CatalogService/CatalogService.IntegrationTests/CatalogService.IntegrationTests.csproj
dotnet build backend/services/CatalogService/CatalogService.IntegrationTests/CatalogService.IntegrationTests.csproj --configuration Release --no-restore
dotnet test backend/services/CatalogService/CatalogService.IntegrationTests/CatalogService.IntegrationTests.csproj --configuration Release --no-build --no-restore --logger trx --results-directory TestResults/integration
```

**Merge enforcement:** YAML schedules and runs checks; required status checks in GitHub enforce passing them before merge. The active [develop ruleset](https://github.com/rupeshch/commerce-flow/rules/29275151) requires `Catalog build and unit tests`. The active [main ruleset](https://github.com/rupeshch/commerce-flow/rules/29128270) requires both `Catalog build and unit tests` and `Catalog integration tests`. All required checks are bound to GitHub Actions, and both rulesets require branches to be up to date before merging. Integration validation is not required on `develop`. Job names must remain stable once configured as required checks. The integration job is skipped for other source branches into `main`; skipped jobs satisfy GitHub's required-check rules, so this policy enforces integration validation for release/develop PRs and does not prohibit other PR sources. Source-branch restrictions are not implemented by these workflows, and the `release/` name alone does not prove that it was created from `develop`.

Required checks were enabled on 2026-12-16 at the user's request. Existing review rules, restrictions and bypass actors were preserved. The `main` ruleset retains its existing administrator bypass; administrators can bypass these requirements. The `develop` ruleset has no bypass actors. While the workflows remain unpublished, required checks will be missing and ordinary merges will remain blocked until GitHub reports successful results. Local tests and linting do not prove a hosted run. After publishing, inspect **Actions → Backend CI** and **Actions → Backend Integration Tests**, confirm the commit/ref, check results and download the corresponding artifact. CF-010's hosted-run Definition of Done remains dependent on actual successful GitHub runs.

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
Use Visual Studio breakpoints, Swagger/OpenAPI and structured logs. Run targeted dotnet test commands. Testcontainers uses isolated real PostgreSQL instances; avoid running unnecessary Compose services concurrently and limit test parallelism if memory pressure occurs. CI runs unit tests routinely and full integration tests with clean databases for sprint-release PRs into `main` or on manual request. Use health endpoints, correlation IDs and sanitized logs. Keep development auth representative of production; test-only authentication handlers must never ship enabled.

## 10. Daily workflow and troubleshooting
Pull intended branch, start required dependencies, verify health, run selected API, optionally run one frontend, test and stop unused processes. Check port conflicts with `Get-NetTCPConnection`, Docker logs, database credentials, and health status. Use named volumes for persistence, not backup; export important local fixtures separately. Keep seed data deterministic and free of personal data. Never delete volumes to resolve a routine startup failure without confirming data loss is acceptable.

## 11. Implementation and acceptance
CF-004 implements Compose and database bootstrap; CF-005 validates connectivity; CF-006 creates Catalog solution; CF-007 establishes migrations; CF-008 health and API documentation; CF-009 tests; CF-010 CI. Verify fresh checkout startup, database isolation, persistence across restart, secret exclusion, health checks and targeted tests on the actual laptop. Record memory usage and revise limits if needed. No performance or compatibility tests have been performed by this document. Port choices, WSL limits, image versions and broker selection remain subject to implementation verification.

## Repository and code organization

### SDK and repository configuration (CF-003)

Install the .NET 10 **SDK**, not just its runtime. From the repository root, `dotnet --version` must resolve to a stable 10.0 SDK. Root `global.json` starts at 10.0.100 and uses `latestFeature` to select the newest installed stable 10.0 feature band/patch, while excluding .NET 11 and previews. This allows supported Visual Studio SDK updates; it does not pin every developer to an identical patch. Update the minimum deliberately when a newer SDK capability becomes required.

```powershell
winget install --id Microsoft.DotNet.SDK.10 --exact --source winget
dotnet --list-sdks
dotnet --version
```

Root `.editorconfig` defines UTF-8, final newlines, spaces, LF and indentation: four spaces for C#/Python, two for frontend/configuration files and Markdown. Preserve Markdown trailing spaces for intentional line breaks. `.gitattributes` normalizes text in Git and uses LF on checkout, with CRLF for `.bat`, `.cmd` and classic `.sln` files. These attributes override `core.autocrlf`; no global Git configuration change is required. Avoid a repository-wide renormalization mixed into unrelated work.

`backend/Directory.Build.props` enables nullable reference types, implicit usings, built-in .NET analyzers at analysis level 10.0 and build-time code-style analysis for backend projects. Use the default analyzer set; do not enable all rules or global warnings-as-errors yet. Each project declares its own target framework (`net10.0` initially). `backend/Directory.Packages.props` enables Central Package Management: add actual package versions there when a ticket introduces a dependency, and omit `Version` on project `PackageReference` entries. Do not add speculative dependencies or override inherited defaults without a reason.

Once CF-006 creates the Catalog solution, run these from the repository root (adjust the solution extension if needed):

```powershell
dotnet restore backend/services/Catalog/CommerceFlow.Catalog.slnx
dotnet build backend/services/Catalog/CommerceFlow.Catalog.slnx --no-restore
dotnet format backend/services/Catalog/CommerceFlow.Catalog.slnx --verify-no-changes --no-restore
dotnet test backend/services/Catalog/CommerceFlow.Catalog.slnx --no-build
```

Naming suggestions are editor guidance. Formatting checks, analyzer defaults and code review enforce different parts of the conventions. See [frontend quality checks](#frontend-quality-checks-cf-020) for ESLint and Prettier.

### Coding conventions

- Name .NET projects `CommerceFlow.<Service>.<Layer>` and match namespaces to the project and folder structure, such as `CommerceFlow.Catalog.Application.Features.Products.CreateProduct`. Use PascalCase for .NET folders, types, methods and properties; prefix interfaces with `I`. Prefer file-scoped namespaces and braces.
- Use camelCase for parameters/local variables, `_camelCase` for private fields and PascalCase for constants. Name asynchronous operations returning Task/ValueTask with the `Async` suffix, except framework-defined overrides or interface contracts. Avoid `async void` outside required event handlers.
- Accept a `CancellationToken` as the last parameter on cancellable operations and propagate it through HTTP, database and asynchronous calls. Keep remote calls bounded; retry only when the operation is safe or explicitly idempotent.
- Use structured logging with constant message templates and named properties, for example `logger.LogInformation("Product {ProductId} created", productId)`. Never log credentials, tokens, payment data or personal information. Use User Secrets/environment variables as described in section 6.
- Keep frontend application/feature folders kebab-case, React components PascalCase and variables/functions camelCase. Use snake_case for Python modules and PostgreSQL identifiers. Keep use-case code together in feature folders, following the layouts below.

`.gitignore` excludes local IDE settings, build outputs, environment files and common frontend/Python caches. Track dependency lock files and only safe `.env.example`/`.env.<name>.example` templates. `appsettings.Local.json` and `appsettings.<name>.Local.json` are ignored conventions, not automatically loaded ASP.NET Core configuration sources; use User Secrets instead unless explicit loading is required. Ignore rules do not protect files already tracked and are not a secret scanner. Review staged changes before committing; real credentials must never enter source control.

Reference conventions, not a mandate to create empty folders. CF-002 establishes the repository; CF-006 validates the first service layout. Use PascalCase for .NET projects/types, camelCase for local variables, kebab-case for frontend app directories, PascalCase for React components and snake_case for Python modules and PostgreSQL identifiers. Follow existing conventions when extending code.

### Monorepo

```text
commerce-flow/
  .github/                 # workflows, copilot-instructions.md
  backend/
    gateways/CommerceFlow.ApiGateway/
    bffs/                  # CommerceFlow.BFF (before UI integration)
    services/              # Catalog, Customer, Cart, Inventory, Order, Payment,
                           # Promotion, Shipping, Notification, Returns, Reporting
    building-blocks/       # shared technical code only, when justified
  frontend/
    apps/customer-storefront/
    apps/admin-portal/
    packages/              # api-client, types, utils, validation; only on reuse
  ai-service/
  infrastructure/         # docker, azure, terraform, kubernetes, helm (as needed)
  tests/                   # cross-system e2e, contract, performance, security
  scripts/
  docs/                    # five core documentation files
  AGENTS.md
  README.md
  .editorconfig
  .gitignore
  LICENSE                  # license selection pending
```

### Business microservice (Catalog reference)

```text
backend/services/Catalog/
  CommerceFlow.Catalog.sln (or .slnx; choose in CF-006)
  src/
    CommerceFlow.Catalog.API/             # Controllers, Middleware, Contracts, Extensions
    CommerceFlow.Catalog.Application/     # Features, Abstractions, Behaviors, Common
    CommerceFlow.Catalog.Domain/          # Entities, ValueObjects, Events, Exceptions
    CommerceFlow.Catalog.Infrastructure/  # Persistence, Messaging, Caching, ExternalServices
  tests/
    CommerceFlow.Catalog.UnitTests/
    CommerceFlow.Catalog.IntegrationTests/
    CommerceFlow.Catalog.ArchitectureTests/
```

Application example: `Features/Products/CreateProduct/` contains the command (or request), handler and validator when needed. Group queries similarly. Infrastructure `Persistence/` contains DbContext, Configurations, Migrations and repositories only when justified. Domain must not reference other layers; API composes Application and Infrastructure. Do not force MediatR, generic repositories, domain events or empty folders. Keep service-specific tests with the service.

### Gateway and BFF

```text
CommerceFlow.ApiGateway/   # Configuration, Middleware, Transforms, Extensions, Program.cs
CommerceFlow.BFF/
    Features/Customer/    # Catalog, Cart, Orders as needed
    Features/Admin/       # Catalog, Inventory, Orders as needed
    Features/Common/
    Clients/              # Typed clients by owning service
    Authorization/
    Resilience/
    Program.cs
```

Use feature folders such as `Features/Customer/Catalog/ProductDetails/` and typed downstream clients under `Clients/`. Keep BFF tests adjacent to the project. No business persistence or mandatory four-layer split. For frontend integration run YARP and the shared BFF with selected dependencies or controlled fakes. Test route policies, no bypass, contract mapping and partial failures.

### Frontend workspace

```text
frontend/
  apps/{customer-storefront,admin-portal}/
    public/
    src/
      app/                 # providers, router, store (when needed)
      pages/               # route-level composition
      layouts/
      features/            # business modules
      components/          # reusable UI and common components
      assets/
      hooks/               # shared hooks only
      services/            # shared HTTP configuration
      config/
      utils/
      styles/              # storefront only: variables, global, reset CSS
      theme/               # admin only: palette, typography, MUI overrides
      main.tsx
    tests/                 # app-wide tests; feature tests may be colocated
    .env.example
    package.json
    vite.config.ts
    tsconfig.json
  packages/                # technical reuse, no mandatory shared UI package
  package.json
  pnpm-workspace.yaml
  pnpm-lock.yaml
  tsconfig.base.json        # when shared config is needed
```

Example feature `features/products/`: `api/`, `components/`, `hooks/`, `schemas/`, `types/`, colocated tests and optional `index.ts` public exports. Storefront features include catalog, cart, checkout, orders and account; admin features include products, inventory, warehouses, orders, payments, customers, returns and reports. Add modules only when their tickets begin. Pages compose features; shared code must not import features. TanStack Query owns server state; Redux Toolkit only for shared client state. Keep MUI out of storefront by default.

### AI, infrastructure and cross-system tests (deferred)

```text
ai-service/
  app/                     # main.py, api/v1, core, schemas, features,
                           # clients, llm, rag, embeddings, prompts, guardrails
  tests/
  pyproject.toml
  .env.example
  Dockerfile
infrastructure/
  docker/                  # compose.yaml, .env.example, postgres/init
  azure/                   # cloud-specific configuration when needed
  terraform/               # modules, environments
  kubernetes/              # manifests only when required
  helm/                    # charts; avoid duplicate deployment definitions
tests/                    # repository-level: end-to-end, contract, performance, security
```

AI uses authorized APIs, not business databases. Python tests use pytest; .NET uses xUnit and real PostgreSQL integration tests; React uses Vitest/RTL; cross-system tests use Playwright, k6 and ZAP when applicable. Keep deployment definitions in one authoritative mechanism per environment. Do not scaffold future infrastructure just to match this tree.

### AI-assisted implementation

Root [AGENTS.md](../AGENTS.md) directs agents to relevant documentation and existing code. Copilot has a short repository-specific entry point. Verify instruction discovery in each installed tool in CF-003; T3 Code depends on its underlying agent and configuration. Instructions do not replace CI, architecture tests or human review.

To verify discovery, start a fresh session in this repository in each tool and ask it to identify its loaded repository instructions, the mandatory frontend API path, and the commit/merge restrictions before editing. Expect `AGENTS.md`, UI → YARP → CommerceFlow.BFF → owning service, and explicit authorization for commits/pushes/merges. For Copilot, also verify `.github/copilot-instructions.md` appears in its instruction references and that it opens `AGENTS.md`. Check the tool's instruction/context display where available; a correct answer alone does not prove automatic loading. Record actual results per tool; do not infer discovery in one client from another client's behavior.

## Local request and dependency topology (target)

```mermaid
flowchart TD
 subgraph W[Windows host - native development]
 UI[React Vite]
 G[YARP - when introduced]
 B[Shared BFF - before UI integration]
 S[Selected .NET service]
 UI --> G
 G --> B
 B --> S
 end
 subgraph D[Docker / WSL2 - selected profiles]
 PG[(PostgreSQL)]
 R[(Redis - optional)]
 K[Keycloak - optional]
 M[Broker - optional]
 end
 S --> PG
 S -.-> R
 S -.-> M
 UI -.->|OIDC| K
 G -.->|Token validation metadata| K
```

Sprint 0 runs Catalog and PostgreSQL only; direct localhost API testing is a developer-only exception. Once UI integration starts, use YARP then the shared BFF for every business API request (including Vite proxy configuration if needed). Do not expose internal service ports publicly in deployed environments. Optional dependencies run only when required.
