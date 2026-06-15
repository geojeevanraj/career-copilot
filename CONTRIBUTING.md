# Contributing to Career Copilot

This document outlines the workflow, coding standards, Git branch structure, and commit requirements for developers contributing to Career Copilot.

---

## 1. Branch Naming & Development Workflow

### Branch Names
Ensure your branch follows the naming pattern:
*   `feat/phase-[id]-[feature-name]` (for new additions)
*   `fix/phase-[id]-[bug-name]` (for bug fixes)
*   `docs/phase-[id]-[doc-name]` (for documentation revisions)

*Examples:*
*   `feat/phase-1-monorepo-scaffold`
*   `feat/phase-3-jwt-authentication`
*   `fix/phase-12-websocket-timeout`

### Development Flow
1.  Clone the repository and verify local environment prerequisites (Docker, Node, Python).
2.  Synchronize workspace dependencies:
    ```bash
    npx pnpm install
    ```
3.  Create your development branch from `dev`.
4.  Implement your changes (always following a vertical feature slice structure).
5.  Run local verification checks (lint, test, build).
6.  Submit a Pull Request targeting the `dev` branch.

---

## 2. Conventional Commits

All commit messages must comply with the Conventional Commits specification.

Format:
`Type(Scope): Description`

Types:
*   `feat`: A new feature
*   `fix`: A bug fix
*   `docs`: Documentation modifications
*   `style`: Formatting, missing semi-colons, etc. (no logical code changes)
*   `refactor`: Code restructuring without modifying behavior
*   `test`: Adding missing tests or correcting existing tests
*   `chore`: Modifying build processes, helper scripts, dependencies

*Examples:*
*   `feat(auth): implement rotating refresh token endpoint`
*   `fix(ai): correct parser exception on scanned PDF pages`
*   `docs(api): update WebSocket connection parameters`

---

## 3. Pull Request Checklist

Before submitting a PR for review, ensure you complete the following checklist:

*   [ ] TS compilation passes successfully with zero warnings (`tsc --noEmit`).
*   [ ] Linter checks (`npx pnpm run lint`) and Prettier rules pass cleanly.
*   [ ] Test suites pass with no failed execution runs.
*   [ ] Database migrations are generated and verified.
*   [ ] Changes conform to the standards in `docs/coding_standards.md`.

---

## 4. Local Commands

| Action | Command |
|---|---|
| Initialize dependencies | `npx pnpm install` |
| Start development environment | `npx pnpm run dev` |
| Run lint and styling checks | `npx pnpm run lint` |
| Run workspace test suites | `npx pnpm run test` |
| Compile all projects | `npx pnpm run build` |

---

## 5. Session Handoff Process

When ending a session or handing off work, document the current status containing:
1.  **Completed Tasks**: Detailed list of completed tasks.
2.  **Files Created**: Relational list of new file paths.
3.  **Files Modified**: Relational list of updated file paths.
4.  **Commands Executed**: Commands run for installation or verification.
5.  **Tests Passed**: Specific test suites validated.
6.  **Known Issues**: Unresolved tasks or runtime exceptions.
7.  **Next Recommended Task**: The immediate next step.
8.  **Git Commit Message**: Conventional commit template.

---

## 6. Definition of Done (DoD)

A task/phase is considered **Done** only when it satisfies:

*   **Code Integrity**: TypeScript compiles without error; Python passes Ruff rules.
*   **Coverage**: Unit test coverage on added business logic exceeds 80%.
*   **Environment**: Environmental template `.env.example` is fully updated.
*   **Documentation**: API endpoints, DB changes, or design decisions are fully documented in the `docs/` workspace.
