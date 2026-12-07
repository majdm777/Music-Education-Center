'use client';

import { ClipboardList, Clock, CreditCard, MapPin, Phone, type LucideIcon } from 'lucide-react';
import { useState } from 'react';
import { buttonVariants } from '@/components/ui/button';
import type { DetailCopy } from '@/content/landing';
import { mapEmbedUrl, mapLinkUrl } from '@/content/landing';
import { cn } from '@/lib/utils';
import { SectionHeading } from './section-heading';
import { HoursValue } from './hours';
import { useLanguage } from './language';

const detailIcons: Record<DetailCopy['id'], LucideIcon> = {
  address: MapPin,
  hours: Clock,
  phone: Phone,
  payment: CreditCard,
  enrollment: ClipboardList,
};

function MapFacade() {
  const { content } = useLanguage();
  const [loaded, setLoaded] = useState(false);

  return (
    <div className="overflow-hidden rounded-2xl border border-line bg-sand shadow-card">
      {loaded ? (
        <iframe
          src={mapEmbedUrl(content.mapQuery)}
          title={content.location.map.iframeTitle}
          className="aspect-[16/10] w-full border-0"
          loading="lazy"
          referrerPolicy="no-referrer-when-downgrade"
          allowFullScreen
        />
      ) : (
        <div className="flex aspect-[16/10] flex-col items-center justify-center gap-3 p-6 text-center">
          <span className="grid size-14 place-items-center rounded-full bg-surface text-brand shadow-sm">
            <MapPin aria-hidden="true" className="size-7" />
          </span>
          <h3 className="text-lg font-semibold text-ink">{content.location.map.title}</h3>
          <p className="max-w-sm text-sm leading-relaxed text-ink-muted">
            {content.location.map.body}
          </p>
          <button
            type="button"
            onClick={() => setLoaded(true)}
            className={cn(buttonVariants({ variant: 'primary' }), 'min-h-11')}
          >
            {content.location.map.show}
          </button>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line bg-surface px-4 py-3">
        <span className="flex items-center gap-1.5 text-sm text-ink-muted">
          <MapPin aria-hidden="true" className="size-4 shrink-0 text-brand" />
          {content.address}
        </span>
        <a
          href={mapLinkUrl(content.mapQuery)}
          target="_blank"
          rel="noopener noreferrer"
          className="text-sm font-semibold text-brand hover:underline"
        >
          {content.location.map.open}
          <span className="sr-only"> ({content.location.map.newTab})</span>
        </a>
      </div>
    </div>
  );
}

export function Location() {
  const { content } = useLanguage();

  return (
    <section
      id="location"
      aria-labelledby="location-title"
      className="scroll-mt-24 flex flex-col gap-8"
    >
      <SectionHeading
        eyebrow={content.location.eyebrow}
        title={content.location.title}
        intro={content.location.intro}
        titleId="location-title"
      />

      <div className="grid items-start gap-8 lg:grid-cols-[0.9fr_1.1fr]">
        <dl className="flex flex-col gap-3">
          {content.location.details.map((detail) => {
            const Icon = detailIcons[detail.id];

            return (
              <div
                key={detail.id}
                className="flex items-start gap-3 rounded-xl border border-line bg-surface p-4"
              >
                <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-brand-soft text-brand-ink">
                  <Icon aria-hidden="true" className="size-4" />
                </span>
                <div className="flex min-w-0 flex-col gap-0.5">
                  <dt className="text-xs font-medium text-ink-muted">{detail.label}</dt>
                  <dd className="text-sm font-semibold text-ink">
                    {detail.id === 'phone' ? (
                      <a
                        href={content.phone.href}
                        aria-label={content.phone.aria}
                        dir="ltr"
                        className="inline-block tabular-nums hover:underline"
                      >
                        {content.phone.display}
                      </a>
                    ) : detail.id === 'hours' ? (
                      <HoursValue value={detail.value} />
                    ) : (
                      detail.value
                    )}
                  </dd>
                </div>
              </div>
            );
          })}
        </dl>

        <div className="flex flex-col gap-3">
          <MapFacade />
          <p className="text-xs text-ink-muted">{content.location.hoursNote}</p>
        </div>
      </div>
    </section>
  );
}
