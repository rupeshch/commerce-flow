# CommerceFlow

Smart Commerce & Order Fulfillment Platform — a learning and portfolio project for a single retailer selling physical goods in India, supporting multiple warehouses, online payments and COD.

Target design: bounded .NET services, YARP routing, one mandatory shared BFF with selective aggregation, and two React portals. Gateway and BFF are introduced before the first frontend business integration.

## Status
Architecture foundation (CF-001). Application code and infrastructure are not yet implemented. Sprint 0 targets a Catalog API skeleton, PostgreSQL, migrations, health checks, tests and CI.

## Documentation
- [Requirements](docs/requirements.md)
- [Architecture](docs/architecture.md)
- [Technology stack](docs/technology-stack.md)
- [Development guide](docs/development-guide.md)
- [Architecture decisions](docs/architecture-decisions.md)

## AI-assisted development
Read [AGENTS.md](AGENTS.md) for repository rules and task-specific documentation references. Copilot also has a [repository instruction file](.github/copilot-instructions.md).

## Getting started
Use the development guide for planned prerequisites and local setup. Runnable quick-start instructions will be added as CF-002 through CF-010 are implemented.

## Delivery approach
Build incrementally, with UI/UX and detailed API/data design ahead of each feature. Payments and shipping are simulated initially. No production readiness or compliance is claimed.

Public business API access is through YARP only; every frontend business request traverses the shared BFF, which aggregates selected reads and Order owns the checkout Saga. See [architecture](docs/architecture.md).
