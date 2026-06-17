import {
  createApplication,
  registerInfrastructure,
  registerModules,
} from "./app.js";
import { startup } from "./bootstrap/startup.js";
import { registerSignalHandlers } from "./runtime/signals.js";

/**
 * Server execution entry point.
 * Orchestrates application setup, dependency registration,
 * signal interceptors, and boots the HTTP port listener.
 */
async function bootstrap(): Promise<void> {
  // 1. Create the Fastify Application instance
  const app = createApplication();

  // 2. Register infrastructure dependencies (Decorators, Connections)
  await registerInfrastructure(app);

  // 3. Register application routing modules
  await registerModules(app);

  // 4. Register process OS signals and exceptions handlers
  registerSignalHandlers(app);

  // 5. Execute startup validations and open the HTTP port listener
  await startup(app);

  // Validation hook for testing graceful shutdown in simulated CLI environments
  if (process.env.TEST_SHUTDOWN === "true") {
    app.log.warn(
      "TEST_SHUTDOWN environment flag active. Triggering programmatical SIGINT...",
    );
    setTimeout(() => {
      process.emit("SIGINT");
    }, 1000);
  }
}

bootstrap().catch((error) => {
  // eslint-disable-next-line no-console
  console.error("❌ Fatal crash during Core API bootstrap execution:", error);
  process.exit(1);
});
