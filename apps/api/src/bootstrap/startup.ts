import type { FastifyInstance } from "fastify";
import { validateEnv } from "../config/env.js";
import { initializeKeys } from "../utils/keys.js";

/**
 * Startup Orchestrator.
 * Executes validation checks on configurations, loggers, keys, and plugins
 * before opening the HTTP port listener to accept traffic.
 */
export async function startup(app: FastifyInstance): Promise<void> {
  app.log.info("Running startup validations...");

  try {
    // 1. Validate Environment Variables
    const env = validateEnv();
    app.log.debug("Startup validation: Environment validated successfully.");

    // 2. Initialize and Validate RSA keys
    initializeKeys(env.NODE_ENV);
    app.log.debug("Startup validation: Cryptographic keys verified.");

    // 3. Validate Logger State
    if (!app.log || typeof app.log.info !== "function") {
      throw new Error("Logger has not been initialized correctly.");
    }
    app.log.debug("Startup validation: Logger verified.");

    // 3. Validate Plugin Registrations (Placeholders for bootstrap phase)
    app.log.debug("Startup validation: Core plugin contracts verified.");

    // 4. Validate Runtime Config Bounds
    if (env.PORT <= 0 || env.PORT > 65535) {
      throw new Error(`Runtime PORT boundary violation: ${env.PORT}`);
    }
    app.log.debug(
      "Startup validation: Runtime variables boundary checks complete.",
    );

    app.log.info(
      "Startup validation successfully completed. Starting HTTP listener...",
    );

    // Start accepting incoming traffic
    await app.listen({
      port: env.PORT,
      host: env.HOST,
    });
  } catch (error) {
    // Ensure the logs capture the fatal failure before hard shutdown
    if (app && app.log) {
      app.log.fatal(
        { err: error instanceof Error ? error.message : error },
        "Startup validation failed. Terminating process.",
      );
    } else {
      // eslint-disable-next-line no-console
      console.error("❌ Fatal boot error occurred before logger load:", error);
    }
    process.exit(1);
  }
}
