import { NextIntlClientProvider } from 'next-intl';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';

vi.mock('next/navigation', () => ({
  useRouter: () => ({ refresh: vi.fn() }),
}));

import { AdminHeader } from '@/components/admin/admin-header';
import { applyLocaleToDocument } from '@/components/admin/document-locale';
import ar from '@/i18n/messages/ar.json';
import en from '@/i18n/messages/en.json';

function renderHeader(locale: 'ar' | 'en') {
  return renderToStaticMarkup(
    <NextIntlClientProvider
      locale={locale}
      messages={locale === 'ar' ? ar : en}
      timeZone="Asia/Beirut"
    >
      <AdminHeader />
    </NextIntlClientProvider>,
  );
}

describe('admin document locale', () => {
  it('mirrors the locale on the document', () => {
    const root = { lang: '', dir: '' };

    applyLocaleToDocument('en', root);
    expect(root).toEqual({ lang: 'en', dir: 'ltr' });

    applyLocaleToDocument('ar', root);
    expect(root).toEqual({ lang: 'ar', dir: 'rtl' });
  });
});

describe('admin header', () => {
  it('renders Arabic copy and offers English', () => {
    const html = renderHeader('ar');

    expect(html).toContain('إدارة المركز');
    expect(html).toContain('aria-label="التبديل إلى الإنجليزية"');
    expect(html).toContain('lang="en" dir="ltr"');
    expect(html).toContain('English');
  });

  it('renders English copy and offers Arabic', () => {
    const html = renderHeader('en');

    expect(html).toContain('Center admin');
    expect(html).toContain('aria-label="Switch to Arabic"');
    expect(html).toContain('lang="ar" dir="rtl"');
    expect(html).toContain('العربية');
  });
});
