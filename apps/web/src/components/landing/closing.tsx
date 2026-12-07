'use client';

import { MapPin, Navigation, Phone } from 'lucide-react';
import { buttonVariants } from '@/components/ui/button';
import { mapLinkUrl } from '@/content/landing';
import { resolveLoginUrl } from '@/lib/landing';
import { cn } from '@/lib/utils';
import { HoursValue } from './hours';
import { LanguageToggle, useLanguage } from './language';

export function FinalCta() {
  const { content } = useLanguage();

  return (
    <section
      aria-labelledby="final-cta-title"
      className="rounded-3xl bg-brand px-6 py-10 text-white sm:px-10"
    >
      <div className="mx-auto flex max-w-2xl flex-col items-center gap-4 text-center">
        <h2 id="final-cta-title" className="text-balance text-2xl font-bold sm:text-3xl">
          {content.finalCta.title}
        </h2>
        <p className="text-pretty leading-relaxed text-brand-soft">{content.finalCta.body}</p>
        <div className="flex w-full flex-wrap justify-center gap-3 sm:w-auto">
          <a
            href={content.phone.href}
            aria-label={`${content.finalCta.call} — ${content.phone.display}`}
            className={cn(
              buttonVariants({ variant: 'outline', size: 'lg' }),
              'min-h-12 w-full border-transparent bg-white text-brand-ink hover:bg-brand-soft sm:w-auto',
            )}
          >
            <Phone aria-hidden="true" className="size-4" />
            {content.finalCta.call}
          </a>
          <a
            href={mapLinkUrl(content.mapQuery)}
            target="_blank"
            rel="noopener noreferrer"
            className={cn(
              buttonVariants({ variant: 'ghost', size: 'lg' }),
              'min-h-12 w-full border border-white/60 text-white hover:bg-white/10 sm:w-auto',
            )}
          >
            <Navigation aria-hidden="true" className="size-4" />
            {content.finalCta.directions}
          </a>
        </div>
      </div>
    </section>
  );
}

const footerNavHrefs = new Set(['#programs', '#faq', '#location']);

export function Footer() {
  const { content } = useLanguage();
  const hours = content.location.details.find((detail) => detail.id === 'hours')?.value;
  const footerLinks = content.nav.items.filter((item) => footerNavHrefs.has(item.href));
  const loginUrl = resolveLoginUrl(process.env.NEXT_PUBLIC_LOGIN_URL);

  return (
    <footer className="border-t border-line bg-surface">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-8 px-4 py-10 sm:px-6 lg:px-8">
        <div className="grid gap-8 md:grid-cols-[1.2fr_0.8fr_1fr]">
          <div className="flex flex-col gap-2">
            <div className="flex items-center gap-3">
              <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-brand text-base font-bold text-white">
                {content.header.brand.slice(0, 1)}
              </span>
              <span className="text-base font-bold text-ink">{content.header.brand}</span>
            </div>
            <p className="text-sm text-ink-muted">{content.footer.tagline}</p>
          </div>

          <nav aria-label={content.footer.navLabel} className="flex flex-col gap-2">
            {footerLinks.map((item) => (
              <a
                key={item.href}
                href={item.href}
                className="text-sm text-ink-muted transition-colors hover:text-ink"
              >
                {item.label}
              </a>
            ))}
            <a
              href={loginUrl}
              className="text-sm font-semibold text-brand transition-colors hover:text-brand-hover"
            >
              {content.header.login}
            </a>
          </nav>

          <div className="flex flex-col gap-2 text-sm text-ink-muted">
            <a
              href={content.phone.href}
              aria-label={content.phone.aria}
              dir="ltr"
              className="inline-flex w-fit items-center gap-2 font-semibold text-ink tabular-nums hover:underline"
            >
              <Phone aria-hidden="true" className="size-4 text-brand" />
              {content.phone.display}
            </a>
            <p className="flex items-center gap-2">
              <MapPin aria-hidden="true" className="size-4 text-brand" />
              {content.address}
            </p>
            {hours ? (
              <p>
                <HoursValue value={hours} />
              </p>
            ) : null}
          </div>
        </div>

        <div className="flex flex-col gap-4 border-t border-line pt-6 sm:flex-row sm:items-center sm:justify-between">
          <LanguageToggle />
          <div className="flex flex-wrap gap-4 text-sm text-ink-muted">
            <a href="/images/landing/CREDITS.txt" className="hover:text-ink hover:underline">
              {content.footer.credits}
            </a>
            <a href="/fonts/OFL.txt" className="hover:text-ink hover:underline">
              {content.footer.fontLicense}
            </a>
          </div>
          <p className="text-xs text-ink-muted">{content.footer.copyright}</p>
        </div>
      </div>
    </footer>
  );
}
