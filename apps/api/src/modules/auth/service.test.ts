import { test } from 'node:test';
import assert from 'node:assert';
import crypto from 'node:crypto';
import { users, sessions } from '@career-copilot/database';
import { AuthService } from './service.js';
import { hashPassword } from '../../utils/crypto.js';
import { initializeKeys } from '../../utils/keys.js';

test('AuthService Unit Tests (Mocked DB)', async (t) => {
  // Generate a valid RSA keypair to initialize the key provider
  const { privateKey, publicKey } = crypto.generateKeyPairSync('rsa', {
    modulusLength: 2048,
    publicKeyEncoding: { type: 'spki', format: 'pem' },
    privateKeyEncoding: { type: 'pkcs8', format: 'pem' }
  });

  // Load key provider
  const originalEnv = { ...process.env };
  process.env.JWT_PRIVATE_KEY = privateKey;
  process.env.JWT_PUBLIC_KEY = publicKey;
  initializeKeys('production');

  // Helper mock user
  const passwordHash = await hashPassword('SuperSecure123!');
  const mockUser = {
    id: 'user_123_uuid',
    email: 'candidate@test.com',
    passwordHash,
    name: 'Test Candidate',
    loginAttempts: 0,
    lockoutUntil: null,
    tokenVersion: 1,
    createdAt: new Date(),
    updatedAt: new Date()
  };

  await t.test('should register a new user successfully', async () => {
    let insertedUser = false;
    let insertedSession = false;

    const mockDb = {
      select: () => ({
        from: () => ({
          where: () => ({
            limit: () => [] // Returns no existing user
          })
        })
      }),
      insert: (table: any) => {
        if (table === users) {
          return {
            values: () => ({
              returning: () => {
                insertedUser = true;
                return [mockUser];
              }
            })
          };
        }
        if (table === sessions) {
          return {
            values: () => {
              insertedSession = true;
              return Promise.resolve();
            }
          };
        }
      }
    };

    AuthService.setDb(mockDb);

    const result = await AuthService.register(
      { email: 'candidate@test.com', password: 'SuperSecure123!', name: 'Test Candidate' },
      { ipAddress: '127.0.0.1', browser: 'Firefox', operatingSystem: 'Windows' }
    );

    assert.ok(result.accessToken, 'Should return access token');
    assert.ok(result.refreshToken, 'Should return refresh token');
    assert.strictEqual(result.user.email, 'candidate@test.com');
    assert.strictEqual(insertedUser, true, 'User record should be inserted in DB');
    assert.strictEqual(insertedSession, true, 'Session record should be inserted in DB');
  });

  await t.test('should reject registration if email is already taken', async () => {
    const mockDb = {
      select: () => ({
        from: () => ({
          where: () => ({
            limit: () => [mockUser] // User already exists
          })
        })
      })
    };

    AuthService.setDb(mockDb);

    await assert.rejects(
      async () => {
        await AuthService.register(
          { email: 'candidate@test.com', password: 'SuperSecure123!' },
          {}
        );
      },
      /already exists/,
      'Should throw ConflictError on duplicate email'
    );
  });

  await t.test('should login successfully with correct password', async () => {
    const mockDb = {
      select: () => ({
        from: () => ({
          where: () => ({
            limit: () => [mockUser] // Found user
          })
        })
      }),
      insert: () => ({
        values: () => Promise.resolve()
      }),
      update: () => ({
        set: () => ({
          where: () => Promise.resolve() // Mock update loginAttempts
        })
      })
    };

    AuthService.setDb(mockDb);

    const result = await AuthService.login(
      { email: 'candidate@test.com', password: 'SuperSecure123!' },
      {}
    );

    assert.ok(result.accessToken);
    assert.ok(result.refreshToken);
    assert.strictEqual(result.user.id, 'user_123_uuid');
  });

  await t.test('should reject login with incorrect password and increment attempts', async () => {
    let attemptsUpdated = false;
    let savedAttempts = 0;

    const mockDb = {
      select: () => ({
        from: () => ({
          where: () => ({
            limit: () => [mockUser]
          })
        })
      }),
      update: () => ({
        set: (fields: any) => {
          attemptsUpdated = true;
          savedAttempts = fields.loginAttempts;
          return {
            where: () => Promise.resolve()
          };
        }
      })
    };

    AuthService.setDb(mockDb);

    await assert.rejects(
      async () => {
        await AuthService.login(
          { email: 'candidate@test.com', password: 'IncorrectPassword!' },
          {}
        );
      },
      /Invalid email or password/,
      'Should throw UnauthorizedError'
    );

    assert.strictEqual(attemptsUpdated, true, 'User record attempts should be updated');
    assert.strictEqual(savedAttempts, 1, 'Login attempts count should increment to 1');
  });

  await t.test('should reject login if account is locked out', async () => {
    const lockedUser = {
      ...mockUser,
      lockoutUntil: new Date(Date.now() + 1000 * 60 * 15) // Locked for 15 mins
    };

    const mockDb = {
      select: () => ({
        from: () => ({
          where: () => ({
            limit: () => [lockedUser]
          })
        })
      })
    };

    AuthService.setDb(mockDb);

    await assert.rejects(
      async () => {
        await AuthService.login(
          { email: 'candidate@test.com', password: 'SuperSecure123!' },
          {}
        );
      },
      /Account is temporarily locked/,
      'Should deny access due to active lockout status'
    );
  });

  // Restore DB instance after tests
  AuthService.setDb(null);
  process.env = originalEnv;
});
