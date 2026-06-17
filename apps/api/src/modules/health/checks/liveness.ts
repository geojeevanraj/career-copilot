import type { LivenessReport } from "../types.js";

/**
 * Checks process liveness.
 * Must never access external databases or external integrations.
 */
export function checkLiveness(): LivenessReport {
  return {
    status: "UP",
    uptime: process.uptime(),
    timestamp: new Date().toISOString(),
  };
}
