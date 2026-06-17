import { checkLiveness } from "./checks/liveness.js";
import { checkReadiness } from "./checks/readiness.js";
import type { LivenessReport, ReadinessReport } from "./types.js";

/**
 * Health Check service.
 * Coordinates execution logic for process checks and integration checks.
 */
export class HealthService {
  public getLiveness(): LivenessReport {
    return checkLiveness();
  }

  public async getReadiness(
    redisHost: string,
    redisPort: number,
  ): Promise<ReadinessReport> {
    return checkReadiness(redisHost, redisPort);
  }
}

export const healthService = new HealthService();
