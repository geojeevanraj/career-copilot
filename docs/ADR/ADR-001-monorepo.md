# ADR-001: Monorepo Architecture

* **Status**: Accepted
* **Decided by**: Antigravity, USER
* **Date**: 2026-06-16

---

## Context
Career Copilot comprises multiple services: a web-based frontend client, a core business logic API, and a backend service dedicated to parsing resumes, extracting skills, and managing mock interviews using LLMs. Additionally, multiple configurations (ESLint, Prettier, TSConfig) and data models must be shared across these services.

## Problem
Developing and managing separate code repositories for the frontend, backend API, AI service, and configuration packages introduces several friction points:
1. Overhead in managing dependency versions across multiple projects.
2. Complications in local development environment setup and orchestrating multi-service runs.
3. Duplication of configuration settings and shared typings.
4. Complex continuous integration and deployment pipelines.

## Decision
We adopt a monorepo directory layout utilizing **Turborepo** and **pnpm workspaces**. The code is split as follows:
* `apps/web`: Next.js 15 frontend application.
* `apps/api`: Fastify Core API server.
* `services/ai`: FastAPI AI service.
* `packages/shared`: Common Zod schemas and TypeScript models.
* `packages/database`: Dedicated package containing connection pools, Drizzle schemas, and migrations.
* `packages/config`: Common ESLint, Prettier, and TypeScript compiler profiles.

## Alternatives Considered
* **Multi-Repository Architecture**: Rejected due to configuration drift, version synchronization issues, and overhead in running local development environments.
* **Single Monolithic Codebase (Node.js & Python combined)**: Rejected because it makes dependencies messy and couples the Python-specific AI service runtime/libraries directly with the TypeScript application.

## Consequences
* **Positive**:
  * Unified package management via a single lockfile (`pnpm-lock.yaml`).
  * Seamless local symlinking of internal packages (`@career-copilot/database`, `@career-copilot/config`, etc.).
  * High-speed incremental compilation and testing using Turborepo's global build cache.
* **Negative**:
  * Slightly steeper learning curve for developers unfamiliar with workspace-based dependency resolution.
  * Larger initial checkout size.

## Future Considerations
* Implement selective builds in CI pipelines to only test and build affected workspace paths.
