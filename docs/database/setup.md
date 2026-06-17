# Local Database Setup & Operations

This guide maps out the instructions to initialize, monitor, and restore the local database and caching infrastructure for Career Copilot.

---

## 1. Prerequisites

Ensure **Docker** and **Docker Compose** are installed and running on your system.

---

## 2. Docker Compose Commands

### Start Database & Caching Services
To build and start the PostgreSQL 16 and Redis containers in detached mode:
```bash
docker compose -f docker/docker-compose.yml up -d
```

### Stop Active Containers
To stop the database containers without destroying volume data:
```bash
docker compose -f docker/docker-compose.yml stop
```

### Destroy Stack (Hard Reset)
To stop the containers, delete network paths, and completely wipe persistent volume directories (this deletes all database contents):
```bash
docker compose -f docker/docker-compose.yml down -v
```

### Check Container Status
To check status and verify health checks:
```bash
docker compose -f docker/docker-compose.yml ps
```

---

## 3. Connection Configurations

### PostgreSQL
*   **Host**: `localhost`
*   **Port**: `5432`
*   **User**: `postgres`
*   **Password**: `postgres`
*   **Database**: `career_copilot`
*   **URL**: `postgresql://postgres:postgres@localhost:5432/career_copilot?schema=public`

### Redis
*   **Host**: `localhost`
*   **Port**: `6379`
*   **URL**: `redis://localhost:6379/0`

---

## 4. Database Reset & Recovery

If you need to perform a clean database reset:
1.  Destroy the docker volumes:
    ```bash
    docker compose -f docker/docker-compose.yml down -v
    ```
2.  Bring the docker containers back up:
    ```bash
    docker compose -f docker/docker-compose.yml up -d
    ```

---

## 5. Troubleshooting Port Conflicts

If port `5432` or `6379` is already in use by a local installation:
1.  Create or update your local `.env` file at the root.
2.  Override the host ports:
    ```env
    POSTGRES_PORT=5433
    REDIS_PORT=6380
    ```
3.  Re-run:
    ```bash
    docker compose -f docker/docker-compose.yml up -d
    ```

---

## 6. Environment Variables

The `@career-copilot/database` package validates the following environment variables at boot time using a Zod schema (`packages/database/src/config/env.ts`).

| Variable | Type | Required | Default | Description |
|---|---|---|---|---|
| `DATABASE_URL` | `string (url)` | **Yes** | — | Full PostgreSQL connection string (e.g. `postgresql://user:pass@host:5432/db`) |
| `POSTGRES_HOST` | `string` | No | `localhost` | PostgreSQL server hostname |
| `POSTGRES_PORT` | `number` | No | `5432` | PostgreSQL server port (1–65535) |
| `POSTGRES_DB` | `string` | No | `career_copilot` | PostgreSQL database name |
| `POSTGRES_USER` | `string` | No | `postgres` | PostgreSQL authentication user |
| `POSTGRES_PASSWORD` | `string` | No | `postgres` | PostgreSQL authentication password |
| `REDIS_HOST` | `string` | No | `localhost` | Redis server hostname |
| `REDIS_PORT` | `number` | No | `6379` | Redis server port (1–65535) |
| `NODE_ENV` | `enum` | No | `development` | Runtime environment (`development`, `test`, `production`) |

---

## 7. Validation Strategy

### How It Works
1.  When any module imports `databaseEnv` from `@career-copilot/database`, the Zod schema parses `process.env` **once** at module load time.
2.  Numeric fields (`POSTGRES_PORT`, `REDIS_PORT`) are automatically coerced from strings to numbers.
3.  Fields with defaults (e.g. `POSTGRES_HOST`, `NODE_ENV`) do not need to be set for local development — they match the `docker-compose.yml` defaults.
4.  The validated result is exported as a **frozen, read-only** object (`Object.freeze`), preventing accidental runtime mutation.

### Fail-Fast Behavior
If **any** variable is missing or malformed, the process exits immediately with code `1`, printing **all** validation errors at once:

```
❌  Database environment validation failed:

   • DATABASE_URL: DATABASE_URL is required
   • POSTGRES_PORT: POSTGRES_PORT must be a positive integer

💡  Copy .env.example → .env and fill in the required values.
```

This ensures developers see every issue in a single pass rather than fixing errors one at a time.

### Usage
```typescript
import { databaseEnv } from '@career-copilot/database';

// All fields are strongly typed — no `any`, no casting
const url: string = databaseEnv.DATABASE_URL;
const port: number = databaseEnv.POSTGRES_PORT;
```

---

## 8. Connection Lifecycle

The PostgreSQL connection layer follows a **lazy singleton** pattern implemented in `packages/database/src/client/postgres.ts`.

### Initialisation
The pool is **not** created at import time. The first call to `getDatabase()` creates a `pg.Pool` and wraps it with Drizzle ORM:

```typescript
import { getDatabase } from '@career-copilot/database';

const db = getDatabase();         // Pool created here (first call)
const db2 = getDatabase();        // Same instance returned
```

### Lifecycle Diagram
```
Module import ─► databaseEnv validated (T2.2)
                   │
          getDatabase() called ─► pg.Pool created
                                   │
                              Drizzle wraps pool
                                   │
                        Application serves requests
                                   │
                  closeDatabaseConnection() ◄── SIGTERM / SIGINT
                                   │
                         pool.end() ─► singleton nulled
```

---

## 9. Connection Pooling Strategy

The pool is configured with the following defaults:

| Setting | Value | Description |
|---------|-------|-------------|
| `max` | `20` | Maximum number of clients in the pool |
| `idleTimeoutMillis` | `30,000` (30s) | How long a client can sit idle before being closed |
| `connectionTimeoutMillis` | `5,000` (5s) | How long to wait for a new connection |
| `statement_timeout` | `30,000` (30s) | Maximum time for any single query |
| `ssl` | `false` (dev) / `{ rejectUnauthorized: false }` (prod) | TLS configuration |

### Pool Behaviour
*   When all 20 connections are in use, new requests queue until one is released.
*   Idle connections are closed after 30 seconds to free system resources.
*   If a connection cannot be established within 5 seconds, a `DatabaseConnectionError` is thrown.
*   If a query exceeds 30 seconds, PostgreSQL cancels it server-side via `statement_timeout`.

---

## 10. Graceful Shutdown

Wire the shutdown function into your process signal handlers:

```typescript
import { closeDatabaseConnection } from '@career-copilot/database';

process.on('SIGTERM', async () => {
  await closeDatabaseConnection();   // Drains pool, nulls singleton
  process.exit(0);
});

process.on('SIGINT', async () => {
  await closeDatabaseConnection();
  process.exit(0);
});
```

### Shutdown Behaviour
1.  `closeDatabaseConnection()` calls `pool.end()`, which waits for all active queries to complete.
2.  Once drained, the pool and Drizzle singleton are nulled.
3.  Connection state transitions to `Disconnected`.
4.  Calling `getDatabase()` again after shutdown creates a fresh pool.

---

## 11. Health Checks

The health probe runs a lightweight `SELECT 1` query and returns a typed report:

```typescript
import { checkDatabaseHealth, ConnectionState } from '@career-copilot/database';

const report = await checkDatabaseHealth();

if (report.status === ConnectionState.Connected) {
  // Healthy — report.latencyMs contains the round-trip time
} else {
  // Unhealthy — report.error contains the failure description
}
```

### Health Report Shape
```typescript
{
  status: 'connected' | 'disconnected' | 'error',
  latencyMs: 1.23,               // Round-trip latency in ms
  pool: {
    totalCount: 5,                // Total managed clients
    idleCount: 3,                 // Currently idle clients
    waitingCount: 0,              // Queued requests
  },
  timestamp: '2026-06-16T08:45:00.000Z',
  error?: 'Connection refused',   // Only present on failure
}
```

### Integration with API Health Endpoints
Use the report in your Fastify health route to surface pool diagnostics in structured responses without leaking implementation details.

---

## 12. Schema Layout & Relationships

The database schemas are defined as TypeScript models in `packages/database/src/schema/` and re-exported from the package index.

### Entity Relationship Model

The schema defines the following core tables:

1. **`users`**: Candidate accounts and login credentials.
2. **`resumes`**: Uploaded candidate resumes and their parsed structured JSON contents.
3. **`job_descriptions`**: Target job descriptions parsed for skill gap extraction.
4. **`skills`**: Master taxonomy of technologies, with a **`user_skills`** junction table mapping candidate proficiency.
5. **`gap_analyses`**: Match metrics comparing a candidate's resume to a specific job description.
6. **`learning_plans`**: Multi-phase customized study roadmaps linked to gap analyses.
   - **`learning_plan_milestones`**: Relational learning phases tracking order and completion.
   - **`learning_plan_tasks`**: Specific tasks and links to study materials.
7. **`mock_interviews`**: Candidate interview simulations.
   - **`mock_interview_dialogues`**: Verbal/written dialogue logs with AI questions and candidate responses.

### Querying with Relations

All schemas are bound via Drizzle's Relational Queries API (`relations()`). This enables clean, nested query definitions.

#### Example: Querying a Candidate's Profile with Resumes and Skills
```typescript
import { getDatabase } from '@career-copilot/database';

const db = getDatabase();

const candidateProfile = await db.query.users.findFirst({
  where: (users, { eq }) => eq(users.id, 'user-uuid'),
  with: {
    resumes: true,
    userSkills: {
      with: {
        skill: true,
      },
    },
  },
});
```

#### Example: Relational Mutations under Transaction Locks
Operations altering user progress must execute within a `db.transaction()` block:
```typescript
import { getDatabase, learningPlanTasks } from '@career-copilot/database';
import { eq } from 'drizzle-orm';

const db = getDatabase();

await db.transaction(async (tx) => {
  // Update task completion state
  await tx
    .update(learningPlanTasks)
    .set({ isCompleted: true, completedAt: new Date() })
    .where(eq(learningPlanTasks.id, 'task-uuid'));
});
```

