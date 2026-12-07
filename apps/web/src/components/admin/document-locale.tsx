'use client';

import { useEffect } from 'react';
import { directionFor, type Locale } from '@/i18n/config';

/**
 * Applies the admin locale to the document. The root layout stays Arabic so
 * the public landing page's server render is untouched; this effect is the
 * admin-specific override. Exported so the mapping is testable without a DOM.
 */
export function applyLocaleToDocument(
  locale: Locale,
  root: Pick<HTMLElement, 'lang' | 'dir'>,
): void {
  root.lang = locale;
  root.dir = directionFor(locale);
}

export function DocumentLocale({ locale }: { locale: Locale }) {
  useEffect(() => {
    applyLocaleToDocument(locale, document.documentElement);
  }, [locale]);

  return null;
}
