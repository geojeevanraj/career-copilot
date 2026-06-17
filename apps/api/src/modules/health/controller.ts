import type { FastifyReply, FastifyRequest } from "fastify";
import { healthService } from "./service.js";
import { RequestContext } from "../../shared/context.js";

/**
 * Endpoint discovery mapping handler.
 */
export async function handleDiscovery(
  request: FastifyRequest,
  reply: FastifyReply,
) {
  return reply.send({
    status: "UP",
    timestamp: new Date().toISOString(),
    endpoints: {
      liveness: "/health/liveness",
      readiness: "/health/readiness",
      context: "/health/context",
    },
  });
}

/**
 * Process liveness check handler.
 */
export async function handleLiveness(
  request: FastifyRequest,
  reply: FastifyReply,
) {
  const report = healthService.getLiveness();
  return reply.send(report);
}

/**
 * Service and backend connection readiness check handler.
 */
export async function handleReadiness(
  request: FastifyRequest,
  reply: FastifyReply,
) {
  const { REDIS_HOST, REDIS_PORT } = request.server.config;
  const report = await healthService.getReadiness(REDIS_HOST, REDIS_PORT);

  if (report.status === "DOWN") {
    // Service Unavailable: 503
    return reply.status(503).send(report);
  }

  return reply.send(report);
}

/**
 * Request Context verification handler.
 * Verifies that AsyncLocalStorage request context survives asynchronous execution boundary (e.g. after a setTimeout delay).
 */
export async function handleContextVerification(
  request: FastifyRequest,
  reply: FastifyReply,
) {
  const initialRequestId = RequestContext.requestId;
  const initialTraceId = RequestContext.traceId;

  // Perform an async execution boundary transition (50ms delay)
  await new Promise((resolve) => setTimeout(resolve, 50));

  const postAsyncRequestId = RequestContext.requestId;
  const postAsyncTraceId = RequestContext.traceId;

  const survives =
    initialRequestId !== undefined &&
    initialRequestId === postAsyncRequestId &&
    initialTraceId !== undefined &&
    initialTraceId === postAsyncTraceId;

  return reply.send({
    status: survives ? "OK" : "ERROR",
    survives,
    initial: { requestId: initialRequestId, traceId: initialTraceId },
    postAsync: { requestId: postAsyncRequestId, traceId: postAsyncTraceId },
  });
}
