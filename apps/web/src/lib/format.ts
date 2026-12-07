import { intlLocaleFor, type Locale } from '@/i18n/config';

/** Every admin timestamp is presented in the center's time zone. */
export const CENTER_TIME_ZONE = 'Asia/Beirut';

export function formatNumber(
  value: number,
  locale: Locale,
  options?: Intl.NumberFormatOptions,
): string {
  return new Intl.NumberFormat(intlLocaleFor(locale), options).format(value);
}

export function formatCurrency(value: number, locale: Locale, currency = 'USD'): string {
  return new Intl.NumberFormat(intlLocaleFor(locale), {
    style: 'currency',
    currency,
  }).format(value);
}

export function formatDate(
  value: Date | string | number,
  locale: Locale,
  options: Intl.DateTimeFormatOptions = { dateStyle: 'medium' },
): string {
  return new Intl.DateTimeFormat(intlLocaleFor(locale), {
    ...options,
    timeZone: CENTER_TIME_ZONE,
  }).format(new Date(value));
}

export function formatDateTime(
  value: Date | string | number,
  locale: Locale,
  options: Intl.DateTimeFormatOptions = { dateStyle: 'medium', timeStyle: 'short' },
): string {
  return formatDate(value, locale, options);
}
