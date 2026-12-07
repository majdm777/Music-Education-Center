'use client';

import {
  CalendarCheck,
  CheckCircle2,
  GraduationCap,
  Layers,
  ListChecks,
  MapPin,
  Music2,
  UserRoundCheck,
  type LucideIcon,
} from 'lucide-react';
import Image from 'next/image';
import { SectionHeading } from './section-heading';
import { useLanguage } from './language';

const valueIcons: LucideIcon[] = [Music2, GraduationCap, CalendarCheck];

const whyIcons: LucideIcon[] = [Layers, ListChecks, UserRoundCheck, MapPin];

export function ValueStrip() {
  const { content } = useLanguage();

  return (
    <section className="rounded-3xl bg-sand px-5 py-8 sm:px-8">
      <div className="grid gap-6 md:grid-cols-3">
        {content.valueStrip.map((item, index) => {
          const Icon = valueIcons[index] ?? Music2;

          return (
            <div key={item.title} className="flex items-start gap-3">
              <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-surface text-brand">
                <Icon aria-hidden="true" className="size-5" />
              </span>
              <div className="flex flex-col gap-1">
                <p className="text-sm font-semibold text-ink">{item.title}</p>
                <p className="text-sm leading-relaxed text-ink-muted">{item.body}</p>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}

export function Why() {
  const { content } = useLanguage();

  return (
    <section id="why" aria-labelledby="why-title" className="scroll-mt-24 flex flex-col gap-8">
      <SectionHeading
        eyebrow={content.why.eyebrow}
        title={content.why.title}
        intro={content.why.intro}
        titleId="why-title"
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {content.why.cards.map((card, index) => {
          const Icon = whyIcons[index] ?? Layers;

          return (
            <article
              key={card.title}
              className="flex flex-col gap-3 rounded-xl border border-line bg-surface p-5"
            >
              <span className="grid size-10 place-items-center rounded-lg bg-brand-soft text-brand-ink">
                <Icon aria-hidden="true" className="size-5" />
              </span>
              <h3 className="text-base font-semibold text-ink">{card.title}</h3>
              <p className="text-sm leading-relaxed text-ink-muted">{card.body}</p>
            </article>
          );
        })}
      </div>

      <ul className="flex flex-wrap gap-2">
        {content.why.values.map((value) => (
          <li
            key={value}
            className="rounded-full border border-line-strong px-3 py-1 text-sm text-ink-muted"
          >
            {value}
          </li>
        ))}
      </ul>
    </section>
  );
}

export function How() {
  const { content } = useLanguage();

  return (
    <section id="how" aria-labelledby="how-title" className="scroll-mt-24 flex flex-col gap-8">
      <SectionHeading
        eyebrow={content.how.eyebrow}
        title={content.how.title}
        intro={content.how.intro}
        titleId="how-title"
      />

      <ol className="grid gap-4 md:grid-cols-3">
        {content.how.steps.map((step, index) => (
          <li key={step.title} className="flex">
            <div className="flex w-full flex-col gap-3 rounded-xl border border-line bg-surface p-5">
              <span className="grid size-10 place-items-center rounded-full bg-brand-soft text-base font-bold text-brand-ink">
                {index + 1}
              </span>
              <h3 className="text-base font-semibold text-ink">{step.title}</h3>
              <p className="text-sm leading-relaxed text-ink-muted">{step.body}</p>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}

export function About() {
  const { content } = useLanguage();

  return (
    <section
      id="about"
      aria-labelledby="about-title"
      className="scroll-mt-24 grid items-center gap-10 lg:grid-cols-2"
    >
      <div className="flex flex-col gap-4">
        <SectionHeading
          eyebrow={content.about.eyebrow}
          title={content.about.title}
          titleId="about-title"
        />
        <p className="text-pretty leading-relaxed text-ink-muted">{content.about.body}</p>
        <p className="flex items-start gap-2 text-sm font-medium text-brand-ink">
          <CheckCircle2 aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-brand" />
          <span>{content.about.teacherNote}</span>
        </p>
      </div>

      <div className="relative aspect-[3/2] overflow-hidden rounded-3xl shadow-card ring-1 ring-sand-strong">
        <Image
          src="/images/landing/music-room.jpg"
          alt={content.about.imageAlt}
          fill
          unoptimized
          sizes="(min-width: 1024px) 45vw, 100vw"
          className="object-cover"
        />
      </div>
    </section>
  );
}
