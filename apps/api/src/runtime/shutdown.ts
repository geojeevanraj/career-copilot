import type { FastifyInstance } from "fastify";
import { SHUTDOWN_TIMEOUT_MS } from "../config/constants.js";

let isShuttingDown = false;

/**
 * Clean application shutdown sequence handler.
 * Closes the HTTP listeners, drains connection pools, and enforces timeout limits.
 */
export async function shutdown(
  app: FastifyInstance,
  signal: string,
): Promise<void> {
  if (isShuttingDown) {
    app.log.warn(
      `Duplicate termination signal received: ${signal}. Already shutting down.`,
    );
    return;
  }

  isShuttingDown = true;
  app.log.info({ signal }, `Graceful shutdown initiated via signal: ${signal}`);

  // Enforce exit timeout boundary to defend against dangling tasks keeping process alive
  const forceExitTimeout = setTimeout(() => {
    app.log.error(
      `Graceful shutdown failed to finish within ${SHUTDOWN_TIMEOUT_MS}ms. Forcing process crash.`,
    );
    process.exit(1);
  }, SHUTDOWN_TIMEOUT_MS);

  // Prevent timer from keeping the event loop alive
  forceExitTimeout.unref();

  try {
    app.log.info("Closing HTTP server and draining active requests...");
    await app.close();
    app.log.info("HTTP server closed successfully.");

    // Downstream connection releases (e.g. database pool, redis client) will hook here in future tasks

    app.log.info("Core API shutdown completed gracefully.");
    clearTimeout(forceExitTimeout);
    process.exit(0);
  } catch (error) {
    app.log.error(
      { err: error instanceof Error ? error : String(error) },
      "Exception captured during graceful shutdown execution.",
    );
    clearTimeout(forceExitTimeout);
    process.exit(1);
  }
}
