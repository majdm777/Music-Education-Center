'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { cn } from '@/lib/utils';
import { adminNavItems, isActivePath } from './nav';

/**
 * The primary admin navigation. Items without a route are shown as disabled
 * "soon" entries so the shell reflects the planned sections without linking to
 * pages that do not exist yet.
 */
export function SidebarNav({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();
  const t = useTranslations('admin.nav');

  return (
    <nav aria-label={t('label')} className="flex-1 overflow-y-auto p-3">
      <ul className="flex flex-col gap-1">
        {adminNavItems.map((item) => {
          const Icon = item.icon;
          const active = isActivePath(pathname ?? '', item.href);
          const icon = <Icon aria-hidden="true" className="size-5 shrink-0" />;
          const label = <span className="truncate">{t(item.key)}</span>;

          return (
            <li key={item.key}>
              {item.href ? (
                <Link
                  href={item.href}
                  onClick={onNavigate}
                  aria-current={active ? 'page' : undefined}
                  className={cn(
                    'flex min-h-11 items-center gap-3 rounded-lg px-3 text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2',
                    active
                      ? 'bg-brand-soft font-semibold text-brand-ink'
                      : 'text-ink hover:bg-surface-muted',
                  )}
                >
                  {icon}
                  {label}
                </Link>
              ) : (
                <span
                  aria-disabled="true"
                  className="flex min-h-11 cursor-not-allowed items-center gap-3 rounded-lg px-3 text-sm text-ink-muted opacity-70"
                >
                  {icon}
                  {label}
                  <span className="ms-auto rounded-full bg-surface-muted px-2 py-0.5 text-[0.65rem] font-semibold uppercase tracking-wide">
                    {t('soon')}
                  </span>
                </span>
              )}
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
