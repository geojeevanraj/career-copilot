import {
  AppError,
  ValidationError,
  ConflictError,
  DatabaseError,
} from "./types.js";

/**
 * Translates arbitrary execution exceptions (Zod errors, database driver exceptions, HTTP errors)
 * into normalized operational AppError wrappers.
 */
export function translateError(error: unknown): AppError {
  // If the error is already a typed AppError, bypass translation
  if (error instanceof AppError) {
    return error;
  }

  const isObject = error !== null && typeof error === "object";
  const err = isObject ? (error as Record<string, unknown>) : null;

  // 1. Zod schema errors (parsed by Zod engine)
  if (err && err.name === "ZodError" && Array.isArray(err.issues)) {
    const issues = err.issues as {
      path: (string | number)[];
      message: string;
    }[];
    const details = issues.map((issue) => ({
      field: issue.path.join("."),
      message: issue.message,
    }));
    return new ValidationError("Invalid input payload", details);
  }

  // 2. Fastify request query/body schema validation errors
  if (err && Array.isArray(err.validation)) {
    const validation = err.validation as {
      params?: { missingProperty?: string };
      instancePath: string;
      message: string;
    }[];
    const details = validation.map((vErr) => ({
      field:
        vErr.params?.missingProperty ||
        vErr.instancePath.replace(/^\//, "") ||
        "field",
      message: vErr.message,
    }));
    const message =
      typeof err.message === "string" ? err.message : "Validation failed";
    return new ValidationError(message, details);
  }

  // 3. PostgreSQL backend database errors (mapped from raw client drivers)
  if (err && typeof err.code === "string") {
    const code = err.code;
    const detail = typeof err.detail === "string" ? err.detail : "";
    const column = typeof err.column === "string" ? err.column : "";
    const message = typeof err.message === "string" ? err.message : "";

    // 23505: Unique constraint violation (e.g. duplicate email)
    if (code === "23505") {
      const match = detail.match(/\((.*?)\)=\((.*?)\)/);
      const conflictMsg = match
        ? `Record with field '${match[1]}' equal to '${match[2]}' already exists.`
        : "Unique constraint conflict occurred.";
      return new ConflictError(conflictMsg);
    }

    // 23503: Foreign key constraint violation (e.g. reference user does not exist)
    if (code === "23503") {
      return new ValidationError(
        "Referenced record does not exist: Foreign key constraint validation failed.",
      );
    }

    // 23502: Not-null constraint violation
    if (code === "23502") {
      return new ValidationError(`Field '${column}' cannot be empty/null.`);
    }

    // Class 23 — Relational integrity constraint violations general pings
    if (code.startsWith("23")) {
      return new ValidationError(
        message || "Database constraint violation occurred.",
      );
    }

    // Class 08 — Connection exceptions, connection pings timeout, or bad ports
    if (code.startsWith("08") || code === "ECONNREFUSED") {
      return new DatabaseError(
        "Database server is currently offline or unreachable.",
      );
    }
  }

  // 4. Default Unknown exceptions mapping
  const defaultMessage =
    error instanceof Error
      ? error.message
      : "An unexpected server error occurred";
  return new AppError(defaultMessage, 500, "INTERNAL_SERVER_ERROR");
}
