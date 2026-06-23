import { createCipheriv, createDecipheriv, randomBytes } from 'crypto';

/**
 * AES-256-GCM credential encryption.
 *
 * Stored format: `base64(iv):base64(authTag):base64(ciphertext)`.
 * GCM gives us authenticated encryption — tampering with the ciphertext (or a
 * wrong key) fails loudly on decrypt rather than returning garbage.
 */

const ALGORITHM = 'aes-256-gcm';
const IV_LENGTH = 12; // 96-bit nonce, the recommended size for GCM
const KEY_LENGTH = 32; // AES-256 requires a 32-byte key

/**
 * Reads and validates the 32-byte key from ENCRYPTION_KEY. Validating on every
 * use (rather than at import) means a misconfigured key throws a clear error at
 * the call site instead of crashing the process on startup.
 */
function getKey(): Buffer {
  const raw = process.env.ENCRYPTION_KEY;
  if (!raw) {
    throw new Error('ENCRYPTION_KEY is not set; cannot encrypt/decrypt credentials.');
  }
  const key = Buffer.from(raw, 'utf8');
  if (key.length !== KEY_LENGTH) {
    throw new Error(
      `ENCRYPTION_KEY must be exactly ${KEY_LENGTH} bytes (got ${key.length} bytes).`,
    );
  }
  return key;
}

/**
 * Encrypts a UTF-8 string with AES-256-GCM. A fresh random IV is generated per
 * call, so encrypting the same plaintext twice yields different ciphertext.
 */
export function encrypt(plaintext: string): string {
  const iv = randomBytes(IV_LENGTH);
  const cipher = createCipheriv(ALGORITHM, getKey(), iv);
  const encrypted = Buffer.concat([cipher.update(plaintext, 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return [iv.toString('base64'), tag.toString('base64'), encrypted.toString('base64')].join(':');
}

/**
 * Decrypts a string produced by {@link encrypt}. Throws if the format is
 * malformed or the authentication tag does not verify (tampered data / wrong key).
 */
export function decrypt(ciphertext: string): string {
  const parts = ciphertext.split(':');
  if (parts.length !== 3) {
    throw new Error('Invalid ciphertext format; expected "iv:tag:data".');
  }
  const [ivB64, tagB64, encB64] = parts;
  const iv = Buffer.from(ivB64, 'base64');
  const tag = Buffer.from(tagB64, 'base64');
  const encrypted = Buffer.from(encB64, 'base64');
  const decipher = createDecipheriv(ALGORITHM, getKey(), iv);
  decipher.setAuthTag(tag);
  return Buffer.concat([decipher.update(encrypted), decipher.final()]).toString('utf8');
}

/** Encrypts an arbitrary JSON-serializable value (e.g. a credential payload). */
export function encryptJson(value: unknown): string {
  return encrypt(JSON.stringify(value));
}

/** Decrypts and parses a value previously stored with {@link encryptJson}. */
export function decryptJson<T = unknown>(ciphertext: string): T {
  return JSON.parse(decrypt(ciphertext)) as T;
}
