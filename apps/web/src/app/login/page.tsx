import { Music2 } from 'lucide-react';
import { getLocale, getTranslations } from 'next-intl/server';
import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { DocumentLocale } from '@/components/admin/document-locale';
import { LoginForm } from '@/components/auth/login-form';
import { getAdminSession } from '@/lib/auth';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('admin.login');

  return {
    title: t('meta.title'),
    robots: { index: false, follow: false },
  };
}

export default async function LoginPage() {
  // An already signed-in admin should never see the form again.
  if (await getAdminSession()) {
    redirect('/dashboard');
  }

  const locale = await getLocale();
  const t = await getTranslations('admin.login');

  return (
    <main className="grid min-h-screen place-items-center px-4 py-16">
      <DocumentLocale locale={locale} />
      <div className="flex w-full max-w-md flex-col gap-6 rounded-2xl border border-line bg-surface p-8 shadow-card">
        <div className="flex flex-col gap-3 text-center">
          <span
            aria-hidden="true"
            className="mx-auto grid size-12 place-items-center rounded-xl bg-brand text-white"
          >
            <Music2 className="size-6" />
          </span>
          <div className="flex flex-col gap-1">
            <h1 className="text-2xl font-bold text-ink">{t('title')}</h1>
            <p className="text-pretty text-sm leading-relaxed text-ink-muted">{t('description')}</p>
          </div>
        </div>

        <LoginForm
          labels={{
            email: t('email'),
            password: t('password'),
            submit: t('submit'),
            submitting: t('submitting'),
            invalid: t('invalid'),
            throttled: t('throttled'),
            network: t('network'),
            twoFactorTitle: t('twoFactorTitle'),
            twoFactorDescription: t('twoFactorDescription'),
            code: t('code'),
            verify: t('verify'),
            verifying: t('verifying'),
            invalidCode: t('invalidCode'),
            recoveryTitle: t('recoveryTitle'),
            recoveryDescription: t('recoveryDescription'),
            recoveryCode: t('recoveryCode'),
            recoverySubmit: t('recoverySubmit'),
            invalidRecovery: t('invalidRecovery'),
            useRecovery: t('useRecovery'),
            useTotp: t('useTotp'),
          }}
        />

        <p className="text-center text-xs text-ink-muted">{t('footnote')}</p>
      </div>
    </main>
  );
}
