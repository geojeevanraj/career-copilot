/**
 * @module client/types
 *
 * Shared type definitions for the PostgreSQL connection layer.
 *
 * All interfaces and enums used by the client, health, and error
 * modules are centralised here — no inline interface declarations.
 */

// ---------------------------------------------------------------------------
// Connection State
// ---------------------------------------------------------------------------

/** Possible states of the database connection lifecycle. */
export enum ConnectionState {
  /** No connection has been established yet. */
  Disconnected = 'disconnected',
  /** A healthy, active connection pool exists. */
  Connected = 'connected',
  /** The connection was established but the most recent health check failed. */
  Error = 'error',
}

// ---------------------------------------------------------------------------
// Pool Statistics
// ---------------------------------------------------------------------------

/** Live metrics from the underlying pg Pool. */
export interface PoolStatistics {
  /** Total number of client connections managed by the pool. */
  totalCount: number;
  /** Number of idle (unused) client connections in the pool. */
  idleCount: number;
  /** Number of queued requests waiting for an available client. */
  waitingCount: number;
}

// ---------------------------------------------------------------------------
// Health Report
// ---------------------------------------------------------------------------

/** Result of a database health check probe. */
export interface DatabaseHealthReport {
  /** Current connection state. */
  status: ConnectionState;
  /** Round-trip latency of the health-check query in milliseconds. */
  latencyMs: number;
  /** Snapshot of pool statistics at the time of the check. */
  pool: PoolStatistics;
  /** ISO-8601 timestamp when the check was performed. */
  timestamp: string;
  /** Optional error message if the check failed. */
  error?: string;
}

// ---------------------------------------------------------------------------
// Client Configuration
// ---------------------------------------------------------------------------

/** Configuration options for the PostgreSQL connection pool. */
export interface PostgresClientConfig {
  /** Full PostgreSQL connection string. */
  connectionString: string;
  /** Maximum number of clients in the pool. */
  max: number;
  /** Milliseconds a client can sit idle before being closed. */
  idleTimeoutMillis: number;
  /** Milliseconds to wait for a new connection before timing out. */
  connectionTimeoutMillis: number;
  /** Milliseconds to wait for a query to complete before timing out. */
  statementTimeout: number;
  /** Whether to use SSL for connections. */
  ssl: boolean | { rejectUnauthorized: boolean };
}
