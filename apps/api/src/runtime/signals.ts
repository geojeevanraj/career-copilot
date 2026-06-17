import type { FastifyInstance } from "fastify";
import { shutdown } from "./shutdown.js";

/**
 * Register handlers for OS signals and unhandled Node.js execution faults.
 * Isolates signal capture logic from process shutdown logic.
 */
export function registerSignalHandlers(app: FastifyInstance): void {
  const exitSignals = ["SIGINT", "SIGTERM"];

  for (const signal of exitSignals) {
    process.on(signal, () => {
      shutdown(app, signal).catch((err) => {
        app.log.fatal(
          { err: err instanceof Error ? err.message : String(err) },
          `Graceful shutdown failed on signal: ${signal}`,
        );
        process.exit(1);
      });
    });
  }

  process.on("unhandledRejection", (reason) => {
    app.log.fatal(
      { reason: reason instanceof Error ? reason.message : String(reason) },
      "Unhandled Promise rejection captured at process boundary. Triggering shutdown.",
    );
    shutdown(app, "unhandledRejection").catch((err) => {
      // eslint-disable-next-line no-console
      console.error(
        "Fatal failure triggered during unhandled rejection closure:",
        err,
      );
      process.exit(1);
    });
  });

  process.on("uncaughtException", (error) => {
    app.log.fatal(
      { err: error.message },
      "Uncaught Exception captured at process boundary. Triggering shutdown.",
    );
    shutdown(app, "uncaughtException").catch((err) => {
      // eslint-disable-next-line no-console
      console.error(
        "Fatal failure triggered during uncaught exception closure:",
        err,
      );
      process.exit(1);
    });
  });
}
