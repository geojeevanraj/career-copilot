import { test } from 'node:test';
import assert from 'node:assert';
import { hashPassword, verifyPassword } from './crypto.js';

test('Argon2id Cryptography Layer', async (t) => {
  await t.test('should hash password and successfully verify correct password', async () => {
    const password = 'SuperSecurePassword123!';
    const hash = await hashPassword(password);
    
    assert.ok(hash.startsWith('$argon2id$'), 'Hash should start with the Argon2id identifier');
    
    const isCorrect = await verifyPassword(password, hash);
    assert.strictEqual(isCorrect, true, 'Verification should return true for correct password');
  });

  await t.test('should reject incorrect password', async () => {
    const password = 'MySecretPassword!';
    const wrongPassword = 'NotMySecretPassword!';
    const hash = await hashPassword(password);
    
    const isCorrect = await verifyPassword(wrongPassword, hash);
    assert.strictEqual(isCorrect, false, 'Verification should return false for incorrect password');
  });

  await t.test('should return false for malformed hash comparison', async () => {
    const isCorrect = await verifyPassword('password', 'malformed_hash');
    assert.strictEqual(isCorrect, false, 'Should handle comparison exceptions gracefully');
  });
});
