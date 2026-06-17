import fp from "fastify-plugin";
import type { FastifyPluginAsync } from "fastify";
import { validateEnv } from "../config/env.js";
import type { EnvConfig } from "../config/env.js";

declare module "fastify" {
  interface FastifyInstance {
    config: EnvConfig;
  }
}

/**
 * Config Plugin.
 * Validates process environment variables and decorates them onto the Fastify instance.
 */
const configPlugin: FastifyPluginAsync = fp(async (fastify) => {
  const config = validateEnv();

  // Expose configuration variables globally
  fastify.decorate("config", config);

  fastify.log.debug("Config Plugin: fastify.config successfully decorated.");
});

export default configPlugin;
export { EnvConfig };
