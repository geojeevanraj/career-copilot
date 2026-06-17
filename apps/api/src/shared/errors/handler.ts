import type { FastifyError, FastifyReply, FastifyRequest } from "fastify";
import { translateError } from "./translator.js";

/**
 * Global HTTP Error Interceptor.
 * Normalizes all exceptions into standard response envelopes, redacting details in production.
 */
export function globalErrorHandler(
  error: FastifyError,
  request: FastifyRequest,
  reply: FastifyReply,
) {
  const translated = translateError(error);
  const isProduction = request.server.config.NODE_ENV === "production";

  // Log 5xx errors as fatal/error, operational 4xx errors as warnings
  if (translated.statusCode >= 500) {
    request.log.error(
      { err: error },
      `Internal Server Error: ${error.message}`,
    );
  } else {
    request.log.warn(
      { err: error.message },
      `Operational Error: ${error.message}`,
    );
  }

  // Unified Error payload envelope
  const errorPayload: Record<string, unknown> = {
    code: translated.code,
    message:
      translated.statusCode >= 500 && isProduction
        ? "An unexpected error occurred. Please try again later."
        : translated.message,
    requestId: request.id,
  };

  // Attach details array if present (e.g. Zod validation issues list)
  if (translated.details) {
    errorPayload.details = translated.details;
  }

  // Expose stack trace only in non-production environments
  if (!isProduction && error.stack) {
    errorPayload.stack = error.stack;
  }

  return reply.status(translated.statusCode).send({
    success: false,
    error: errorPayload,
  });
}

/**
 * 404 Route Not Found interceptor.
 */
export function notFoundHandler(request: FastifyRequest, reply: FastifyReply) {
  return reply.status(404).send({
    success: false,
    error: {
      code: "NOT_FOUND",
      message: `Route ${request.method} ${request.url} not found`,
      requestId: request.id,
    },
  });
}
