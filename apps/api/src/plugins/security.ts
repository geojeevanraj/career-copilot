import fp from "fastify-plugin";
import type { FastifyPluginAsync } from "fastify";
import helmet from "@fastify/helmet";
import cors from "@fastify/cors";

/**
 * Security Plugin.
 * Registers Helmet secure headers and configures CORS policies.
 */
const securityPlugin: FastifyPluginAsync = fp(async (fastify) => {
  const isProduction = fastify.config.NODE_ENV === "production";

  // Configure Helmet secure HTTP headers
  await fastify.register(helmet, {
    // In development, we disable CSP so tools like Swagger don't break
    contentSecurityPolicy: isProduction ? undefined : false,
    crossOriginEmbedderPolicy: isProduction,
  });

  // Configure CORS policies
  await fastify.register(cors, {
    origin: (origin, cb) => {
      // In development/testing, allow all origins
      if (!isProduction) {
        cb(null, true);
        return;
      }

      // In production, block if origin is not provided
      if (!origin) {
        cb(null, false);
        return;
      }

      // Configured production origins (will be moved to config in a later phase)
      const allowedOrigins = [
        "http://localhost:3000",
        "https://localhost:3000",
      ];

      if (allowedOrigins.includes(origin)) {
        cb(null, true);
      } else {
        cb(new Error("CORS validation failed: Origin not allowed"), false);
      }
    },
    credentials: true,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: [
      "Content-Type",
      "Authorization",
      "x-request-id",
      "x-trace-id",
      "x-correlation-id",
    ],
    maxAge: 86400, // 24 hours cache for preflight requests
  });

  fastify.log.debug("Security Plugin: Helmet and CORS successfully configured.");
});

export default securityPlugin;
export { securityPlugin };
