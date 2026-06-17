# ADR-003: Database Package & ORM Selection

* **Status**: Accepted
* **Decided by**: Antigravity, USER
* **Date**: 2026-06-16

---

## Context
Career Copilot stores candidate profiles, structured resume data, mock interview feedback, and job description matrices. This data is strongly relational and requires an ORM layer that supports rapid migrations, strict type safety, and flexible SQL-like queries.

## Problem
Defining schema models directly inside an API server application couples data structures tightly to the API. If auxiliary utilities (e.g., migration scripts, seeding runs, or background queue handlers) need direct database access, they are forced to import from the API server workspace, leading to dependency issues.

## Decision
We decouple database concerns by creating a standalone workspace package, `@career-copilot/database`, residing in `packages/database`.
* **ORM Selection**: We will use **Drizzle ORM** with **pg** (node-postgres) as the driver.
* **Schema Definition**: Schemas are written in TypeScript in `packages/database/src/schema/`.
* **Migrations**: Migrations are strictly generated using `drizzle-kit generate` to yield SQL files, which are applied directly to the database. Automatic synchronization (`drizzle-kit push`) is prohibited in staging and production.
* **Operations**: Complex relational mutations are run within transactions (`db.transaction()`).

## Alternatives Considered
* **Prisma ORM**: Rejected because of its heavy Rust-based query engine binaries, overhead in startup times, and custom schema language that requires code generation wrappers.
* **TypeORM / Sequelize**: Rejected due to high abstraction levels, less TypeScript-native idioms, and verbose model declarations.
* **In-API Schema Definitions**: Rejected because it prevents clean code reuse by helper packages or background jobs.

## Consequences
* **Positive**:
  * Type-safe database queries compiling to plain, highly-optimized SQL.
  * Explicit, reviewable SQL migrations checked into version control.
  * Seamless reuse of models across multiple Node.js applications or packages in the workspace.
* **Negative**:
  * Requires a separate build step (`pnpm build` in the package) before consuming applications can access TS compilation outputs.

## Future Considerations
* Automate migration runs during deployment stages via a CD release step.
