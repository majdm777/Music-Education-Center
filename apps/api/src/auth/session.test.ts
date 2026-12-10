import { describe, expect, it } from 'vitest';
import {
  JWT_AUDIENCE,
  JWT_ISSUER,
  SESSION_COOKIE,
  SESSION_TTL_MS,
  clearedSessionCookieOptions,
  isSecureRequest,
  sessionCookieOptions,
  shouldRenewSession,
} from './session';

describe('session cookie', () => {
  it('is HttpOnly, same-site and scoped to the whole site', () => {
    const options = sessionCookieOptions(true);

    expect(SESSION_COOKIE).toBe('mec_session');
    expect(options).toMatchObject({
      httpOnly: true,
      secure: true,
      sameSite: 'lax',
      path: '/',
    });
    expect(options.maxAge).toBe(SESSION_TTL_MS);
    expect(SESSION_TTL_MS).toBe(30 * 60 * 1000);
  });

  it('drops Secure only when the request is not production', () => {
    expect(sessionCookieOptions(false).secure).toBe(false);
  });

  it('clears the cookie with the same attributes and an epoch expiry', () => {
    const options = clearedSessionCookieOptions(true);

    expect(options.httpOnly).toBe(true);
    expect(options.secure).toBe(true);
    expect(options.sameSite).toBe('lax');
    expect(options.path).toBe('/');
    expect(options.maxAge).toBeUndefined();
    expect(options.expires?.getTime()).toBe(0);
  });

  it('names the token issuer and audience', () => {
    expect(JWT_ISSUER).toBe('mec-api');
    expect(JWT_AUDIENCE).toBe('mec-admin');
  });
});

describe('secure request detection', () => {
  it('trusts Express TLS detection', () => {
    expect(isSecureRequest({ secure: true, headers: {} })).toBe(true);
  });

  it('accepts a forwarded HTTPS proto behind a proxy', () => {
    expect(isSecureRequest({ secure: false, headers: { 'x-forwarded-proto': 'https' } })).toBe(
      true,
    );
    expect(
      isSecureRequest({ secure: false, headers: { 'x-forwarded-proto': 'https, http' } }),
    ).toBe(true);
  });

  it('rejects plain HTTP', () => {
    expect(isSecureRequest({ secure: false, headers: { 'x-forwarded-proto': 'http' } })).toBe(
      false,
    );
    expect(isSecureRequest({ secure: false, headers: {} })).toBe(false);
  });
});

describe('session renewal', () => {
  const now = 1_700_000_000_000;

  it('keeps a fresh token', () => {
    const expiresAt = Math.floor(now / 1000) + 30 * 60;

    expect(shouldRenewSession(expiresAt, now)).toBe(false);
  });

  it('renews once the token is five minutes old', () => {
    const expiresAt = Math.floor(now / 1000) + 24 * 60;

    expect(shouldRenewSession(expiresAt, now)).toBe(true);
  });

  it('renews an expired token so the guard can reject it', () => {
    const expiresAt = Math.floor(now / 1000) - 1;

    expect(shouldRenewSession(expiresAt, now)).toBe(true);
  });
});
