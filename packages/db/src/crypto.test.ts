import { beforeAll, describe, expect, it } from '@jest/globals';
import { decrypt, decryptJson, encrypt, encryptJson } from './crypto';

const VALID_KEY = 'dev_encryption_key_0123456789abc'; // exactly 32 bytes

beforeAll(() => {
  process.env.ENCRYPTION_KEY = VALID_KEY;
});

describe('crypto (AES-256-GCM)', () => {
  it('round-trips a string', () => {
    const plaintext = 'super-secret-token-🔐';
    const enc = encrypt(plaintext);
    expect(enc).not.toContain(plaintext);
    expect(enc.split(':')).toHaveLength(3);
    expect(decrypt(enc)).toBe(plaintext);
  });

  it('uses a fresh IV per call (ciphertext differs for identical input)', () => {
    expect(encrypt('same-input')).not.toBe(encrypt('same-input'));
  });

  it('round-trips a JSON payload', () => {
    const payload = { apiKey: 'abc123', nested: { scopes: ['a', 'b'] } };
    expect(decryptJson(encryptJson(payload))).toEqual(payload);
  });

  it('throws when the authentication tag fails (tampered ciphertext)', () => {
    const enc = encrypt('tamper-me');
    const [iv, tag, data] = enc.split(':');
    const bytes = Buffer.from(data, 'base64');
    bytes[0] = bytes[0] ^ 0xff;
    const tampered = [iv, tag, bytes.toString('base64')].join(':');
    expect(() => decrypt(tampered)).toThrow();
  });

  it('rejects a malformed ciphertext', () => {
    expect(() => decrypt('not-valid')).toThrow(/Invalid ciphertext format/);
  });

  it('rejects a wrong-length encryption key', () => {
    process.env.ENCRYPTION_KEY = 'too-short';
    expect(() => encrypt('x')).toThrow(/exactly 32 bytes/);
    process.env.ENCRYPTION_KEY = VALID_KEY;
  });
});
