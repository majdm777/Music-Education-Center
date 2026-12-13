'use client';

import { ShieldCheck } from 'lucide-react';
import { useTranslations } from 'next-intl';
import Link from 'next/link';
import type { AdminSummary } from '@/lib/admin';
import { cn } from '@/lib/utils';
import { LanguageSwitcher } from './language-switcher';
import { LogoutButton } from './logout-button';

/** Signed-in account, security link, language switch and sign-out, shared by the sidebar and drawer. */
export function AccountPanel({ admin, className }: { admin: AdminSummary; className?: string }) {
  const t = useTranslations('admin.account');

  return (
    <div className={cn('flex flex-col gap-2', className)}>
      <div className="min-w-0 px-1">
        <p className="truncate text-sm font-semibold text-ink">{admin.name}</p>
        <p lang="en" dir="ltr" className="truncate text-start text-xs text-ink-muted">
          {admin.email}
        </p>
      </div>
      <Link
        href="/security"
        className="flex min-h-11 items-center gap-3 rounded-lg px-3 text-sm text-ink transition-colors hover:bg-surface-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2"
      >
        <ShieldCheck aria-hidden="true" className="size-4 shrink-0" />
        <span>{t('security')}</span>
      </Link>
      <LanguageSwitcher className="w-full" />
      <LogoutButton className="w-full" />
    </div>
  );
}
