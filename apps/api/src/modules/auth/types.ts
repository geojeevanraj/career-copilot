/**
 * Access Token Payload Structure.
 * Extracted from decoded JWT to populate Request Context.
 */
export interface AccessTokenPayload {
  userId: string;
  email: string;
  tier: 'free' | 'pro' | 'enterprise';
  featureFlags: string[];
  tokenVersion: number;
  organizationId?: string; // Tenant boundary placeholder
}

/**
 * Refresh Token Payload Structure.
 * Extracted from decoded JWT to identify and rotate sessions.
 */
export interface RefreshTokenPayload {
  userId: string;
  sessionId: string;
  familyId: string;
  tokenVersion: number;
}

/**
 * Session Client Metadata.
 * Captured from user agent and IP headers to track devices.
 */
export interface SessionMetadata {
  deviceName?: string;
  browser?: string;
  operatingSystem?: string;
  ipAddress?: string;
}
