/**
 * @module client/health
 *
 * Database health-check probe.
 *
 * Returns a strongly-typed `DatabaseHealthReport` with latency,
 * pool stats, and connection state. No logging — the caller
 * decides what to do with the report.
 *
 * @see types.ts — DatabaseHealthReport, PoolStatistics, ConnectionState
 */

import { getPool, getConnectionState, setConnectionState } from './postgres.js';
import { DatabaseHealthCheckError } from './errors.js';
import type { DatabaseHealthReport, PoolStatistics } from './types.js';
import { ConnectionState } from './types.js';

// ---------------------------------------------------------------------------
// Health-Check Probe
// ---------------------------------------------------------------------------

/**
 * Execute a lightweight `SELECT 1` probe and return a typed report.
 *
 * The probe measures round-trip latency, snapshots pool counters,
 * and updates the internal connection state. If the pool has not
 * been initialised (i.e. `getDatabase()` was never called), the
 * report reflects a `Disconnected` state with zero latency.
 *
 * @returns A frozen `DatabaseHealthReport` object.
 *
 * @example
 * ```ts
 * import { checkDatabaseHealth } from '@career-copilot/database';
 *
 * const report = await checkDatabaseHealth();
 * if (report.status !== ConnectionState.Connected) {
 *   // surface the report to your monitoring stack
 * }
 * ```
 */
export async function checkDatabaseHealth(): Promise<DatabaseHealthReport> {
  const pool = getPool();

  // Pool not yet initialised — report disconnected without error
  if (!pool) {
    return Object.freeze<DatabaseHealthReport>({
      status: ConnectionState.Disconnected,
      latencyMs: 0,
      pool: { totalCount: 0, idleCount: 0, waitingCount: 0 },
      timestamp: new Date().toISOString(),
    });
  }

  const start = performance.now();

  try {
    await pool.query('SELECT 1');
    const latencyMs = Math.round((performance.now() - start) * 100) / 100;

    const poolStats: PoolStatistics = {
      totalCount: pool.totalCount,
      idleCount: pool.idleCount,
      waitingCount: pool.waitingCount,
    };

    setConnectionState(ConnectionState.Connected);

    return Object.freeze<DatabaseHealthReport>({
      status: ConnectionState.Connected,
      latencyMs,
      pool: poolStats,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    const latencyMs = Math.round((performance.now() - start) * 100) / 100;
    const currentState = getConnectionState();

    // Only update state if we were previously connected
    if (currentState === ConnectionState.Connected) {
      setConnectionState(ConnectionState.Error);
    }

    const errorMessage =
      error instanceof Error ? error.message : 'Unknown health-check failure';

    // Wrap in our typed error for callers that want to catch specifically
    const healthError = new DatabaseHealthCheckError(
      errorMessage,
      error instanceof Error ? error : undefined,
    );

    return Object.freeze<DatabaseHealthReport>({
      status: ConnectionState.Error,
      latencyMs,
      pool: {
        totalCount: pool.totalCount,
        idleCount: pool.idleCount,
        waitingCount: pool.waitingCount,
      },
      timestamp: new Date().toISOString(),
      error: healthError.message,
    });
  }
}
