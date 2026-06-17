import type { FastifyReply, FastifyRequest } from 'fastify';
import { AuthService } from './service.js';
import { RegisterSchema, LoginSchema } from './schema.js';
import { 
  COOKIE_ACCESS_TOKEN, 
  COOKIE_REFRESH_TOKEN,
  ACCESS_TOKEN_EXPIRY_MS,
  REFRESH_TOKEN_EXPIRY_MS 
} from './constants.js';
import type { SessionMetadata } from './types.js';

/**
 * Parses basic browser, OS, and client metadata from headers.
 */
export function parseSessionMetadata(request: FastifyRequest): SessionMetadata {
  const ua = request.headers['user-agent'] || '';
  const ipAddress = request.ip;

  let browser = 'Unknown Browser';
  if (ua.includes('Firefox/')) browser = 'Firefox';
  else if (ua.includes('Chrome/')) browser = 'Chrome';
  else if (ua.includes('Safari/') && !ua.includes('Chrome/')) browser = 'Safari';
  else if (ua.includes('Edge/')) browser = 'Edge';
  else if (ua.includes('MSIE') || ua.includes('Trident/')) browser = 'Internet Explorer';

  let operatingSystem = 'Unknown OS';
  if (ua.includes('Windows')) operatingSystem = 'Windows';
  else if (ua.includes('Macintosh') || ua.includes('Mac OS')) operatingSystem = 'macOS';
  else if (ua.includes('Linux')) operatingSystem = 'Linux';
  else if (ua.includes('Android')) operatingSystem = 'Android';
  else if (ua.includes('iPhone') || ua.includes('iPad')) operatingSystem = 'iOS';

  return {
    deviceName: ua ? ua.substring(0, 255) : 'Unknown Device',
    browser,
    operatingSystem,
    ipAddress,
  };
}

/**
 * Formats a secure cookie string manually.
 */
function serializeCookie(name: string, value: string, maxAgeMs: number): string {
  const expires = new Date(Date.now() + maxAgeMs).toUTCString();
  // Format matching Secure; HttpOnly; SameSite=Lax parameters
  return `${name}=${value}; Path=/; Max-Age=${Math.floor(maxAgeMs / 1000)}; HttpOnly; Secure; SameSite=Lax; Expires=${expires}`;
}

/**
 * Formats and attaches cookie headers to the Fastify response.
 */
function setAuthCookies(reply: FastifyReply, accessToken: string, refreshToken: string): void {
  const accessCookie = serializeCookie(COOKIE_ACCESS_TOKEN, accessToken, ACCESS_TOKEN_EXPIRY_MS);
  const refreshCookie = serializeCookie(COOKIE_REFRESH_TOKEN, refreshToken, REFRESH_TOKEN_EXPIRY_MS);
  
  reply.header('Set-Cookie', [accessCookie, refreshCookie]);
}

/**
 * Registration Handler.
 * Validates payloads, signs user registration, writes session, and sets secure cookies.
 */
export async function handleRegister(request: FastifyRequest, reply: FastifyReply) {
  const body = RegisterSchema.parse(request.body);
  const meta = parseSessionMetadata(request);

  const result = await AuthService.register(body, meta);

  setAuthCookies(reply, result.accessToken, result.refreshToken);

  return reply.status(201).send({
    success: true,
    user: result.user,
  });
}

/**
 * Login Handler.
 * Authenticates user, checks/increments lockout steps, sets cookies on success.
 */
export async function handleLogin(request: FastifyRequest, reply: FastifyReply) {
  const body = LoginSchema.parse(request.body);
  const meta = parseSessionMetadata(request);

  const result = await AuthService.login(body, meta);

  setAuthCookies(reply, result.accessToken, result.refreshToken);

  return reply.status(200).send({
    success: true,
    user: result.user,
  });
}
