import crypto from 'node:crypto';
import { getDatabase, users, sessions, eq, and } from '@career-copilot/database';
import type { User } from '@career-copilot/database';
import { hashPassword, verifyPassword } from '../../utils/crypto.js';
import { generateAccessToken, generateRefreshToken } from '../../utils/jwt.js';
import { getKeyProvider } from '../../utils/keys.js';
import { 
  MAX_LOGIN_ATTEMPTS, 
  LOCKOUT_DURATION_MS,
  ACCESS_TOKEN_EXPIRY_MS,
  REFRESH_TOKEN_EXPIRY_MS
} from './constants.js';
import type { RegisterInput, LoginInput } from './schema.js';
import type { SessionMetadata } from './types.js';
import { ValidationError, ConflictError, UnauthorizedError } from '../../shared/errors/types.js';

export interface AuthResult {
  accessToken: string;
  refreshToken: string;
  user: Omit<User, 'passwordHash'>;
}

/**
 * Creates SHA-256 hash representation of a token for secure database storage.
 */
export function hashToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex');
}

/**
 * Authentication and Session Management Service.
 * Implements password verification, progressive account lockout rules, and token lineage management.
 */
export class AuthService {
  private static dbInstance: any = null;

  /**
   * Inject database mock instance for testing.
   */
  public static setDb(db: any): void {
    this.dbInstance = db;
  }

  private static getDb() {
    return this.dbInstance || getDatabase();
  }

  /**
   * Registers a new candidate user, automatically logging them in.
   */
  public static async register(
    input: RegisterInput,
    meta: SessionMetadata
  ): Promise<AuthResult> {
    const db = this.getDb();

    // Check if email already registered
    const [existing] = await db
      .select()
      .from(users)
      .where(eq(users.email, input.email))
      .limit(1);

    if (existing) {
      throw new ConflictError('A user with this email address already exists.');
    }

    // Hash user credentials
    const passwordHash = await hashPassword(input.password);

    // Create user record in transaction
    const [newUser] = await db
      .insert(users)
      .values({
        email: input.email,
        passwordHash,
        name: input.name || null,
        loginAttempts: 0,
        tokenVersion: 1,
      })
      .returning();

    // Create active session
    return this.createSession(newUser.id, newUser, meta);
  }

  /**
   * Authenticates a user login request, checking credentials and managing failed lockout counts.
   */
  public static async login(
    input: LoginInput,
    meta: SessionMetadata
  ): Promise<AuthResult> {
    const db = this.getDb();

    // Query candidate profile
    const [userRecord] = await db
      .select()
      .from(users)
      .where(eq(users.email, input.email))
      .limit(1);

    if (!userRecord) {
      // Use generic 401 response to defend against username harvesting
      throw new UnauthorizedError('Invalid email or password.');
    }

    // Check active progressive lockout state
    if (userRecord.lockoutUntil && userRecord.lockoutUntil > new Date()) {
      throw new UnauthorizedError('Account is temporarily locked. Please try again later.');
    }

    // Verify hashed credential match
    const isPasswordCorrect = await verifyPassword(input.password, userRecord.passwordHash);

    if (!isPasswordCorrect) {
      // Increment failed attempt boundaries
      const attempts = userRecord.loginAttempts + 1;
      const patch: Partial<typeof users.$inferInsert> = { loginAttempts: attempts };

      if (attempts >= MAX_LOGIN_ATTEMPTS) {
        patch.lockoutUntil = new Date(Date.now() + LOCKOUT_DURATION_MS);
      }

      await db
        .update(users)
        .set(patch)
        .where(eq(users.id, userRecord.id));

      throw new UnauthorizedError('Invalid email or password.');
    }

    // Reset lockout attempts on successful credentials match
    if (userRecord.loginAttempts > 0 || userRecord.lockoutUntil) {
      await db
        .update(users)
        .set({ loginAttempts: 0, lockoutUntil: null })
        .where(eq(users.id, userRecord.id));
    }

    return this.createSession(userRecord.id, userRecord, meta);
  }

  /**
   * Helper to create database session row and generate tokens.
   */
  private static async createSession(
    userId: string,
    userRecord: User,
    meta: SessionMetadata
  ): Promise<AuthResult> {
    const db = this.getDb();
    const keys = getKeyProvider();
    
    const sessionId = crypto.randomUUID();
    const familyId = crypto.randomUUID();
    
    const expiresAt = new Date(Date.now() + REFRESH_TOKEN_EXPIRY_MS);

    // Generate tokens
    const accessToken = generateAccessToken(
      userId,
      userRecord.email,
      'free', // Default tier
      [],     // Default feature flags
      userRecord.tokenVersion,
      keys.getPrivateKey(),
      Math.floor(ACCESS_TOKEN_EXPIRY_MS / 1000)
    );

    const refreshToken = generateRefreshToken(
      userId,
      sessionId,
      familyId,
      userRecord.tokenVersion,
      keys.getPrivateKey(),
      Math.floor(REFRESH_TOKEN_EXPIRY_MS / 1000)
    );

    const tokenHash = hashToken(refreshToken);

    // Write session record to db
    await db.insert(sessions).values({
      id: sessionId,
      userId,
      familyId,
      tokenHash,
      deviceName: meta.deviceName || null,
      browser: meta.browser || null,
      operatingSystem: meta.operatingSystem || null,
      createdIp: meta.ipAddress || null,
      lastSeenIp: meta.ipAddress || null,
      expiresAt,
      lastUsedAt: new Date(),
    });

    const { passwordHash: _, ...safeUser } = userRecord;

    return {
      accessToken,
      refreshToken,
      user: safeUser,
    };
  }
}
