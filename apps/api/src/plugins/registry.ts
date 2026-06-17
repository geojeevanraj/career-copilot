import type { FastifyInstance } from "fastify";
import type { PluginRegistration } from "./contracts.js";
import configPlugin from "./config.js";
import requestContextPlugin from "./request-context.js";
import securityPlugin from "./security.js";
import errorHandlerPlugin from "./error-handler.js";

/**
 * Unified Infrastructure Registry list.
 * Defines the registration order and dependencies programmatically.
 */
const infrastructureRegistry: PluginRegistration[] = [
  {
    metadata: { name: "config" },
    register: async (app) => {
      await app.register(configPlugin);
    },
  },
  {
    metadata: { name: "request-context", dependencies: ["config"] },
    register: async (app) => {
      await app.register(requestContextPlugin);
    },
  },
  {
    metadata: { name: "security", dependencies: ["config"] },
    register: async (app) => {
      await app.register(securityPlugin);
    },
  },
  {
    metadata: { name: "error-handler", dependencies: ["request-context"] },
    register: async (app) => {
      await app.register(errorHandlerPlugin);
    },
  },
];

/**
 * Programmatically register all infrastructure plugins in order.
 * Validates metadata contracts and locks dependency rules at boot time.
 */
export async function registerInfrastructure(
  app: FastifyInstance,
): Promise<void> {
  app.log.debug("Registry: Initialising infrastructure plugin sequence...");

  const registered = new Set<string>();

  for (const plugin of infrastructureRegistry) {
    const { name, dependencies } = plugin.metadata;

    // Verify that all declared dependencies are already registered
    if (dependencies) {
      for (const dep of dependencies) {
        if (!registered.has(dep)) {
          throw new Error(
            `Registry Error: Plugin '${name}' requires dependency '${dep}', which is not registered yet.`,
          );
        }
      }
    }

    // Execute plugin registration
    await plugin.register(app);
    registered.add(name);
    app.log.debug(`Registry: Registered plugin '${name}'`);
  }

  app.log.info("Registry: All infrastructure plugins registered successfully.");
}
