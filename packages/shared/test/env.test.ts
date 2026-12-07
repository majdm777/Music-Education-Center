import { describe, expect, it } from 'vitest';
import { apiEnvSchema, loadApiEnv, loadWebEnv, webEnvSchema } from '../src/env';

const valid = {
  NODE_ENV: 'test',
  DATABASE_URL: 'postgresql://user:pass@localhost:5432/db',
  DIRECT_URL: 'postgresql://user:pass@localhost:5432/db',
  API_PORT: '3001',
  WEB_ORIGIN: 'http://localhost:3000',
  JWT_SECRET: 'x'.repeat(32),
  TOTP_ENCRYPTION_KEY: Buffer.alloc(32, 1).toString('base64'),
};

const validProduction = {
  ...valid,
  NODE_ENV: 'production',
  DATABASE_URL: 'postgresql://user:pass@db.example.com:5432/db',
  DIRECT_URL: 'postgresql://user:pass@db.example.com:5432/db',
  WEB_ORIGIN: 'https://center.example.com',
  JWT_SECRET: 'a'.repeat(64),
};

describe('apiEnvSchema', () => {
  it('accepts a complete environment', () => {
    const result = apiEnvSchema.safeParse(valid);
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.API_PORT).toBe(3001);
    }
  });

  it('rejects a short JWT secret', () => {
    const result = apiEnvSchema.safeParse({ ...valid, JWT_SECRET: 'too-short' });
    expect(result.success).toBe(false);
  });

  it('rejects a TOTP key that is not 32 bytes', () => {
    const result = apiEnvSchema.safeParse({
      ...valid,
      TOTP_ENCRYPTION_KEY: Buffer.alloc(16, 1).toString('base64'),
    });
    expect(result.success).toBe(false);
  });

  it('rejects a non-PostgreSQL database URL', () => {
    const result = apiEnvSchema.safeParse({
      ...valid,
      DATABASE_URL: 'mysql://user:pass@localhost:3306/db',
    });
    expect(result.success).toBe(false);
  });

  it.each([valid, validProduction])('reports malformed database URLs in $NODE_ENV', (env) => {
    for (const field of ['DATABASE_URL', 'DIRECT_URL']) {
      const result = apiEnvSchema.safeParse({ ...env, [field]: 'not a url' });
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.issues.some((issue) => issue.path[0] === field)).toBe(true);
      }
    }
  });

  it('accepts a production environment with HTTPS and a real secret', () => {
    expect(apiEnvSchema.safeParse(validProduction).success).toBe(true);
  });

  it('rejects an HTTP web origin in production', () => {
    const result = apiEnvSchema.safeParse({
      ...validProduction,
      WEB_ORIGIN: 'http://center.example.com',
    });
    expect(result.success).toBe(false);
  });

  it('rejects a localhost web origin in production', () => {
    const result = apiEnvSchema.safeParse({
      ...validProduction,
      WEB_ORIGIN: 'https://localhost:3000',
    });
    expect(result.success).toBe(false);
  });

  it('rejects the bracketed IPv6 loopback origin in production', () => {
    const result = apiEnvSchema.safeParse({
      ...validProduction,
      WEB_ORIGIN: 'https://[::1]:3000',
    });
    expect(result.success).toBe(false);
  });

  it('rejects a localhost database in production', () => {
    const result = apiEnvSchema.safeParse({
      ...validProduction,
      DATABASE_URL: 'postgresql://user:pass@localhost:5432/db',
    });
    expect(result.success).toBe(false);
  });

  it.each([
    '6SYtapbzpbiVVwVJMv9++vmNsgyy6QER4xel4dYpB2I=',
    '6SYtapbzpbiVVwVJMv9++vmNsgyy6QER4xel4dYpB2I',
  ])('rejects the public CI TOTP key in production (%s)', (key) => {
    const result = apiEnvSchema.safeParse({
      ...validProduction,
      TOTP_ENCRYPTION_KEY: key,
    });
    expect(result.success).toBe(false);
  });

  it('rejects a placeholder JWT secret in production', () => {
    const result = apiEnvSchema.safeParse({
      ...validProduction,
      JWT_SECRET: 'ci-only-secret-that-is-at-least-32-characters',
    });
    expect(result.success).toBe(false);
  });
});

describe('webEnvSchema', () => {
  it('falls back to localhost outside production', () => {
    const result = webEnvSchema.safeParse({ NODE_ENV: 'development' });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.API_URL).toBe('http://localhost:3001');
    }
  });

  it('requires API_URL in production', () => {
    const result = webEnvSchema.safeParse({ NODE_ENV: 'production' });
    expect(result.success).toBe(false);
  });

  it('accepts an explicit production API_URL', () => {
    const result = webEnvSchema.safeParse({
      NODE_ENV: 'production',
      API_URL: 'https://api.example.com',
    });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.API_URL).toBe('https://api.example.com');
    }
  });

  it('rejects a non-HTTP API_URL', () => {
    const result = webEnvSchema.safeParse({
      NODE_ENV: 'production',
      API_URL: 'ftp://api.example.com',
    });
    expect(result.success).toBe(false);
  });

  it('accepts the style guide flag when true, false or absent', () => {
    const enabled = webEnvSchema.safeParse({
      NODE_ENV: 'development',
      STYLE_GUIDE_ENABLED: 'true',
    });
    const disabled = webEnvSchema.safeParse({
      NODE_ENV: 'development',
      STYLE_GUIDE_ENABLED: 'false',
    });
    const absent = webEnvSchema.safeParse({ NODE_ENV: 'development' });

    expect(enabled.success).toBe(true);
    expect(disabled.success).toBe(true);
    expect(absent.success).toBe(true);
  });

  it('rejects a misspelled style guide flag', () => {
    const result = webEnvSchema.safeParse({
      NODE_ENV: 'development',
      STYLE_GUIDE_ENABLED: 'yes',
    });

    expect(result.success).toBe(false);
  });

  it('accepts a valid login URL and rejects a non-HTTP one', () => {
    const valid = webEnvSchema.safeParse({
      NODE_ENV: 'development',
      NEXT_PUBLIC_LOGIN_URL: 'https://portal.example.com/login',
    });
    const invalid = webEnvSchema.safeParse({
      NODE_ENV: 'development',
      NEXT_PUBLIC_LOGIN_URL: 'javascript:alert(1)',
    });

    expect(valid.success).toBe(true);
    expect(invalid.success).toBe(false);
  });
});

describe('loadApiEnv', () => {
  it('throws a readable error listing the bad fields', () => {
    expect(() => loadApiEnv({ ...valid, JWT_SECRET: '' })).toThrow('JWT_SECRET');
  });
});

describe('loadWebEnv', () => {
  it('throws when a production build has no API target', () => {
    expect(() => loadWebEnv({ NODE_ENV: 'production' })).toThrow('API_URL');
  });
});
