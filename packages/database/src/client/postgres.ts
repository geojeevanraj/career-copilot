/**
 * @module client/postgres
 *
 * Production-ready PostgreSQL connection layer.
 *
 * Provides a lazy singleton pattern: the first call to `getDatabase()`
 * creates a `pg.Pool` and wraps it with Drizzle ORM. Subsequent calls
 * return the same instance. The pool is configured entirely from the
 * validated `databaseEnv` — no direct `process.env` access.
 *
 * ## Lifecycle
 *
 * ```
 * Import ─► getDatabase() ─► Pool created ─► Drizzle wraps pool
 *                                                 │
 *                        closeDatabaseConnection() ◄─ SIGTERM
 *                                │
 *                          pool.end() ─► singleton nulled
 * ```
 *
 * @see types.ts  — PostgresClientConfig, ConnectionState
 * @see errors.ts — DatabaseConnectionError
 * @see docs/database/setup.md
 */

import pg from 'pg';
import { drizzle } from 'drizzle-orm/node-postgres';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';

import { databaseEnv } from '../config/env.js';
import { DatabaseConnectionError } from './errors.js';
import type { PostgresClientConfig } from './types.js';
import { ConnectionState } from './types.js';

// ---------------------------------------------------------------------------
// Module State
// ---------------------------------------------------------------------------

/** Singleton pool instance — created lazily, nulled on shutdown. */
let poolInstance: pg.Pool | null = null;

/** Singleton Drizzle instance — mirrors pool lifecycle. */
let drizzleInstance: NodePgDatabase | null = null;

/** Current connection state tracked for health reporting. */
let connectionState: ConnectionState = ConnectionState.Disconnected;

// ---------------------------------------------------------------------------
// Configuration Builder
// ---------------------------------------------------------------------------

/**
 * Build the pg.Pool configuration from the validated environment.
 *
 * SSL is enabled in production with `rejectUnauthorized: false`
 * (suitable for managed databases like RDS/Cloud SQL that use
 * self-signed certificates). In dev/test, SSL is disabled.
 */
function buildPoolConfig(): PostgresClientConfig {
  const isProduction = databaseEnv.NODE_ENV === 'production';

  return {
    connectionString: databaseEnv.DATABASE_URL,
    max: 20,
    idleTimeoutMillis: 30_000,
    connectionTimeoutMillis: 5_000,
    statementTimeout: 30_000,
    ssl: isProduction ? { rejectUnauthorized: false } : false,
  };
}

// ---------------------------------------------------------------------------
// Factory
// ---------------------------------------------------------------------------

/**
 * Return the singleton Drizzle database instance.
 *
 * On first call, this creates a new `pg.Pool` and wraps it with
 * Drizzle ORM. All subsequent calls return the same instance.
 *
 * @throws {DatabaseConnectionError} if pool creation fails.
 *
 * @example
 * ```ts
 * import { getDatabase } from '@career-copilot/database';
 *
 * const db = getDatabase();
 * const users = await db.select().from(usersTable);
 * ```
 */
export function getDatabase(): NodePgDatabase {
  if (drizzleInstance) {
    return drizzleInstance;
  }

  try {
    const config = buildPoolConfig();

    poolInstance = new pg.Pool({
      connectionString: config.connectionString,
      max: config.max,
      idleTimeoutMillis: config.idleTimeoutMillis,
      connectionTimeoutMillis: config.connectionTimeoutMillis,
      statement_timeout: config.statementTimeout,
      ssl: config.ssl,
    });

    drizzleInstance = drizzle(poolInstance);
    connectionState = ConnectionState.Connected;

    return drizzleInstance;
  } catch (error) {
    connectionState = ConnectionState.Error;
    throw new DatabaseConnectionError(
      'Failed to initialise PostgreSQL connection pool',
      error instanceof Error ? error : undefined,
    );
  }
}

// ---------------------------------------------------------------------------
// Accessors
// ---------------------------------------------------------------------------

/**
 * Return the raw `pg.Pool` instance, if one has been created.
 *
 * Useful for health checks and pool diagnostics that need direct
 * access to pool counters. Returns `null` before `getDatabase()`
 * has been called or after `closeDatabaseConnection()`.
 */
export function getPool(): pg.Pool | null {
  return poolInstance;
}

/**
 * Return the current connection state.
 *
 * This is a lightweight check that does **not** issue a query.
 * For a full connectivity probe, use `checkDatabaseHealth()`.
 */
export function getConnectionState(): ConnectionState {
  return connectionState;
}

/**
 * Update the tracked connection state.
 *
 * Called internally by the health-check module to reflect probe
 * outcomes. Not intended for external use.
 *
 * @internal
 */
export function setConnectionState(state: ConnectionState): void {
  connectionState = state;
}

// ---------------------------------------------------------------------------
// Shutdown
// ---------------------------------------------------------------------------

/**
 * Drain the connection pool and release all resources.
 *
 * After this call, `getDatabase()` will create a fresh pool the next
 * time it is invoked. Wire this into your process shutdown handler:
 *
 * ```ts
 * process.on('SIGTERM', async () => {
 *   await closeDatabaseConnection();
 *   process.exit(0);
 * });
 * ```
 *
 * @throws {DatabaseConnectionError} if the pool fails to close.
 */
export async function closeDatabaseConnection(): Promise<void> {
  if (!poolInstance) {
    return;
  }

  try {
    await poolInstance.end();
  } catch (error) {
    throw new DatabaseConnectionError(
      'Failed to close PostgreSQL connection pool',
      error instanceof Error ? error : undefined,
    );
  } finally {
    poolInstance = null;
    drizzleInstance = null;
    connectionState = ConnectionState.Disconnected;
  }
}
