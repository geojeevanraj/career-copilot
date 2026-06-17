import fp from "fastify-plugin";
import type { FastifyPluginAsync } from "fastify";
import {
  globalErrorHandler,
  notFoundHandler,
} from "../shared/errors/handler.js";

/**
 * Error Handler registration plugin.
 * Maps global exception hooks and unmatched routing intercepts.
 */
const errorHandlerPlugin: FastifyPluginAsync = fp(async (fastify) => {
  fastify.setErrorHandler(globalErrorHandler);
  fastify.setNotFoundHandler(notFoundHandler);

  fastify.log.debug(
    "ErrorHandler Plugin: Global error handlers successfully configured.",
  );
});

export default errorHandlerPlugin;
