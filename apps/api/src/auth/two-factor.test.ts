import { describe, expect, it } from 'vitest';
import { authenticator } from 'otplib';
import {
  buildTotpUri,
  createTotpSecret,
  decryptTotpSecret,
  encryptTotpSecret,
  findRecoveryCodeIndex,
  generateRecoveryCode,
  hashRecoveryCode,
  normalizeRecoveryCode,
  verifyTotp,
} from './two-factor';

const KEY = Buffer.alloc(32, 3);
const OTHER_KEY = Buffer.alloc(32, 9);

describe('TOTP secret encryption', () => {
  it('round-trips a secret and uses a fresh IV each time', () => {
    const secret = createTotpSecret();

    const first = encryptTotpSecret(secret, KEY);
    const second = encryptTotpSecret(secret, KEY);

    expect(first).not.toBe(second);
    expect(decryptTotpSecret(first, KEY)).toBe(secret);
    expect(decryptTotpSecret(second, KEY)).toBe(secret);
  });

  it('refuses a tampered payload, a wrong key and an unknown format', () => {
    const payload = encryptTotpSecret(createTotpSecret(), KEY);
    const [version, encoded] = payload.split(':');
    const bytes = Buffer.from(encoded ?? '', 'base64');
    bytes[bytes.length - 1] = (bytes[bytes.length - 1] ?? 0) ^ 0xff;
    const tampered = `${version}:${bytes.toString('base64')}`;

    expect(() => decryptTotpSecret(tampered, KEY)).toThrow();
    expect(() => decryptTotpSecret(payload, OTHER_KEY)).toThrow();
    expect(() => decryptTotpSecret('v2:abc', KEY)).toThrow();
    expect(() => decryptTotpSecret('not-a-payload', KEY)).toThrow();
  });
});

describe('TOTP codes', () => {
  it('accepts the current code and rejects a wrong one', () => {
    const secret = createTotpSecret();
    const code = authenticator.generate(secret);

    expect(verifyTotp(code, secret)).toBe(true);
    expect(verifyTotp(code === '000000' ? '111111' : '000000', secret)).toBe(false);
  });

  it('rejects non-six-digit input without touching the secret', () => {
    expect(verifyTotp('12345', 'secret')).toBe(false);
    expect(verifyTotp('abcdef', 'secret')).toBe(false);
  });

  it('builds a scannable otpauth URI', () => {
    const uri = buildTotpUri('JBSWY3DPEHPK3PXP', 'admin@example.com');

    expect(uri).toContain('otpauth://totp/');
    expect(uri).toContain('admin%40example.com');
    expect(uri).toContain('secret=JBSWY3DPEHPK3PXP');
    expect(uri).toContain('issuer=Tajawaz');
  });
});

describe('recovery codes', () => {
  it('formats two groups of five from the unambiguous alphabet', () => {
    const code = generateRecoveryCode();

    expect(code).toMatch(/^[A-HJ-NP-Z2-9]{5}-[A-HJ-NP-Z2-9]{5}$/);
    expect(normalizeRecoveryCode(code)).toHaveLength(10);
  });

  it('normalizes case, spaces and dashes', () => {
    expect(normalizeRecoveryCode(' abcd- efgh ')).toBe('ABCDEFGH');
    expect(normalizeRecoveryCode('ABCDE-FGHJK')).toBe('ABCDEFGHJK');
  });

  it('matches a stored hash and reports the index', async () => {
    const first = generateRecoveryCode();
    const second = generateRecoveryCode();
    const hashes = [await hashRecoveryCode(first), await hashRecoveryCode(second)];

    await expect(findRecoveryCodeIndex(second, hashes)).resolves.toBe(1);
    await expect(findRecoveryCodeIndex('ZZZZZ-ZZZZZ', hashes)).resolves.toBe(-1);
  });

  it('ignores short input and malformed hashes', async () => {
    const code = generateRecoveryCode();
    const hashes = ['not-a-hash', await hashRecoveryCode(code)];

    await expect(findRecoveryCodeIndex('ABC', hashes)).resolves.toBe(-1);
    await expect(findRecoveryCodeIndex(code, hashes)).resolves.toBe(1);
  });
});
