import { test } from 'node:test';
import assert from 'node:assert';
import crypto from 'node:crypto';
import { 
  signJwt, 
  verifyJwt, 
  decodeJwt,
  generateAccessToken,
  generateRefreshToken
} from './jwt.js';

test('Asymmetric RS256 JWT Infrastructure', async (t) => {
  // Generate valid RSA keys for testing
  const { privateKey, publicKey } = crypto.generateKeyPairSync('rsa', {
    modulusLength: 2048,
    publicKeyEncoding: { type: 'spki', format: 'pem' },
    privateKeyEncoding: { type: 'pkcs8', format: 'pem' }
  });

  await t.test('should sign and verify valid payload', () => {
    const payload = { sub: 'user_123', role: 'candidate' };
    const token = signJwt(payload, privateKey, 60);

    const decoded = verifyJwt<{ sub: string; role: string; exp?: number }>(token, publicKey);
    assert.strictEqual(decoded.sub, 'user_123');
    assert.strictEqual(decoded.role, 'candidate');
    assert.ok(typeof decoded.exp === 'number');
  });

  await t.test('should decode payload without checking signature', () => {
    const payload = { sub: 'user_123', role: 'candidate' };
    const token = signJwt(payload, privateKey, 60);

    const decoded = decodeJwt<{ sub: string; role: string }>(token);
    assert.strictEqual(decoded.sub, 'user_123');
    assert.strictEqual(decoded.role, 'candidate');
  });

  await t.test('should fail verification if key does not match', () => {
    // Generate a different keypair
    const diffKeys = crypto.generateKeyPairSync('rsa', {
      modulusLength: 2048,
      publicKeyEncoding: { type: 'spki', format: 'pem' },
      privateKeyEncoding: { type: 'pkcs8', format: 'pem' }
    });

    const payload = { sub: 'user_123' };
    const token = signJwt(payload, privateKey, 60);

    assert.throws(
      () => verifyJwt(token, diffKeys.publicKey),
      /Verification failed/,
      'Should throw signature verification failure'
    );
  });

  await t.test('should reject expired tokens', () => {
    const payload = { sub: 'user_123' };
    // Sign token that expired 10 seconds ago
    const token = signJwt(payload, privateKey, -10);

    assert.throws(
      () => verifyJwt(token, publicKey),
      /Token has expired/,
      'Should throw validation error due to token expiry'
    );
  });

  await t.test('should correctly structure generateAccessToken', () => {
    const token = generateAccessToken(
      'user_123',
      'candidate@test.com',
      'free',
      ['beta'],
      1,
      privateKey,
      60
    );

    const decoded = verifyJwt<any>(token, publicKey);
    assert.strictEqual(decoded.sub, 'user_123');
    assert.strictEqual(decoded.userId, 'user_123');
    assert.strictEqual(decoded.email, 'candidate@test.com');
    assert.strictEqual(decoded.tier, 'free');
    assert.deepStrictEqual(decoded.featureFlags, ['beta']);
    assert.strictEqual(decoded.type, 'access');
  });

  await t.test('should correctly structure generateRefreshToken', () => {
    const token = generateRefreshToken(
      'user_123',
      'session_abc',
      'family_xyz',
      1,
      privateKey,
      300
    );

    const decoded = verifyJwt<any>(token, publicKey);
    assert.strictEqual(decoded.sub, 'user_123');
    assert.strictEqual(decoded.sid, 'session_abc');
    assert.strictEqual(decoded.fid, 'family_xyz');
    assert.strictEqual(decoded.type, 'refresh');
  });
});
