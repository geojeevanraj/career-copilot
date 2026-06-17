/**
 * Global application constants.
 * Prevents magic numbers/strings throughout the bootstrap and server lifecycle.
 */

/** Default port for HTTP listener. */
export const DEFAULT_PORT = 3001;

/** Default host for binding the HTTP server. */
export const DEFAULT_HOST = "0.0.0.0";

/** Graceful shutdown duration limit in milliseconds (10 seconds). */
export const SHUTDOWN_TIMEOUT_MS = 10_000;

/** Default HTTP request payload body limit in bytes (1MB). */
export const BODY_LIMIT_BYTES = 1_048_576;

/** Default application environment fallback. */
export const DEFAULT_NODE_ENV = "development";
