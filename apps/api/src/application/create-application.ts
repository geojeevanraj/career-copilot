import fastify from "fastify";
import type { FastifyInstance } from "fastify";
import { randomUUID } from "node:crypto";
import { BODY_LIMIT_BYTES } from "../config/constants.js";
import { validateEnv } from "../config/env.js";

import { healthRoutes } from "../routes/health.js";
import { authRoutes } from "../routes/auth.js";

/**
 * Configure Pino logging options based on execution environment.
 * Ensures sensitive data redaction.
 */
function getLoggerConfig(nodeEnv: string) {
  const isProduction = nodeEnv === "production";
  const redactPaths = [
    "req.headers.authorization",
    "req.headers.cookie",
    'req.headers["set-cookie"]',
    "body.password",
    "body.token",
    "body.passwordHash",
  ];

  if (!isProduction) {
    return {
      level: "debug",
      transport: {
        target: "pino-pretty",
        options: {
          translateTime: "HH:MM:ss Z",
          ignore: "pid,hostname",
        },
      },
      redact: {
        paths: redactPaths,
        censor: "[REDACTED]",
      },
    };
  }

  return {
    level: "info",
    redact: {
      paths: redactPaths,
      censor: "[REDACTED]",
    },
  };
}

/**
 * Instantiate Fastify application instance with standard configurations.
 */
export function createApplication(): FastifyInstance {
  const env = validateEnv();

  const app = fastify({
    trustProxy: true,
    bodyLimit: BODY_LIMIT_BYTES,
    requestIdHeader: "x-request-id",
    genReqId: () => randomUUID(),
    logger: getLoggerConfig(env.NODE_ENV),
  });

  return app;
}

/**
 * Register application functional routing modules in order.
 */
export async function registerModules(app: FastifyInstance): Promise<void> {
  app.log.debug("Registering business routes and endpoints...");
  await app.register(healthRoutes);
  await app.register(authRoutes);
}
