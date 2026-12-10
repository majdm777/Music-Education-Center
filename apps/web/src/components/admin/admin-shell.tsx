'use client';

import { Menu, Music2, X } from 'lucide-react';
import { useTranslations } from 'next-intl';
import type { ReactNode } from 'react';
import type { AdminSummary } from '@/lib/admin';
import { useDrawer } from '@/lib/use-drawer';
import { AccountPanel } from './account-panel';
import { LanguageSwitcher } from './language-switcher';
import { SidebarNav } from './sidebar-nav';

function Brand() {
  const t = useTranslations('admin');

  return (
    <div className="flex min-w-0 items-center gap-2.5">
      <span
        aria-hidden="true"
        className="grid size-9 shrink-0 place-items-center rounded-xl bg-brand text-white"
      >
        <Music2 className="size-5" />
      </span>
      <span className="flex min-w-0 flex-col leading-tight">
        <span className="truncate text-sm font-bold text-ink">{t('brand')}</span>
        <span className="truncate text-xs text-ink-muted">{t('brandTagline')}</span>
      </span>
    </div>
  );
}

/**
 * Responsive admin shell: a full-height sidebar from `lg`, and a focus-trapped
 * drawer below it. `initialOpen` lets tests render the drawer without a DOM.
 */
export function AdminShell({
  children,
  admin,
  initialOpen = false,
}: {
  children: ReactNode;
  admin: AdminSummary;
  initialOpen?: boolean;
}) {
  const t = useTranslations('admin');
  const { open, setOpen, triggerRef, drawerRef } = useDrawer({ initialOpen });

  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[16rem_minmax(0,1fr)]">
      <aside className="sticky top-0 hidden h-screen flex-col border-e border-line bg-surface lg:flex">
        <div className="border-b border-line p-4">
          <Brand />
        </div>
        <SidebarNav />
        <div className="border-t border-line p-3">
          <AccountPanel admin={admin} />
        </div>
      </aside>

      <div className="flex min-h-screen min-w-0 flex-col">
        <header className="sticky top-0 z-30 border-b border-line bg-surface/95 backdrop-blur">
          <div className="flex items-center justify-between gap-3 px-4 py-3 sm:px-6">
            <div className="flex min-w-0 items-center gap-2">
              <button
                ref={triggerRef}
                type="button"
                onClick={() => setOpen(true)}
                aria-expanded={open}
                aria-controls="admin-drawer"
                aria-label={t('shell.openMenu')}
                className="inline-flex size-11 shrink-0 items-center justify-center rounded-lg border border-line-strong bg-surface text-ink transition-colors hover:bg-surface-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 lg:hidden"
              >
                <Menu aria-hidden="true" className="size-5" />
              </button>
              <div className="lg:hidden">
                <Brand />
              </div>
              <p className="hidden min-w-0 truncate text-sm font-semibold text-ink lg:block">
                {t('brandTagline')}
              </p>
            </div>
            <LanguageSwitcher />
          </div>
        </header>

        <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-6 px-4 py-8 sm:px-6">
          {children}
        </main>
      </div>

      {open ? (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="absolute inset-0 bg-ink/40"
            onClick={() => setOpen(false)}
            aria-hidden="true"
          />
          <div
            ref={drawerRef}
            id="admin-drawer"
            role="dialog"
            aria-modal="true"
            aria-labelledby="admin-drawer-title"
            className="absolute inset-y-0 start-0 flex w-[min(18rem,85vw)] flex-col bg-surface shadow-card"
          >
            <h2 id="admin-drawer-title" className="sr-only">
              {t('shell.menu')}
            </h2>
            <div className="flex items-center justify-between gap-3 border-b border-line p-4">
              <Brand />
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label={t('shell.closeMenu')}
                className="inline-flex size-11 shrink-0 items-center justify-center rounded-lg border border-line-strong bg-surface text-ink transition-colors hover:bg-surface-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2"
              >
                <X aria-hidden="true" className="size-5" />
              </button>
            </div>
            <SidebarNav onNavigate={() => setOpen(false)} />
            <div className="border-t border-line p-4">
              <AccountPanel admin={admin} />
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
