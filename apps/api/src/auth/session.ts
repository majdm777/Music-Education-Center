import { SESSION_COOKIE, SESSION_TTL_MS } from '@mec/shared';
import type { CookieOptions, Request } from 'express';

/**
 * Session token and cookie helpers.
 *
 * The token is a signed JWT. It carries the admin id and the account's
 * `tokenVersion`, so bumping the version in the database invalidates every
 * token issued before it without a session table.
 */

export { SESSION_COOKIE, SESSION_TTL_MS };
export const SESSION_TTL_SECONDS = SESSION_TTL_MS / 1000;

/**
 * Renew once the token is 5 minutes old. With a 30-minute lifetime this keeps
 * an active session alive while still expiring after 30 idle minutes.
 */
export const SESSION_RENEW_BEFORE_MS = 25 * 60 * 1000;

export const JWT_ISSUER = 'mec-api';
export const JWT_AUDIENCE = 'mec-admin';

export const SESSION_PURPOSE = 'session';
export const TWO_FACTOR_PURPOSE = '2fa';
export const TWO_FACTOR_CHALLENGE_TTL_SECONDS = 5 * 60;

export interface SessionPayload {
  sub: string;
  tv: number;
  purpose: typeof SESSION_PURPOSE;
}

export interface TwoFactorChallengePayload {
  sub: string;
  tv: number;
  purpose: typeof TWO_FACTOR_PURPOSE;
}

/** Shared attributes for the session cookie. */
export function sessionCookieOptions(secure: boolean): CookieOptions {
  return {
    httpOnly: true,
    secure,
    sameSite: 'lax',
    path: '/',
    maxAge: SESSION_TTL_MS,
  };
}

/** Expire the cookie with the same attributes used to set it. */
export function clearedSessionCookieOptions(secure: boolean): CookieOptions {
  const options = sessionCookieOptions(secure);
  delete options.maxAge;
  return { ...options, expires: new Date(0) };
}

/**
 * Whether the cookie must be marked `Secure`. `req.secure` is true behind a
 * trusted TLS proxy (see `trust proxy` in `main.ts`); the forwarded header is a
 * second signal, and production always requires HTTPS in practice.
 */
export function isSecureRequest(req: Pick<Request, 'secure' | 'headers'>): boolean {
  if (req.secure || process.env.NODE_ENV === 'production') {
    return true;
  }

  const forwarded = req.headers['x-forwarded-proto'];
  const value = Array.isArray(forwarded) ? forwarded[0] : forwarded;
  return value?.split(',')[0]?.trim() === 'https';
}

/** True when the token is close enough to expiry to be reissued. */
export function shouldRenewSession(expiresAtSeconds: number, nowMs: number): boolean {
  return expiresAtSeconds * 1000 - nowMs <= SESSION_RENEW_BEFORE_MS;
}
