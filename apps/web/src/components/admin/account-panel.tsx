'use client';

import type { AdminSummary } from '@/lib/admin';
import { cn } from '@/lib/utils';
import { LanguageSwitcher } from './language-switcher';
import { LogoutButton } from './logout-button';

/** Signed-in account, language switch and sign-out, shared by the sidebar and drawer. */
export function AccountPanel({ admin, className }: { admin: AdminSummary; className?: string }) {
  return (
    <div className={cn('flex flex-col gap-2', className)}>
      <div className="min-w-0 px-1">
        <p className="truncate text-sm font-semibold text-ink">{admin.name}</p>
        <p lang="en" dir="ltr" className="truncate text-start text-xs text-ink-muted">
          {admin.email}
        </p>
      </div>
      <LanguageSwitcher className="w-full" />
      <LogoutButton className="w-full" />
    </div>
  );
}
