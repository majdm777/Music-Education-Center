import { createTranslator } from 'next-intl';
import { describe, expect, it, vi } from 'vitest';
import {
  defaultLocale,
  directionFor,
  intlLocaleFor,
  isLocale,
  LOCALE_COOKIE,
  localeCookie,
  locales,
  nextLocale,
  resolveLocale,
} from '@/i18n/config';
import ar from '@/i18n/messages/ar.json';
import en from '@/i18n/messages/en.json';

const { cookieGet } = vi.hoisted(() => ({ cookieGet: vi.fn() }));

vi.mock('next/headers', () => ({
  cookies: async () => ({ get: cookieGet }),
}));

// Vitest resolves `next-intl/server` to its client build, where
// `getRequestConfig` throws. The identity mock exercises the callback the
// server build would call at request time.
vi.mock('next-intl/server', () => ({
  getRequestConfig: (callback: unknown) => callback,
}));

import requestConfig from '@/i18n/request';

/** Collects every leaf key so a missing translation fails the parity test. */
function leafKeys(value: unknown, prefix = ''): string[] {
  if (typeof value !== 'object' || value === null) {
    return [prefix];
  }

  return Object.entries(value).flatMap(([key, child]) =>
    leafKeys(child, prefix ? `${prefix}.${key}` : key),
  );
}

describe('locale configuration', () => {
  it('supports Arabic and English, defaulting to Arabic', () => {
    expect(locales).toEqual(['ar', 'en']);
    expect(defaultLocale).toBe('ar');
    expect(isLocale('ar')).toBe(true);
    expect(isLocale('en')).toBe(true);
    expect(isLocale('fr')).toBe(false);
    expect(isLocale(undefined)).toBe(false);
  });

  it('falls back to the default locale for unknown values', () => {
    expect(resolveLocale('en')).toBe('en');
    expect(resolveLocale('fr')).toBe('ar');
    expect(resolveLocale(null)).toBe('ar');
  });

  it('maps each locale to its direction and Intl locale', () => {
    expect(directionFor('ar')).toBe('rtl');
    expect(directionFor('en')).toBe('ltr');
    expect(intlLocaleFor('ar')).toBe('ar-LB');
    expect(intlLocaleFor('en')).toBe('en-US');
  });

  it('toggles between the two locales', () => {
    expect(nextLocale('ar')).toBe('en');
    expect(nextLocale('en')).toBe('ar');
  });

  it('serializes a persistent, same-site cookie', () => {
    const cookie = localeCookie('en');

    expect(cookie).toContain(`${LOCALE_COOKIE}=en`);
    expect(cookie).toContain('Path=/');
    expect(cookie).toContain('SameSite=Lax');
    expect(cookie).toMatch(/Max-Age=\d+/);
  });
});

describe('message catalogs', () => {
  it('have the same keys in Arabic and English', () => {
    expect(leafKeys(ar).sort()).toEqual(leafKeys(en).sort());
  });

  it('have no empty strings', () => {
    function leaves(value: unknown): string[] {
      if (typeof value === 'string') {
        return [value];
      }
      if (typeof value === 'object' && value !== null) {
        return Object.values(value).flatMap(leaves);
      }
      return [];
    }

    expect(leaves(ar).every((text) => text.trim().length > 0)).toBe(true);
    expect(leaves(en).every((text) => text.trim().length > 0)).toBe(true);
  });

  it('translate the dashboard copy for the active locale', () => {
    const arT = createTranslator({ locale: 'ar', messages: ar, namespace: 'admin.dashboard' });
    const enT = createTranslator({ locale: 'en', messages: en, namespace: 'admin.dashboard' });

    expect(arT('title')).toBe('لوحة التحكم');
    expect(enT('title')).toBe('Dashboard');
    expect(arT('placeholderTitle')).not.toBe(enT('placeholderTitle'));
  });
});

describe('request configuration', () => {
  it('uses the default locale when the cookie is missing', async () => {
    cookieGet.mockReturnValue(undefined);
    const config = await requestConfig({ requestLocale: Promise.resolve(undefined) });

    expect(config.locale).toBe('ar');
    expect(config.messages).toBe(ar);
  });

  it('reads a supported locale from the cookie', async () => {
    cookieGet.mockReturnValue({ value: 'en' });
    const config = await requestConfig({ requestLocale: Promise.resolve(undefined) });

    expect(cookieGet).toHaveBeenCalledWith(LOCALE_COOKIE);
    expect(config.locale).toBe('en');
    expect(config.messages).toBe(en);
  });

  it('ignores an unsupported cookie value', async () => {
    cookieGet.mockReturnValue({ value: 'fr' });
    const config = await requestConfig({ requestLocale: Promise.resolve(undefined) });

    expect(config.locale).toBe('ar');
  });
});
