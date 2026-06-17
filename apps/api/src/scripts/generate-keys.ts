import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

/**
 * Key Generation Script.
 * Generates valid RSA-2048 keypairs for local development signing verification,
 * saving them to the /keys folder.
 */
function generateKeys(): void {
  const keysDir = path.resolve(process.cwd(), 'keys');
  
  if (!fs.existsSync(keysDir)) {
    fs.mkdirSync(keysDir, { recursive: true });
    console.log(`Created keys directory at: ${keysDir}`);
  }

  const privateKeyPath = path.join(keysDir, 'private.pem');
  const publicKeyPath = path.join(keysDir, 'public.pem');

  console.log('Generating RSA-2048 key pair...');
  
  const { privateKey, publicKey } = crypto.generateKeyPairSync('rsa', {
    modulusLength: 2048,
    publicKeyEncoding: {
      type: 'spki',
      format: 'pem'
    },
    privateKeyEncoding: {
      type: 'pkcs8',
      format: 'pem'
    }
  });

  fs.writeFileSync(privateKeyPath, privateKey);
  fs.writeFileSync(publicKeyPath, publicKey);

  console.log(`✅ Private key written to: ${privateKeyPath}`);
  console.log(`✅ Public key written to: ${publicKeyPath}`);
}

generateKeys();
