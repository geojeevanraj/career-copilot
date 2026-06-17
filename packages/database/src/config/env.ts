/**
 * @module config/env
 *
 * Environment validation layer for the database package.
 *
 * This module defines a Zod schema that validates all database-related
 * environment variables at import time. If any variable is missing or
 * malformed, the process crashes immediately with a human-readable
 * error report — ensuring fast failure before any connections are opened.
 *
 * Usage:
 * ```ts
 * import { databaseEnv } from '@career-copilot/database';
 *
 * console.log(databaseEnv.DATABASE_URL);
 * console.log(databaseEnv.POSTGRES_PORT); // number, already coerced
 * ```
 *
 * @see docs/database/setup.md   — Full variable reference
 * @see docs/coding_standards.md — Section 8 (Environment Variables)
 */

import { z } from 'zod';

// ---------------------------------------------------------------------------
// Schema Definition
// ---------------------------------------------------------------------------

/**
 * Zod schema describing every environment variable consumed by the
 * database and caching layers.
 *
 * Design notes:
 * - `DATABASE_URL` is the primary connection string used by Drizzle ORM.
 * - Individual `POSTGRES_*` fields exist so that tooling (e.g. drizzle-kit,
 *   migration scripts, health-check probes) can compose a URL dynamically.
 * - `REDIS_*` fields are validated here because the cache layer is tightly
 *   coupled with database lifecycle (session store, query cache, queues).
 * - Defaults mirror `docker-compose.yml` so local dev works out-of-the-box.
 */
const DatabaseEnvSchema = z.object({
  // ── PostgreSQL ────────────────────────────────────────────────────────
  /** Full Postgres connection string (e.g. `postgresql://user:pass@host:5432/db`). */
  DATABASE_URL: z
    .string({ message: 'DATABASE_URL is required' })
    .url({ message: 'DATABASE_URL must be a valid connection URL' }),

  /** Hostname of the PostgreSQL server. */
  POSTGRES_HOST: z
    .string()
    .min(1, { message: 'POSTGRES_HOST must not be empty' })
    .default('localhost'),

  /** Port number the PostgreSQL server listens on. */
  POSTGRES_PORT: z.coerce
    .number({ message: 'POSTGRES_PORT must be a valid number' })
    .int({ message: 'POSTGRES_PORT must be an integer' })
    .min(1, { message: 'POSTGRES_PORT must be a positive integer' })
    .max(65535, { message: 'POSTGRES_PORT must be ≤ 65535' })
    .default(5432),

  /** Name of the PostgreSQL database. */
  POSTGRES_DB: z
    .string()
    .min(1, { message: 'POSTGRES_DB must not be empty' })
    .default('career_copilot'),

  /** PostgreSQL authentication user. */
  POSTGRES_USER: z
    .string()
    .min(1, { message: 'POSTGRES_USER must not be empty' })
    .default('postgres'),

  /** PostgreSQL authentication password. */
  POSTGRES_PASSWORD: z
    .string()
    .min(1, { message: 'POSTGRES_PASSWORD must not be empty' })
    .default('postgres'),

  // ── Redis / Valkey ────────────────────────────────────────────────────
  /** Hostname of the Redis server. */
  REDIS_HOST: z
    .string()
    .min(1, { message: 'REDIS_HOST must not be empty' })
    .default('localhost'),

  /** Port number the Redis server listens on. */
  REDIS_PORT: z.coerce
    .number({ message: 'REDIS_PORT must be a valid number' })
    .int({ message: 'REDIS_PORT must be an integer' })
    .min(1, { message: 'REDIS_PORT must be a positive integer' })
    .max(65535, { message: 'REDIS_PORT must be ≤ 65535' })
    .default(6379),

  // ── Runtime ───────────────────────────────────────────────────────────
  /** Current Node.js runtime environment. */
  NODE_ENV: z
    .enum(['development', 'test', 'production'], {
      message: "NODE_ENV must be one of: 'development', 'test', 'production'",
    })
    .default('development'),
});

// ---------------------------------------------------------------------------
// Type Exports
// ---------------------------------------------------------------------------

/** Strongly-typed representation of validated database environment config. */
export type DatabaseEnvConfig = z.infer<typeof DatabaseEnvSchema>;

// ---------------------------------------------------------------------------
// Validation & Export
// ---------------------------------------------------------------------------

/**
 * Parse and validate `process.env` against the database schema.
 *
 * On failure the process exits with code 1, printing every validation
 * error so the developer can fix all issues in a single pass rather
 * than playing whack-a-mole one variable at a time.
 */
function validateEnv(): DatabaseEnvConfig {
  const result = DatabaseEnvSchema.safeParse(process.env);

  if (!result.success) {
    const header = '\n❌  Database environment validation failed:\n';
    const errors = result.error.issues
      .map((issue) => `   • ${issue.path.join('.')}: ${issue.message}`)
      .join('\n');
    const footer =
      '\n\n💡  Copy .env.example → .env and fill in the required values.\n';

    // eslint-disable-next-line no-console
    console.error(header + errors + footer);
    process.exit(1);
  }

  return Object.freeze(result.data);
}

/**
 * Validated, frozen database environment configuration.
 *
 * This object is created once at module load time. Importing this module
 * from any workspace package triggers immediate validation — if the env
 * is invalid the process terminates before any database connection is
 * attempted.
 */
export const databaseEnv: Readonly<DatabaseEnvConfig> = validateEnv();
