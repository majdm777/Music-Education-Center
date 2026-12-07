'use client';

import {
  Atom,
  BookOpenText,
  Calculator,
  FlaskConical,
  Guitar,
  GraduationCap,
  Languages,
  Music2,
  Music4,
  NotebookPen,
  Piano,
  type LucideIcon,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import type { ProgramCopy, ProgramGroupCopy } from '@/content/landing';
import { SectionHeading } from './section-heading';
import { useLanguage } from './language';

const programIcons: Record<ProgramCopy['id'], LucideIcon> = {
  piano: Piano,
  guitar: Guitar,
  violin: Music4,
  math: Calculator,
  arabic: Languages,
  english: BookOpenText,
  physics: Atom,
  chemistry: FlaskConical,
  agenda: NotebookPen,
};

function ProgramCard({ program }: { program: ProgramCopy }) {
  const Icon = programIcons[program.id];

  return (
    <article className="flex flex-col gap-3 rounded-xl border border-line bg-surface p-5 transition-colors hover:border-line-strong hover:shadow-card">
      <span className="grid size-10 place-items-center rounded-lg bg-brand-soft text-brand-ink">
        <Icon aria-hidden="true" className="size-5" />
      </span>
      <h4 className="text-base font-semibold text-ink">{program.name}</h4>
      <p className="text-sm leading-relaxed text-ink-muted">{program.description}</p>
    </article>
  );
}

function ProgramGroup({ group, icon: Icon }: { group: ProgramGroupCopy; icon: LucideIcon }) {
  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-2">
        <Icon aria-hidden="true" className="size-5 text-brand" />
        <h3 className="text-xl font-semibold text-ink">{group.title}</h3>
        <Badge variant="brand">{group.badge}</Badge>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {group.programs.map((program) => (
          <ProgramCard key={program.id} program={program} />
        ))}
      </div>
    </div>
  );
}

export function Programs() {
  const { content } = useLanguage();

  return (
    <section
      id="programs"
      aria-labelledby="programs-title"
      className="scroll-mt-24 flex flex-col gap-8"
    >
      <SectionHeading
        eyebrow={content.programs.eyebrow}
        title={content.programs.title}
        intro={content.programs.intro}
        titleId="programs-title"
      />

      <div className="flex flex-col gap-8">
        <ProgramGroup group={content.programs.music} icon={Music2} />
        <Separator />
        <ProgramGroup group={content.programs.academics} icon={GraduationCap} />
      </div>

      <p className="rounded-xl border border-line bg-surface-muted px-4 py-3 text-sm text-ink-muted">
        {content.programs.formatNote}
      </p>
    </section>
  );
}
