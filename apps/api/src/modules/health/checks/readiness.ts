import type { ReadinessReport } from "../types.js";
import { checkDatabase } from "./database.js";
import { checkRedis } from "./redis.js";
import { validateEnv } from "../../../config/env.js";

/**
 * Checks overall readiness, validating database and redis connectivity,
 * configuration, and service metadata.
 */
export async function checkReadiness(
  redisHost: string,
  redisPort: number,
): Promise<ReadinessReport> {
  const dbReport = await checkDatabase();
  const redisReport = await checkRedis(redisHost, redisPort);

  let configStatus: "UP" | "DOWN" = "UP";
  try {
    validateEnv();
  } catch {
    configStatus = "DOWN";
  }

  const isUp =
    dbReport.status === "UP" &&
    redisReport.status === "UP" &&
    configStatus === "UP";

  return {
    status: isUp ? "UP" : "DOWN",
    timestamp: new Date().toISOString(),
    version: "1.0.0", // Standard project SemVer
    uptime: process.uptime(),
    checks: {
      database: dbReport,
      redis: redisReport,
      configuration: { status: configStatus },
    },
  };
}
