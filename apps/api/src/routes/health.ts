import type { FastifyInstance } from "fastify";
import {
  handleDiscovery,
  handleLiveness,
  handleReadiness,
  handleContextVerification,
} from "../modules/health/controller.js";

/**
 * Health routes registration mapping.
 */
export async function healthRoutes(fastify: FastifyInstance) {
  fastify.get("/health", handleDiscovery);
  fastify.get("/health/liveness", handleLiveness);
  fastify.get("/health/readiness", handleReadiness);
  fastify.get("/health/context", handleContextVerification);
}
