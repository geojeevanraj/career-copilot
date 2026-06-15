# Career Copilot

An AI-powered end-to-end interview preparation platform. It matches candidates' resumes against job descriptions, identifies skill gaps, designs targeted learning plans, and provides simulated mock interview training.

---

## Workspace Structure

This project is organized as a monorepo using **Turborepo** and **pnpm workspaces**:

*   `apps/web`: Next.js 15 frontend application (Zustand, React Query, Vanilla CSS modules).
*   `apps/api`: Modular monolith Core API (Node.js + Fastify, Drizzle ORM).
*   `services/ai`: Stateless AI Service (Python + FastAPI, LiteLLM + Instructor, sentence-transformers).
*   `packages/shared`: Shared types and Zod validation models.
*   `packages/config`: Common settings configurations for ESLint, Prettier, and TypeScript compiler.
*   `docs/`: Architecture Decision Records (ADR), API specifications, and prompt guides.

---

## Local Development Setup

### Prerequisites
*   **Node.js**: `v22.0.0` or higher
*   **Package Manager**: `pnpm` (installed automatically via root workspace node engine)
*   **Python**: `v3.12` or higher (with `uv` package manager installed)
*   **Docker**: For running local database, cache, and storage containers (PostgreSQL, Valkey/Redis, MinIO)

### Quickstart
1.  Initialize the git repository and workspaces dependencies:
    ```bash
    git init
    npx pnpm install
    ```
2.  Spin up the local dockerized services:
    ```bash
    docker compose -f docker/docker-compose.yml up -d
    ```
3.  Set up local environments by renaming `.env.example` to `.env`.
4.  Launch local development workspaces:
    ```bash
    npx pnpm run dev
    ```

---

## License

This project is licensed under the [MIT License](LICENSE).
