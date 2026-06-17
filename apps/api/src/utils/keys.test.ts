import { test } from 'node:test';
import assert from 'node:assert';
import crypto from 'node:crypto';
import { 
  validatePrivateKey, 
  validatePublicKey, 
  EnvKeyProvider,
  initializeKeys 
} from './keys.js';

test('Key Management & PEM Validation', async (t) => {
  // Generate a temporary valid RSA keypair for validation testing
  const { privateKey, publicKey } = crypto.generateKeyPairSync('rsa', {
    modulusLength: 2048,
    publicKeyEncoding: { type: 'spki', format: 'pem' },
    privateKeyEncoding: { type: 'pkcs8', format: 'pem' }
  });

  await t.test('should validate correct RSA key structures', () => {
    assert.strictEqual(validatePrivateKey(privateKey), true, 'Valid private key should pass validation');
    assert.strictEqual(validatePublicKey(publicKey), true, 'Valid public key should pass validation');
  });

  await t.test('should reject malformed RSA key structures', () => {
    assert.strictEqual(validatePrivateKey('NOT_A_PEM_KEY'), false, 'Malformed private key should fail validation');
    assert.strictEqual(validatePublicKey('NOT_A_PEM_KEY'), false, 'Malformed public key should fail validation');
  });

  await t.test('should load correct keys from environment in production mode', () => {
    const originalEnv = { ...process.env };
    
    try {
      process.env.JWT_PRIVATE_KEY = privateKey;
      process.env.JWT_PUBLIC_KEY = publicKey;
      
      const provider = new EnvKeyProvider();
      assert.strictEqual(provider.getPrivateKey(), privateKey, 'Should return matching private key');
      assert.strictEqual(provider.getPublicKey(), publicKey, 'Should return matching public key');
    } finally {
      process.env = originalEnv;
    }
  });

  await t.test('should fail fast on missing environment key parameters in production mode', () => {
    const originalEnv = { ...process.env };
    
    try {
      delete process.env.JWT_PRIVATE_KEY;
      delete process.env.JWT_PUBLIC_KEY;
      
      assert.throws(
        () => new EnvKeyProvider(),
        /Missing environment variables/,
        'Should throw error indicating missing variables'
      );
    } finally {
      process.env = originalEnv;
    }
  });

  await t.test('should fail fast on malformed key configurations in production', () => {
    const originalEnv = { ...process.env };
    
    try {
      process.env.JWT_PRIVATE_KEY = 'MALFORMED_PRIVATE';
      process.env.JWT_PUBLIC_KEY = publicKey;
      
      assert.throws(
        () => new EnvKeyProvider(),
        /is not a valid PEM private key/,
        'Should throw error indicating invalid private key PEM'
      );
    } finally {
      process.env = originalEnv;
    }
  });
});
