/**
 * Small helpers shared by the landing page's client islands.
 */

export const LANGUAGE_STORAGE_KEY = 'tajawaz.lang';
export const DEFAULT_LOGIN_URL = '/login';

/**
 * Resolves the login target.
 *
 * `NEXT_PUBLIC_LOGIN_URL` is validated at build time by `loadWebEnv`, so an
 * invalid value fails the build rather than being used silently. This helper
 * only guards against a missing value and still accepts only HTTP(S) URLs.
 */
export function resolveLoginUrl(value: string | undefined): string {
  if (!value) {
    return DEFAULT_LOGIN_URL;
  }

  try {
    const url = new URL(value);
    if (url.protocol === 'http:' || url.protocol === 'https:') {
      // Return the parser's canonical form so a value such as
      // `https:/portal.example.com` does not resolve against this origin.
      return url.href;
    }
  } catch {
    // Fall through to the local stub.
  }

  return DEFAULT_LOGIN_URL;
}
