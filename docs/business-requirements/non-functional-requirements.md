# CommerceFlow — Non-Functional Requirements

Version: 1.0 | Status: Proposed baseline for review | Work item: CF-001

Targets below are design and test hypotheses, not measured performance or
production SLAs. P0 means foundational or core-release requirement, not
necessarily Sprint 0 implementation.

| ID | Quality attribute | Proposed requirement and verification |
| --- | --- | --- |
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

## Verification stages

Sprint 0: reproducible local setup, build, basic tests, health checks and CI.
Core release: concurrency, idempotency, authorization and failure recovery
tests. Later: load, accessibility, backup restoration and cloud deployment
validation. Do not claim production readiness until applicable targets are
measured and compliance obligations reviewed.

## Open decisions

Production traffic model, infrastructure budget, retention periods, exact
timeout/retry limits, recovery targets and availability measurement boundaries
require refinement. The performance workload and recovery numbers above are
provisional engineering defaults selected for testability, not user-approved
business commitments.
