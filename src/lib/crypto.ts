import crypto from 'crypto';

const ALGORITHM = 'aes-256-gcm';
const IV_LENGTH = 16;
const TAG_LENGTH = 16;

function getKey(): Buffer {
  const key = process.env.MAIL_ENCRYPTION_KEY;
  if (!key) {
    // In development without a key, use a deterministic fallback (NOT for production)
    if (process.env.NODE_ENV === 'development') {
      return crypto.scryptSync('dev-fallback-key-do-not-use-in-prod', 'salt', 32);
    }
    throw new Error('MAIL_ENCRYPTION_KEY environment variable is not set');
  }
  // Accept a 64-char hex string (32 bytes)
  if (key.length === 64) return Buffer.from(key, 'hex');
  // Accept a 32-char string
  return Buffer.from(key.padEnd(32, '0').slice(0, 32));
}

/**
 * Encrypts a plaintext string using AES-256-GCM.
 * Returns a base64-encoded string: iv:tag:ciphertext
 */
export function encrypt(plaintext: string): string {
  const iv = crypto.randomBytes(IV_LENGTH);
  const key = getKey();
  const cipher = crypto.createCipheriv(ALGORITHM, key, iv);
  const encrypted = Buffer.concat([cipher.update(plaintext, 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  // Pack as base64: iv|tag|ciphertext
  const packed = Buffer.concat([iv, tag, encrypted]);
  return packed.toString('base64');
}

/**
 * Decrypts a base64-encoded iv:tag:ciphertext string.
 */
export function decrypt(ciphertext: string): string {
  const packed = Buffer.from(ciphertext, 'base64');
  const iv = packed.subarray(0, IV_LENGTH);
  const tag = packed.subarray(IV_LENGTH, IV_LENGTH + TAG_LENGTH);
  const encrypted = packed.subarray(IV_LENGTH + TAG_LENGTH);
  const key = getKey();
  const decipher = crypto.createDecipheriv(ALGORITHM, key, iv);
  decipher.setAuthTag(tag);
  const decrypted = Buffer.concat([decipher.update(encrypted), decipher.final()]);
  return decrypted.toString('utf8');
}
