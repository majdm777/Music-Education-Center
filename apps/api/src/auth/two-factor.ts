import { createCipheriv, createDecipheriv, randomBytes } from 'node:crypto';
import { Algorithm, hash, verify } from '@node-rs/argon2';
import { authenticator } from 'otplib';

/**
 * Two-factor helpers: AES-256-GCM for the TOTP secret at rest, RFC 6238 codes
 * through `otplib`, and one-time recovery codes hashed with argon2id.
 */

/** Injection token for the 32-byte key decoded from `TOTP_ENCRYPTION_KEY`. */
export const TOTP_ENCRYPTION_KEY = Symbol('TOTP_ENCRYPTION_KEY');

const SECRET_FORMAT = 'v1';
const IV_BYTES = 12;
const TAG_BYTES = 16;

/** Ten codes is enough for a single admin and still cheap to verify. */
export const RECOVERY_CODE_COUNT = 10;
// Crockford-style alphabet: no I, O, 0 or 1, so codes are easy to read aloud.
const RECOVERY_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const RECOVERY_CODE_LENGTH = 10;

// A one-step window tolerates a code that rolls over between reading and
// submitting without widening the guess space much. `otplib` exposes a single
// configured singleton; `create()` drops its base32 key codec, so set options.
authenticator.options = { window: 1, digits: 6, period: 30 };

/** Encrypt a TOTP secret with a fresh IV. The tag is stored with the ciphertext. */
export function encryptTotpSecret(secret: string, key: Buffer): string {
  const iv = randomBytes(IV_BYTES);
  const cipher = createCipheriv('aes-256-gcm', key, iv);
  const ciphertext = Buffer.concat([cipher.update(secret, 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `${SECRET_FORMAT}:${Buffer.concat([iv, tag, ciphertext]).toString('base64')}`;
}

/**
 * Decrypt and authenticate a stored secret. A malformed value, a wrong key or a
 * tampered payload all throw, and callers treat that as a failed verification.
 */
export function decryptTotpSecret(payload: string, key: Buffer): string {
  const separator = payload.indexOf(':');
  const version = separator === -1 ? '' : payload.slice(0, separator);
  const encoded = separator === -1 ? '' : payload.slice(separator + 1);

  if (version !== SECRET_FORMAT || encoded === '') {
    throw new Error('Unsupported TOTP secret format');
  }

  const data = Buffer.from(encoded, 'base64');
  if (data.length <= IV_BYTES + TAG_BYTES) {
    throw new Error('Truncated TOTP secret');
  }

  const iv = data.subarray(0, IV_BYTES);
  const tag = data.subarray(IV_BYTES, IV_BYTES + TAG_BYTES);
  const ciphertext = data.subarray(IV_BYTES + TAG_BYTES);
  const decipher = createDecipheriv('aes-256-gcm', key, iv);
  decipher.setAuthTag(tag);

  return Buffer.concat([decipher.update(ciphertext), decipher.final()]).toString('utf8');
}

/** A fresh base32 secret (160 bits, the RFC 4226 minimum). */
export function createTotpSecret(): string {
  return authenticator.generateSecret(20);
}

/** The `otpauth://` URI an authenticator app expects. */
export function buildTotpUri(secret: string, account: string, issuer = 'Tajawaz'): string {
  return authenticator.keyuri(account, issuer, secret);
}

/** Verify a six-digit code against the secret. Anything else is rejected. */
export function verifyTotp(code: string, secret: string): boolean {
  const token = code.trim();
  if (!/^\d{6}$/.test(token)) {
    return false;
  }

  try {
    return authenticator.verify({ token, secret });
  } catch {
    return false;
  }
}

/** One recovery code, formatted as two groups of five characters. */
export function generateRecoveryCode(): string {
  // 256 is a multiple of the 32-character alphabet, so modulo is unbiased.
  const bytes = randomBytes(RECOVERY_CODE_LENGTH);
  const characters = Array.from(bytes, (byte) => RECOVERY_ALPHABET.charAt(byte % 32));
  const joined = characters.join('');
  return `${joined.slice(0, 5)}-${joined.slice(5)}`;
}

/** Uppercase and strip separators so a code typed from paper still matches. */
export function normalizeRecoveryCode(code: string): string {
  return code.toUpperCase().replace(/[^A-Z2-9]/g, '');
}

/** Hash a recovery code the same way passwords are hashed. */
export function hashRecoveryCode(code: string): Promise<string> {
  return hash(normalizeRecoveryCode(code), { algorithm: Algorithm.Argon2id });
}

/**
 * Returns the index of the matching stored hash, or -1. Codes are single-use,
 * so the caller removes the matched entry after a successful sign-in.
 */
export async function findRecoveryCodeIndex(code: string, hashes: string[]): Promise<number> {
  const normalized = normalizeRecoveryCode(code);
  if (normalized.length !== RECOVERY_CODE_LENGTH) {
    return -1;
  }

  for (let index = 0; index < hashes.length; index += 1) {
    const hashValue = hashes[index];
    if (!hashValue) {
      continue;
    }
    try {
      if (await verify(hashValue, normalized)) {
        return index;
      }
    } catch {
      // A malformed hash must not stop the remaining codes from working.
    }
  }

  return -1;
}
