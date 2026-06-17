/**
 * @module client
 *
 * Barrel re-export for the PostgreSQL connection layer.
 *
 * Consumers import from `@career-copilot/database` (or directly
 * from this sub-path) and receive the factory, accessors, shutdown
 * helper, health probe, error classes, and type definitions.
 */

// ── Client ──────────────────────────────────────────────────────────────
export {
  getDatabase,
  getPool,
  getConnectionState,
  closeDatabaseConnection,
} from './postgres.js';

// ── Health ──────────────────────────────────────────────────────────────
export { checkDatabaseHealth } from './health.js';

// ── Errors ──────────────────────────────────────────────────────────────
export {
  DatabaseError,
  DatabaseConnectionError,
  DatabaseHealthCheckError,
} from './errors.js';

// ── Types ───────────────────────────────────────────────────────────────
export { ConnectionState } from './types.js';
export type {
  DatabaseHealthReport,
  PoolStatistics,
  PostgresClientConfig,
} from './types.js';
