import argon2 from 'argon2';
import { ARGON2_PARAMS } from '../modules/auth/constants.js';

/**
 * Hash password string using Argon2id with recommended RFC 9106 security parameters.
 */
export async function hashPassword(password: string): Promise<string> {
  return argon2.hash(password, {
    type: argon2.argon2id,
    memoryCost: ARGON2_PARAMS.memoryCost,
    timeCost: ARGON2_PARAMS.timeCost,
    parallelism: ARGON2_PARAMS.parallelism,
  });
}

/**
 * Verify cleartext password matches Argon2id hash.
 * Catches all internal errors and returns false safely.
 */
export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  try {
    return await argon2.verify(hash, password);
  } catch {
    return false;
  }
}
