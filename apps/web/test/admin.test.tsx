import { NextIntlClientProvider } from 'next-intl';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';

vi.mock('next/navigation', () => ({
  useRouter: () => ({ refresh: vi.fn(), replace: vi.fn() }),
  usePathname: () => '/dashboard',
}));

import { AdminShell } from '@/components/admin/admin-shell';
import { applyLocaleToDocument } from '@/components/admin/document-locale';
import { isActivePath } from '@/components/admin/nav';
import ar from '@/i18n/messages/ar.json';
import en from '@/i18n/messages/en.json';

const admin = {
  id: 'admin_1',
  email: 'admin@example.com',
  name: 'Center Admin',
  language: 'AR' as const,
  twoFactorEnabled: false,
};

function renderShell(locale: 'ar' | 'en', initialOpen = false) {
  return renderToStaticMarkup(
    <NextIntlClientProvider
      locale={locale}
      messages={locale === 'ar' ? ar : en}
      timeZone="Asia/Beirut"
    >
      <AdminShell admin={admin} initialOpen={initialOpen}>
        <p>content</p>
      </AdminShell>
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

describe('active navigation', () => {
  it('matches the section and its nested routes only', () => {
    expect(isActivePath('/dashboard', '/dashboard')).toBe(true);
    expect(isActivePath('/dashboard/students', '/dashboard')).toBe(true);
    expect(isActivePath('/dashboards', '/dashboard')).toBe(false);
    expect(isActivePath('/dashboard', undefined)).toBe(false);
  });
});

describe('admin shell', () => {
  it('renders the Arabic sidebar with the dashboard current', () => {
    const html = renderShell('ar');

    expect(html).toContain('أقسام الإدارة');
    expect(html).toContain('aria-current="page"');
    expect(html).toContain('قريباً');
    expect(html).toContain('aria-label="فتح القائمة"');
    expect(html).toContain('aria-expanded="false"');
    expect(html).not.toContain('role="dialog"');
    expect(html).toContain('<p>content</p>');
    expect(html.match(/aria-disabled="true"/g)).toHaveLength(2);
    expect(html).toContain('Center Admin');
    expect(html).toContain('admin@example.com');
    expect(html).toContain('href="/security"');
    expect(html).toContain('الأمان');
    expect(html).toContain('تسجيل الخروج');
  });

  it('renders the English sidebar and language switcher', () => {
    const html = renderShell('en');

    expect(html).toContain('Admin sections');
    expect(html).toContain('Dashboard');
    expect(html).toContain('aria-label="Open menu"');
    expect(html).toContain('aria-label="Switch to Arabic"');
    expect(html).toContain('Soon');
    expect(html).toContain('href="/security"');
    expect(html).toContain('Security');
    expect(html).toContain('Sign out');
  });

  it('renders the focus-trapped drawer when opened', () => {
    const html = renderShell('en', true);

    expect(html).toContain('role="dialog"');
    expect(html).toContain('aria-modal="true"');
    expect(html).toContain('aria-labelledby="admin-drawer-title"');
    expect(html).toContain('aria-label="Close menu"');
    expect(html).toContain('id="admin-drawer"');
  });
});
