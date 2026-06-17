/**
 * @module client/errors
 *
 * Dedicated error classes for the database connection layer.
 *
 * Every error carries structured metadata (operation name, original
 * cause) so callers can make informed decisions without parsing
 * message strings.
 *
 * Hierarchy:
 *   DatabaseError (base)
 *   ├── DatabaseConnectionError
 *   └── DatabaseHealthCheckError
 */

// ---------------------------------------------------------------------------
// Base Error
// ---------------------------------------------------------------------------

/**
 * Base error class for all database-layer failures.
 *
 * Extends the built-in `Error` with a machine-readable `operation`
 * field and an optional `cause` reference to the original exception.
 */
export class DatabaseError extends Error {
  /** Machine-readable label for the operation that failed. */
  public readonly operation: string;

  /** Original error that triggered this failure, if any. */
  public override readonly cause?: Error;

  constructor(message: string, operation: string, cause?: Error) {
    super(message);
    this.name = 'DatabaseError';
    this.operation = operation;
    this.cause = cause;

    // Maintain correct prototype chain for instanceof checks
    Object.setPrototypeOf(this, new.target.prototype);
  }
}

// ---------------------------------------------------------------------------
// Connection Error
// ---------------------------------------------------------------------------

/**
 * Thrown when the PostgreSQL pool fails to establish a connection
 * or encounters a fatal error during pool initialisation.
 */
export class DatabaseConnectionError extends DatabaseError {
  constructor(message: string, cause?: Error) {
    super(message, 'connection', cause);
    this.name = 'DatabaseConnectionError';
  }
}

// ---------------------------------------------------------------------------
// Health-Check Error
// ---------------------------------------------------------------------------

/**
 * Thrown when a health-check probe fails to query the database
 * within the expected timeout or receives an unexpected response.
 */
export class DatabaseHealthCheckError extends DatabaseError {
  constructor(message: string, cause?: Error) {
    super(message, 'health_check', cause);
    this.name = 'DatabaseHealthCheckError';
  }
}
