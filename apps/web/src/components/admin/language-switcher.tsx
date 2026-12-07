'use client';

import { Languages } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { useRouter } from 'next/navigation';
import { useTransition } from 'react';
import { directionFor, localeCookie, nextLocale } from '@/i18n/config';
import { cn } from '@/lib/utils';

/**
 * Writes the locale cookie and refreshes the server tree, so the new catalog
 * and document direction apply without navigating or losing the current page.
 */
export function LanguageSwitcher({ className }: { className?: string }) {
  const locale = useLocale();
  const t = useTranslations('admin.language');
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const next = nextLocale(locale);
  const label = next === 'en' ? t('english') : t('arabic');
  const ariaLabel = next === 'en' ? t('switchToEnglish') : t('switchToArabic');

  function switchLocale() {
    document.cookie = localeCookie(next);
    startTransition(() => router.refresh());
  }

  return (
    <button
      type="button"
      onClick={switchLocale}
      disabled={pending}
      aria-label={ariaLabel}
      className={cn(
        'inline-flex min-h-11 items-center justify-center gap-2 rounded-full border border-line-strong bg-surface px-3 text-sm font-semibold text-ink transition-colors hover:bg-surface-muted disabled:opacity-60',
        className,
      )}
    >
      <Languages aria-hidden="true" className="size-4 text-brand" />
      <span lang={next} dir={directionFor(next)}>
        {label}
      </span>
    </button>
  );
}
