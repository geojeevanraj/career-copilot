import crypto from 'node:crypto';
import type { AccessTokenPayload, RefreshTokenPayload } from '../modules/auth/types.js';

/**
 * Encodes a string or buffer into Base64URL format.
 */
function base64urlEncode(str: string | Buffer): string {
  const buf = typeof str === 'string' ? Buffer.from(str) : str;
  return buf.toString('base64url');
}

/**
 * Decodes a Base64URL string back into standard UTF-8 string format.
 */
function base64urlDecode(str: string): string {
  return Buffer.from(str, 'base64url').toString('utf8');
}

/**
 * Signs a payload using RS256 algorithm with Node.js native crypto.
 * Returns the complete JWS formatted string: `header.payload.signature`.
 */
export function signJwt(
  payload: Record<string, unknown>,
  privateKey: string,
  expiresInSeconds: number
): string {
  const header = { alg: 'RS256', typ: 'JWT' };
  const iat = Math.floor(Date.now() / 1000);
  const exp = iat + expiresInSeconds;

  const fullPayload = { ...payload, iat, exp };

  const encodedHeader = base64urlEncode(JSON.stringify(header));
  const encodedPayload = base64urlEncode(JSON.stringify(fullPayload));
  const tokenInput = `${encodedHeader}.${encodedPayload}`;

  const signature = crypto.sign('sha256', Buffer.from(tokenInput), privateKey);
  const encodedSignature = base64urlEncode(signature);

  return `${tokenInput}.${encodedSignature}`;
}

/**
 * Verifies the signature of an RS256 token and checks exp validity.
 * Returns the decoded payload if valid, otherwise throws an error.
 */
export function verifyJwt<T = Record<string, unknown>>(token: string, publicKey: string): T {
  const parts = token.split('.');
  if (parts.length !== 3) {
    throw new Error('Invalid JWT format: Token must have 3 segments.');
  }

  const [encodedHeader, encodedPayload, encodedSignature] = parts;
  const tokenInput = `${encodedHeader}.${encodedPayload}`;

  const signature = Buffer.from(encodedSignature, 'base64url');
  const verified = crypto.verify('sha256', Buffer.from(tokenInput), publicKey, signature);

  if (!verified) {
    throw new Error('Invalid JWT signature: Verification failed.');
  }

  const payload = JSON.parse(base64urlDecode(encodedPayload)) as T & { exp?: number };
  const now = Math.floor(Date.now() / 1000);

  if (payload.exp !== undefined && payload.exp < now) {
    throw new Error('Invalid JWT: Token has expired.');
  }

  return payload;
}

/**
 * Decodes a token payload synchronously without performing signature verification checks.
 */
export function decodeJwt<T = Record<string, unknown>>(token: string): T {
  const parts = token.split('.');
  if (parts.length < 2) {
    throw new Error('Invalid JWT format: Missing payload segment.');
  }
  return JSON.parse(base64urlDecode(parts[1])) as T;
}

/**
 * Generate Access Token.
 */
export function generateAccessToken(
  userId: string,
  email: string,
  tier: 'free' | 'pro' | 'enterprise',
  featureFlags: string[],
  tokenVersion: number,
  privateKey: string,
  expiresInSeconds: number
): string {
  const payload: AccessTokenPayload = {
    userId,
    email,
    tier,
    featureFlags,
    tokenVersion,
  };
  
  // Create payload formatted for subject identifier mapping
  const jwtPayload = {
    sub: userId,
    sessionId: '', // will be overwritten or mapped, but let's provide custom keys
    ...payload,
    type: 'access'
  };

  return signJwt(jwtPayload, privateKey, expiresInSeconds);
}

/**
 * Generate Refresh Token.
 */
export function generateRefreshToken(
  userId: string,
  sessionId: string,
  familyId: string,
  tokenVersion: number,
  privateKey: string,
  expiresInSeconds: number
): string {
  const payload: RefreshTokenPayload = {
    userId,
    sessionId,
    familyId,
    tokenVersion,
  };

  const jwtPayload = {
    sub: userId,
    sid: sessionId,
    fid: familyId,
    type: 'refresh'
  };

  return signJwt(jwtPayload, privateKey, expiresInSeconds);
}
