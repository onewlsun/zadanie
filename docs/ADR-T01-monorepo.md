# ADR T-01: Monorepo and Modular Monolith

## Status

Accepted

## Context

The first implementation queue requires a monorepo and a modular monolith with independent deployable entry points.

## Decision

- Use npm workspaces for `apps/*` and `packages/*`.
- Start the API and Portal mock as separate Node.js processes.
- Use Docker Compose for local infrastructure.
- Keep module boundaries inside the API until T-02 onward.

## Consequences

The repository is ready for incremental module implementation without introducing a premature microservice deployment model.
