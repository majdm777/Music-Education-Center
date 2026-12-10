import { NextIntlClientProvider } from 'next-intl';
import { getLocale, getMessages, getTranslations } from 'next-intl/server';
import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import type { ReactNode } from 'react';
import { AdminShell } from '@/components/admin/admin-shell';
import { DocumentLocale } from '@/components/admin/document-locale';
import { SessionRenewal } from '@/components/admin/session-renewal';
import { getAdminSession } from '@/lib/auth';
import { CENTER_TIME_ZONE } from '@/lib/format';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('admin.meta');

  return {
    title: t('title'),
    robots: { index: false, follow: false },
  };
}

export default async function AdminLayout({ children }: { children: ReactNode }) {
  // The API verifies the signed cookie and the account's token version. An
  // unreachable API also lands here, so every admin route fails closed.
  const admin = await getAdminSession();
  if (!admin) {
    redirect('/login');
  }

  const locale = await getLocale();
  const messages = await getMessages();

  return (
    <NextIntlClientProvider locale={locale} messages={messages} timeZone={CENTER_TIME_ZONE}>
      <DocumentLocale locale={locale} />
      <SessionRenewal />
      <AdminShell admin={admin}>{children}</AdminShell>
    </NextIntlClientProvider>
  );
}
