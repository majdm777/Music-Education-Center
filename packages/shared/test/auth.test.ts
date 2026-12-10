import { describe, expect, it } from 'vitest';
import { SESSION_COOKIE, SESSION_TTL_MS, SESSION_TTL_SECONDS } from '../src/auth';

describe('session constants', () => {
  it('keeps the cookie name and TTL in sync across the API and web app', () => {
    expect(SESSION_COOKIE).toBe('mec_session');
    expect(SESSION_TTL_SECONDS).toBe(30 * 60);
    expect(SESSION_TTL_MS).toBe(SESSION_TTL_SECONDS * 1000);
  });
});
