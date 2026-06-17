import { AsyncLocalStorage } from "node:async_hooks";
import type { FastifyBaseLogger } from "fastify";
import type { EnvConfig } from "../config/env.js";

/**
 * Storage structure for the unified request context.
 */
export interface RequestContextStore {
  requestId: string;
  traceId: string;
  logger: FastifyBaseLogger;
  requestStart: number;
  configuration: EnvConfig;
}

declare module "fastify" {
  interface FastifyRequest {
    contextStore?: RequestContextStore;
  }
}

/**
 * RequestContext Class.
 * Provides thread-safe access to request-scoped metadata (requestId, traceId,
 * logger, requestStart, configuration) via Node.js AsyncLocalStorage.
 */
export class RequestContext {
  private static readonly storage = new AsyncLocalStorage<RequestContextStore>();

  /**
   * Runs the given callback within the AsyncLocalStorage store context.
   */
  public static run<T>(store: RequestContextStore, callback: () => T): T {
    return this.storage.run(store, callback);
  }

  /**
   * Returns the current request context store, or undefined if called outside
   * of an active request execution context.
   */
  public static current(): RequestContextStore | undefined {
    return this.storage.getStore();
  }

  /**
   * Retrieves the current Request ID.
   */
  public static get requestId(): string | undefined {
    return this.current()?.requestId;
  }

  /**
   * Retrieves the current Trace ID.
   */
  public static get traceId(): string | undefined {
    return this.current()?.traceId;
  }

  /**
   * Retrieves the request-scoped Logger instance.
   */
  public static get logger(): FastifyBaseLogger | undefined {
    return this.current()?.logger;
  }

  /**
   * Retrieves the request start timestamp (milliseconds epoch).
   */
  public static get requestStart(): number | undefined {
    return this.current()?.requestStart;
  }

  /**
   * Retrieves the current environment configuration.
   */
  public static get configuration(): EnvConfig | undefined {
    return this.current()?.configuration;
  }
}
