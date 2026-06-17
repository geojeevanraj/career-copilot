/**
 * @career-copilot/database
 *
 * Shared database access layer for the Career Copilot monorepo.
 * Re-exports configuration, client, schemas, and type definitions.
 */

// ── Configuration ───────────────────────────────────────────────────────
export { databaseEnv } from './config/env.js';
export type { DatabaseEnvConfig } from './config/env.js';

// ── Client ──────────────────────────────────────────────────────────────
export {
  getDatabase,
  getPool,
  getConnectionState,
  closeDatabaseConnection,
  checkDatabaseHealth,
  DatabaseError,
  DatabaseConnectionError,
  DatabaseHealthCheckError,
  ConnectionState,
} from './client/index.js';
export type {
  DatabaseHealthReport,
  PoolStatistics,
  PostgresClientConfig,
} from './client/index.js';

// ── Schemas & Relations ──────────────────────────────────────────────────
export * from './schema/index.js';

// ── Drizzle Operators ───────────────────────────────────────────────────
export { eq, and, or, sql } from 'drizzle-orm';

