import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

/**
 * Key Provider interface defining access to RSA public and private keys.
 */
export interface KeyProvider {
  getPrivateKey(): string;
  getPublicKey(): string;
}

/**
 * Validate that the given PEM string is a cryptographically valid RSA Private Key.
 */
export function validatePrivateKey(pem: string): boolean {
  try {
    crypto.createPrivateKey(pem);
    return true;
  } catch {
    return false;
  }
}

/**
 * Validate that the given PEM string is a cryptographically valid RSA Public Key.
 */
export function validatePublicKey(pem: string): boolean {
  try {
    crypto.createPublicKey(pem);
    return true;
  } catch {
    return false;
  }
}

/**
 * Production environment Key Provider.
 * Loads PEM keys directly from environment variables.
 */
export class EnvKeyProvider implements KeyProvider {
  private readonly privateKey: string;
  private readonly publicKey: string;

  constructor() {
    const rawPrivate = process.env.JWT_PRIVATE_KEY;
    const rawPublic = process.env.JWT_PUBLIC_KEY;

    if (!rawPrivate || !rawPublic) {
      throw new Error('Production Key Error: Missing environment variables JWT_PRIVATE_KEY or JWT_PUBLIC_KEY.');
    }

    const formatKey = (key: string) => key.replace(/\\n/g, '\n');

    this.privateKey = formatKey(rawPrivate);
    this.publicKey = formatKey(rawPublic);

    if (!validatePrivateKey(this.privateKey)) {
      throw new Error('Production Key Error: JWT_PRIVATE_KEY is not a valid PEM private key.');
    }

    if (!validatePublicKey(this.publicKey)) {
      throw new Error('Production Key Error: JWT_PUBLIC_KEY is not a valid PEM public key.');
    }
  }

  getPrivateKey(): string {
    return this.privateKey;
  }

  getPublicKey(): string {
    return this.publicKey;
  }
}

/**
 * Helper to locate the keys directory by searching up the working directory tree.
 */
function findKeysDir(): string {
  const defaultDir = 'keys';
  const rootsToTry = [
    process.cwd(),
    path.join(process.cwd(), '..'),
    path.join(process.cwd(), '../..')
  ];

  for (const root of rootsToTry) {
    const targetDir = path.resolve(root, defaultDir);
    if (fs.existsSync(targetDir) && fs.statSync(targetDir).isDirectory()) {
      return targetDir;
    }
  }

  return path.resolve(process.cwd(), defaultDir);
}

/**
 * Development environment Key Provider.
 * Loads keys from files on disk inside the /keys folder.
 */
export class FileKeyProvider implements KeyProvider {
  private readonly privateKey: string;
  private readonly publicKey: string;

  constructor(keysDir?: string) {
    const dir = keysDir || findKeysDir();
    const privateKeyPath = path.resolve(dir, 'private.pem');
    const publicKeyPath = path.resolve(dir, 'public.pem');

    if (!fs.existsSync(privateKeyPath)) {
      throw new Error(`Development Key Error: File private.pem not found at ${privateKeyPath}. Please run pnpm generate:keys.`);
    }

    if (!fs.existsSync(publicKeyPath)) {
      throw new Error(`Development Key Error: File public.pem not found at ${publicKeyPath}. Please run pnpm generate:keys.`);
    }

    this.privateKey = fs.readFileSync(privateKeyPath, 'utf8');
    this.publicKey = fs.readFileSync(publicKeyPath, 'utf8');

    if (!validatePrivateKey(this.privateKey)) {
      throw new Error(`Development Key Error: Key file private.pem at ${privateKeyPath} is not valid PEM.`);
    }

    if (!validatePublicKey(this.publicKey)) {
      throw new Error(`Development Key Error: Key file public.pem at ${publicKeyPath} is not valid PEM.`);
    }
  }

  getPrivateKey(): string {
    return this.privateKey;
  }

  getPublicKey(): string {
    return this.publicKey;
  }
}

let activeKeyProvider: KeyProvider | null = null;

/**
 * Initialize key provider selection based on environment profile settings.
 * Fails fast and throws errors if keys are invalid or missing.
 */
export function initializeKeys(nodeEnv: string, keysDir?: string): KeyProvider {
  if (activeKeyProvider) {
    return activeKeyProvider;
  }

  if (nodeEnv === 'production') {
    activeKeyProvider = new EnvKeyProvider();
  } else {
    activeKeyProvider = new FileKeyProvider(keysDir);
  }

  return activeKeyProvider;
}

/**
 * Returns the currently active initialized KeyProvider instance.
 */
export function getKeyProvider(): KeyProvider {
  if (!activeKeyProvider) {
    throw new Error('KeyProvider Error: Key provider has not been initialized. Call initializeKeys() first.');
  }
  return activeKeyProvider;
}
