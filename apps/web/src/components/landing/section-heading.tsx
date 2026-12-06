'use client';

import { cn } from '@/lib/utils';
import { useLanguage } from './language';

export interface SectionHeadingProps {
  eyebrow: string;
  title: string;
  intro?: string;
  titleId?: string;
}

export function SectionHeading({ eyebrow, title, intro, titleId }: SectionHeadingProps) {
  const { lang } = useLanguage();

  return (
    <div className="flex flex-col gap-3">
      <p
        className={cn(
          'text-xs font-semibold text-brand',
          lang === 'en' && 'uppercase tracking-wide',
        )}
      >
        {eyebrow}
      </p>
      <h2
        id={titleId}
        className="text-balance text-3xl font-bold leading-tight text-ink sm:text-4xl"
      >
        {title}
      </h2>
      {intro ? <p className="max-w-2xl text-pretty text-ink-muted">{intro}</p> : null}
    </div>
  );
}
