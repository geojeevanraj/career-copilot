import fp from "fastify-plugin";
import type { FastifyPluginAsync } from "fastify";
import { performance } from "node:perf_hooks";
import { RequestContext, type RequestContextStore } from "../shared/context.js";

/**
 * Request Context and Lifecycle Hook Plugin.
 * Establishes an AsyncLocalStorage boundaries for requests, captures telemetry,
 * tracks correlation IDs, and formats structured metrics on response.
 */
const requestContextPlugin: FastifyPluginAsync = fp(async (fastify) => {
  // onRequest hook: Initialize Context, create child logger, log incoming request
  fastify.addHook("onRequest", (request, reply, done) => {
    const requestId = request.id;
    const traceId = (request.headers["x-trace-id"] ||
      request.headers["x-correlation-id"] ||
      requestId) as string;

    // Stamp correlation headers in response
    reply.header("x-trace-id", traceId);
    reply.header("x-request-id", requestId);

    // Create a request-scoped logger that includes trace identifiers
    const requestLogger = request.log.child({ requestId, traceId });
    request.log = requestLogger;

    const store: RequestContextStore = {
      requestId,
      traceId,
      logger: requestLogger,
      requestStart: performance.now(),
      configuration: fastify.config,
    };

    // Store on request for direct reference across async ticks
    request.contextStore = store;

    // Run subsequent hooks/routing in AsyncLocalStorage context
    RequestContext.run(store, () => {
      store.logger.info(
        {
          method: request.method,
          url: request.url,
          ip: request.ip,
          userAgent: request.headers["user-agent"],
        },
        `Incoming request: ${request.method} ${request.url}`
      );
      done();
    });
  });

  // preValidation hook: Re-enter context if needed and log
  fastify.addHook("preValidation", (request, reply, done) => {
    const store = request.contextStore;
    if (store) {
      RequestContext.run(store, () => {
        store.logger.debug(
          {
            method: request.method,
            url: request.url,
          },
          "Lifecycle hook: preValidation"
        );
        done();
      });
    } else {
      done();
    }
  });

  // preHandler hook: Re-enter context if needed and log
  fastify.addHook("preHandler", (request, reply, done) => {
    const store = request.contextStore;
    if (store) {
      RequestContext.run(store, () => {
        store.logger.debug(
          {
            method: request.method,
            url: request.url,
          },
          "Lifecycle hook: preHandler"
        );
        done();
      });
    } else {
      done();
    }
  });

  // onError hook: Log exception detail linked to correlation IDs within context
  fastify.addHook("onError", (request, reply, error, done) => {
    const store = request.contextStore;
    if (store) {
      RequestContext.run(store, () => {
        store.logger.error(
          {
            err: {
              message: error.message,
              stack: error.stack,
              name: error.name,
            },
            statusCode: reply.statusCode,
          },
          `Lifecycle hook: onError - Error encountered: ${error.message}`
        );
        done();
      });
    } else {
      done();
    }
  });

  // onResponse hook: Response logging & structured metrics collection
  fastify.addHook("onResponse", (request, reply, done) => {
    const store = request.contextStore;
    if (store) {
      RequestContext.run(store, () => {
        const durationMs = performance.now() - store.requestStart;
        const route =
          request.routeOptions?.url ||
          request.routerPath ||
          request.url ||
          "unknown";

        // Structured metrics format (not exported yet, structured for log ingestion/monitoring)
        const metrics = {
          durationMs,
          statusCode: reply.statusCode,
          method: request.method,
          route,
          requestId: store.requestId,
          traceId: store.traceId,
          timestamp: new Date().toISOString(),
        };

        store.logger.info(
          {
            metrics,
            statusCode: reply.statusCode,
            responseTime: durationMs,
          },
          `Response sent: ${request.method} ${request.url} - Status ${
            reply.statusCode
          } in ${durationMs.toFixed(2)}ms`
        );
        done();
      });
    } else {
      done();
    }
  });
});

export default requestContextPlugin;
export { requestContextPlugin };
