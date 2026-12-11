
# CommerceFlow - AI Agent Instructions

## 1. Project Context

CommerceFlow is a Smart Commerce and Order Fulfillment
Platform built using microservices architecture.

Follow the approved project documentation and existing
engineering conventions.

## 2. Mandatory Documentation References

Before implementing or modifying any feature, read
the relevant sections of the following documents:

- docs/requirements.md
- docs/architecture.md
- docs/technology-stack.md
- docs/development-guide.md
- docs/architecture-decisions.md

Use README.md for project navigation.

Do not assume that previously loaded documentation
is still current.

If documentation, existing implementation, and task
requirements conflict, report the conflict before
making significant architectural changes.

## 3. Architecture Rules

- Respect microservice boundaries.
- Follow Clean Architecture dependency rules.
- Each service owns its own database.
- Never directly access another service's database.
- Use REST for synchronous communication.
- Use approved messaging patterns for asynchronous workflows.
- Do not introduce unnecessary design patterns.
- Do not introduce unapproved architectural changes.

## 4. Backend Rules

- Use .NET 10 and ASP.NET Core.
- Use EF Core and PostgreSQL.
- Follow asynchronous programming practices.
- Propagate cancellation tokens where appropriate.
- Validate external inputs.
- Use dependency injection.
- Maintain consistent error handling.
- Never hardcode credentials or secrets.
- Do not introduce new dependencies without justification.

## 5. Frontend Rules

Admin Portal:
- React and TypeScript.
- Material UI.
- Follow the approved admin design system.

Customer Storefront:
- React and TypeScript.
- Custom CSS, CSS Modules and CSS Variables.
- Do not introduce Material UI into the storefront.

Both portals:
- Follow responsive and accessible design practices.
- Use TanStack Query for server state.
- Use Redux Toolkit where shared client state is needed.

## 6. Implementation Workflow

Before implementation:

1. Understand the task and acceptance criteria.
2. Read relevant project documentation.
3. Inspect the existing implementation.
4. Identify affected services and components.
5. Identify assumptions and architectural conflicts.
6. Prepare a concise implementation plan.

During implementation:

- Keep changes limited to the requested scope.
- Reuse existing conventions and components.
- Avoid unrelated refactoring.
- Consider security, performance and maintainability.
- Do not implement features from future sprints.

After implementation:

- Add or update relevant automated tests.
- Run applicable build and test commands.
- Report actual verification results.
- Update documentation when behaviour changes.
- Summarize changes, limitations and unresolved issues.

## 7. Git Rules

- Work on the assigned feature branch.
- Do not commit directly to main or develop.
- Do not merge pull requests without approval.
- Do not delete branches without approval.
- Do not commit or push changes unless requested.

## 8. Local Development Constraints

The development environment has limited RAM.

- Start only required services.
- Do not start the entire distributed system.
- Do not introduce heavy infrastructure unnecessarily.
- Follow docs/development-guide.md.

## 9. General Principles

- Prefer simplicity over unnecessary complexity.
- Do not invent business requirements.
- Ask for clarification when requirements are ambiguous.
- Do not claim tests passed unless they were executed.
- Follow approved architecture decisions.
- Prioritize working, maintainable software.
