import { NextIntlClientProvider } from 'next-intl';
import { getLocale, getMessages, getTranslations } from 'next-intl/server';
import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { AdminHeader } from '@/components/admin/admin-header';
import { DocumentLocale } from '@/components/admin/document-locale';
import { CENTER_TIME_ZONE } from '@/lib/format';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('admin.meta');

  return {
    title: t('title'),
    robots: { index: false, follow: false },
  };
}

export default async function AdminLayout({ children }: { children: ReactNode }) {
  const locale = await getLocale();
  const messages = await getMessages();

  return (
    <NextIntlClientProvider locale={locale} messages={messages} timeZone={CENTER_TIME_ZONE}>
      <DocumentLocale locale={locale} />
      <div className="flex min-h-screen flex-col">
        <AdminHeader />
        <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-6 px-4 py-8 sm:px-6">
          {children}
        </main>
      </div>
    </NextIntlClientProvider>
  );
}
