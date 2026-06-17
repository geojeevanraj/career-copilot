/**
 * Unified API Error Type Definitions.
 */

/**
 * Base custom error class for operational API faults.
 */
export class AppError extends Error {
  public readonly code: string;
  public readonly statusCode: number;
  public readonly details?: Record<string, unknown>[];

  constructor(
    message: string,
    statusCode = 500,
    code = "INTERNAL_SERVER_ERROR",
    details?: Record<string, unknown>[],
  ) {
    super(message);
    this.name = this.constructor.name;
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;

    // Capture the stack trace properly, omitting constructor boundaries
    Error.captureStackTrace(this, this.constructor);
  }
}

/**
 * HTTP 400 - Validation Faults.
 */
export class ValidationError extends AppError {
  constructor(message: string, details?: Record<string, unknown>[]) {
    super(message, 400, "VALIDATION_ERROR", details);
  }
}

/**
 * HTTP 404 - Missing Resources.
 */
export class NotFoundError extends AppError {
  constructor(message: string) {
    super(message, 404, "NOT_FOUND");
  }
}

/**
 * HTTP 409 - Relational Conflicts.
 */
export class ConflictError extends AppError {
  constructor(message: string) {
    super(message, 409, "CONFLICT");
  }
}

/**
 * HTTP 500 - Database Connectivity Failures.
 */
export class DatabaseError extends AppError {
  constructor(message: string) {
    super(message, 500, "DATABASE_ERROR");
  }
}

/**
 * HTTP 401 - Unauthorized Access.
 */
export class UnauthorizedError extends AppError {
  constructor(message: string) {
    super(message, 401, "UNAUTHORIZED");
  }
}
