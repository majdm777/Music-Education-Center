'use client';

import { ArrowDown, CheckCircle2, GraduationCap, MapPin, Sparkles } from 'lucide-react';
import Image from 'next/image';
import { buttonVariants } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { resolveLoginUrl } from '@/lib/landing';
import { cn } from '@/lib/utils';
import { useLanguage } from './language';

export function Hero() {
  const { content } = useLanguage();
  const loginUrl = resolveLoginUrl(process.env.NEXT_PUBLIC_LOGIN_URL);

  return (
    <section
      aria-labelledby="hero-title"
      className="grid items-center gap-10 lg:grid-cols-[1.1fr_0.9fr]"
    >
      <div className="flex flex-col items-start gap-6">
        <Badge variant="brand" className="text-sm">
          <Sparkles aria-hidden="true" className="size-3.5" />
          <span>{content.hero.badge}</span>
        </Badge>

        <div className="flex flex-col gap-4">
          <h1
            id="hero-title"
            className="text-balance text-4xl font-bold leading-[1.2] text-ink sm:text-5xl lg:text-6xl"
          >
            {content.hero.title}
          </h1>
          <p className="max-w-xl text-pretty text-base leading-relaxed text-ink-muted sm:text-lg">
            {content.hero.body}
          </p>
        </div>

        <div className="flex w-full flex-wrap items-center gap-3 sm:w-auto">
          <a
            href={loginUrl}
            className={cn(buttonVariants({ size: 'lg' }), 'min-h-12 w-full sm:w-auto')}
          >
            {content.hero.primaryCta}
          </a>
          <a
            href="#programs"
            className={cn(
              buttonVariants({ variant: 'outline', size: 'lg' }),
              'min-h-12 w-full sm:w-auto',
            )}
          >
            {content.hero.secondaryCta}
            <ArrowDown aria-hidden="true" className="size-4" />
          </a>
        </div>

        <p className="flex items-start gap-2 text-sm text-ink-muted">
          <CheckCircle2 aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-brand" />
          <span>{content.hero.note}</span>
        </p>
      </div>

      <div className="relative">
        <div className="relative aspect-[4/3] overflow-hidden rounded-3xl shadow-card ring-1 ring-sand-strong">
          <Image
            src="/images/landing/hero-piano.jpg"
            alt={content.hero.imageAlt}
            fill
            unoptimized
            priority
            sizes="(min-width: 1024px) 45vw, 100vw"
            className="object-cover"
          />
        </div>

        <div className="absolute bottom-4 start-4 hidden rounded-2xl border border-line bg-surface/95 p-4 shadow-card backdrop-blur lg:flex lg:flex-col lg:gap-2">
          <span className="flex items-center gap-2 text-sm font-semibold text-ink">
            <GraduationCap aria-hidden="true" className="size-4 text-brand" />
            {content.hero.factAges}
          </span>
          <span className="flex items-center gap-2 text-sm text-ink-muted">
            <MapPin aria-hidden="true" className="size-4 text-brand" />
            {content.hero.factPlace}
          </span>
        </div>
      </div>
    </section>
  );
}
