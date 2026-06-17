import { checkDatabaseHealth, ConnectionState } from "@career-copilot/database";

/**
 * Checks database connectivity and records ping roundtrip latency.
 */
export async function checkDatabase(): Promise<{
  status: "UP" | "DOWN";
  latencyMs?: number;
  error?: string;
}> {
  try {
    const report = await checkDatabaseHealth();
    const isConnected = report.status === ConnectionState.Connected;

    return {
      status: isConnected ? "UP" : "DOWN",
      latencyMs: report.latencyMs,
      error: report.error,
    };
  } catch (error) {
    return {
      status: "DOWN",
      error: error instanceof Error ? error.message : String(error),
    };
  }
}
