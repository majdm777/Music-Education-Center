'use client';

import { Menu, Music2, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { buttonVariants } from '@/components/ui/button';
import { resolveLoginUrl } from '@/lib/landing';
import { cn } from '@/lib/utils';
import { LanguageToggle, useLanguage } from './language';

const FOCUSABLE_SELECTOR =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

export function Header({ initialOpen = false }: { initialOpen?: boolean }) {
  const { content } = useLanguage();
  const [open, setOpen] = useState(initialOpen);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const drawerRef = useRef<HTMLDivElement>(null);
  const loginUrl = resolveLoginUrl(process.env.NEXT_PUBLIC_LOGIN_URL);

  // Release the drawer when the desktop layout takes over. Otherwise the body
  // stays scroll-locked behind a drawer that CSS has already hidden.
  useEffect(() => {
    if (!open) {
      return;
    }

    const desktop = window.matchMedia('(min-width: 1024px)');
    const onBreakpoint = () => {
      if (desktop.matches) {
        setOpen(false);
      }
    };

    if (desktop.matches) {
      setOpen(false);
      return;
    }

    desktop.addEventListener('change', onBreakpoint);
    return () => desktop.removeEventListener('change', onBreakpoint);
  }, [open]);

  useEffect(() => {
    if (!open) {
      return;
    }

    const drawer = drawerRef.current;
    const previouslyFocused = document.activeElement as HTMLElement | null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const items = drawer
      ? Array.from(drawer.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR))
      : [];
    items[0]?.focus();

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        event.preventDefault();
        setOpen(false);
        return;
      }

      if (event.key !== 'Tab' || items.length === 0) {
        return;
      }

      const first = items[0];
      const last = items[items.length - 1];

      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }

    document.addEventListener('keydown', onKeyDown);

    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = previousOverflow;
      (previouslyFocused ?? triggerRef.current)?.focus();
    };
  }, [open]);

  return (
    <header className="sticky top-0 z-40 border-b border-line/80">
      {/* A sibling layer carries the blur so the header itself does not create a
          containing block for the fixed mobile drawer. */}
      <div aria-hidden="true" className="absolute inset-0 -z-10 bg-surface/90 backdrop-blur" />
      <div className="mx-auto flex w-full max-w-6xl items-center justify-between gap-3 px-4 py-2.5 sm:px-6 lg:px-8">
        <a href="#top" className="flex min-w-0 items-center gap-3">
          <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-brand text-white shadow-sm">
            <Music2 aria-hidden="true" className="size-5" />
          </span>
          <span className="flex min-w-0 flex-col leading-tight">
            <span className="truncate text-base font-bold text-ink">{content.header.brand}</span>
            <span className="hidden truncate text-xs text-ink-muted sm:block">
              {content.header.subline}
            </span>
          </span>
        </a>

        <nav
          aria-label={content.nav.label}
          className="hidden items-center gap-6 text-sm font-medium text-ink-muted lg:flex"
        >
          {content.nav.items.map((item) => (
            <a key={item.href} href={item.href} className="transition-colors hover:text-ink">
              {item.label}
            </a>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <LanguageToggle className="hidden sm:inline-flex" />
          <a
            href={loginUrl}
            className={cn(buttonVariants({ size: 'md' }), 'hidden min-h-11 sm:inline-flex')}
          >
            {content.header.login}
          </a>
          <button
            ref={triggerRef}
            type="button"
            onClick={() => setOpen(true)}
            aria-expanded={open}
            aria-controls="landing-mobile-menu"
            aria-label={content.header.openMenu}
            className="inline-flex size-11 items-center justify-center rounded-lg border border-line-strong bg-surface text-ink transition-colors hover:bg-surface-muted lg:hidden"
          >
            <Menu aria-hidden="true" className="size-5" />
          </button>
        </div>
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
            id="landing-mobile-menu"
            role="dialog"
            aria-modal="true"
            aria-labelledby="landing-mobile-menu-title"
            className="absolute inset-y-0 start-0 flex w-[min(20rem,85vw)] flex-col bg-surface shadow-card"
          >
            <div className="flex items-center justify-between border-b border-line p-4">
              <h2 id="landing-mobile-menu-title" className="text-base font-bold text-ink">
                {content.header.brand}
              </h2>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label={content.header.closeMenu}
                className="inline-flex size-11 items-center justify-center rounded-lg border border-line-strong bg-surface text-ink transition-colors hover:bg-surface-muted"
              >
                <X aria-hidden="true" className="size-5" />
              </button>
            </div>

            <nav
              aria-label={content.nav.label}
              className="flex flex-1 flex-col gap-1 overflow-y-auto p-4"
            >
              {content.nav.items.map((item) => (
                <a
                  key={item.href}
                  href={item.href}
                  onClick={() => setOpen(false)}
                  className="rounded-lg px-3 py-3 text-base font-medium text-ink transition-colors hover:bg-surface-muted"
                >
                  {item.label}
                </a>
              ))}
            </nav>

            <div className="flex flex-col gap-3 border-t border-line p-4">
              <LanguageToggle className="w-full" />
              <a
                href={loginUrl}
                className={cn(buttonVariants({ size: 'lg' }), 'w-full')}
                onClick={() => setOpen(false)}
              >
                {content.header.login}
              </a>
            </div>
          </div>
        </div>
      ) : null}
    </header>
  );
}
