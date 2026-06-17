/**
 * Authentication Module Constants.
 * Centralizes security durations, limits, and hash parameters.
 */

/** Maximum consecutive failed password verification attempts before account lockout. */
export const MAX_LOGIN_ATTEMPTS = 5;

/** Lockout threshold duration in milliseconds (15 minutes). */
export const LOCKOUT_DURATION_MS = 15 * 60 * 1000;

/** Access Token validity lifespan (15 minutes). */
export const ACCESS_TOKEN_EXPIRY = '15m';

/** Access Token validity lifespan in milliseconds (15 minutes). */
export const ACCESS_TOKEN_EXPIRY_MS = 15 * 60 * 1000;

/** Refresh Token validity lifespan (7 days). */
export const REFRESH_TOKEN_EXPIRY = '7d';

/** Refresh Token validity lifespan in milliseconds (7 days). */
export const REFRESH_TOKEN_EXPIRY_MS = 7 * 24 * 60 * 60 * 1000;

/** Secure Cookie Names */
export const COOKIE_ACCESS_TOKEN = '__Host-access_token';
export const COOKIE_REFRESH_TOKEN = '__Host-refresh_token';

/**
 * Argon2id Hashing Parameters.
 * Configured according to RFC 9106 recommended profiles.
 */
export const ARGON2_PARAMS = {
  memoryCost: 65536, // 64 MB
  timeCost: 3,       // 3 iterations
  parallelism: 4,    // 4 parallel threads
} as const;
