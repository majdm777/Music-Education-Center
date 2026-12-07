/**
 * Shared locale configuration for the admin shell.
 *
 * The admin uses cookie-based next-intl without URL prefixes, so the public
 * landing page at `/` and its own `localStorage` toggle keep working unchanged.
 */

export const locales = ['ar', 'en'] as const;
export type Locale = (typeof locales)[number];

export const defaultLocale: Locale = 'ar';

/** Cookie read by `i18n/request.ts` and written by the language switcher. */
export const LOCALE_COOKIE = 'NEXT_LOCALE';
export const LOCALE_COOKIE_MAX_AGE = 60 * 60 * 24 * 365;

const directions: Record<Locale, 'rtl' | 'ltr'> = {
  ar: 'rtl',
  en: 'ltr',
};

// `ar-LB` keeps Lebanese date and number conventions; `en-US` is the English
// fallback. Both rely on the full-ICU Node build used by the app.
const intlLocales: Record<Locale, string> = {
  ar: 'ar-LB',
  en: 'en-US',
};

export function isLocale(value: unknown): value is Locale {
  return typeof value === 'string' && (locales as readonly string[]).includes(value);
}

/** Returns a supported locale, falling back to Arabic for a missing or unknown value. */
export function resolveLocale(value: unknown): Locale {
  return isLocale(value) ? value : defaultLocale;
}

export function directionFor(locale: Locale): 'rtl' | 'ltr' {
  return directions[locale];
}

export function intlLocaleFor(locale: Locale): string {
  return intlLocales[locale];
}

/** The locale a switcher should move to from the current one. */
export function nextLocale(locale: Locale): Locale {
  return locale === 'ar' ? 'en' : 'ar';
}

/**
 * Serializes the locale cookie. The value is not sensitive, so it stays
 * readable by the client; `SameSite=Lax` avoids sending it on cross-site
 * requests while a top-level navigation still works.
 */
export function localeCookie(locale: Locale): string {
  return `${LOCALE_COOKIE}=${locale}; Path=/; Max-Age=${LOCALE_COOKIE_MAX_AGE}; SameSite=Lax`;
}
