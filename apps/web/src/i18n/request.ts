import { getRequestConfig } from 'next-intl/server';
import { cookies } from 'next/headers';
import { defaultLocale, isLocale, LOCALE_COOKIE } from './config';
import ar from './messages/ar.json';
import en from './messages/en.json';

const messages = { ar, en };

/**
 * Reads the locale from the cookie the admin switcher writes. There is no URL
 * segment, so every admin route keeps a single stable path.
 */
export default getRequestConfig(async () => {
  const store = await cookies();
  const requested = store.get(LOCALE_COOKIE)?.value;
  const locale = isLocale(requested) ? requested : defaultLocale;

  return { locale, messages: messages[locale] };
});
