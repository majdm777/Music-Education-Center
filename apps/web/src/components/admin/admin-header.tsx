'use client';

import { Music2 } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { cn } from '@/lib/utils';
import { LanguageSwitcher } from './language-switcher';

export function AdminHeader({ className }: { className?: string }) {
  const t = useTranslations('admin');

  return (
    <header className={cn('border-b border-line bg-surface', className)}>
      <div className="mx-auto flex w-full max-w-6xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <div className="flex min-w-0 items-center gap-2.5">
          <span
            aria-hidden="true"
            className="grid size-9 shrink-0 place-items-center rounded-xl bg-brand text-white"
          >
            <Music2 className="size-5" />
          </span>
          <div className="flex min-w-0 flex-col leading-tight">
            <span className="truncate text-sm font-bold text-ink">{t('brand')}</span>
            <span className="truncate text-xs text-ink-muted">{t('brandTagline')}</span>
          </div>
        </div>
        <LanguageSwitcher />
      </div>
    </header>
  );
}
