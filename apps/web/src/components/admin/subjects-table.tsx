import { BookOpen, Pencil } from 'lucide-react';
import Link from 'next/link';
import type { ReactNode } from 'react';
import type { SubjectSummary, SubjectType } from '@mec/shared';
import {
  Badge,
  EmptyState,
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui';
import { formatCurrency } from '@/lib/format';
import type { Locale } from '@/i18n/config';

export interface SubjectsTableLabels {
  caption: string;
  subject: string;
  type: string;
  groupPrice: string;
  oneOnOnePrice: string;
  defaults: string;
  status: string;
  active: string;
  inactive: string;
  notProvided: string;
  edit: string;
  typeLabels: Record<SubjectType, string>;
  sessionsText: (count: number) => string;
  minutesText: (groupMinutes: number | null, oneOnOneMinutes: number | null) => string;
  emptyTitle: string;
  emptyBody: string;
  emptyFilteredTitle: string;
  emptyFilteredBody: string;
}

export function SubjectsTable({
  subjects,
  labels,
  locale,
  filtered,
  emptyAction,
}: {
  subjects: SubjectSummary[];
  labels: SubjectsTableLabels;
  locale: Locale;
  filtered: boolean;
  emptyAction?: ReactNode;
}) {
  if (subjects.length === 0) {
    return (
      <EmptyState
        icon={BookOpen}
        title={filtered ? labels.emptyFilteredTitle : labels.emptyTitle}
        description={filtered ? labels.emptyFilteredBody : labels.emptyBody}
        action={filtered ? undefined : emptyAction}
      />
    );
  }

  return (
    <Table scrollLabel={labels.caption}>
      <TableCaption className="sr-only">{labels.caption}</TableCaption>
      <TableHeader>
        <TableRow>
          <TableHead>{labels.subject}</TableHead>
          <TableHead>{labels.type}</TableHead>
          <TableHead>{labels.groupPrice}</TableHead>
          <TableHead>{labels.oneOnOnePrice}</TableHead>
          <TableHead>{labels.defaults}</TableHead>
          <TableHead>{labels.status}</TableHead>
          <TableHead>
            <span className="sr-only">{labels.edit}</span>
          </TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {subjects.map((subject) => {
          const defaults: string[] = [];
          if (subject.type === 'MUSIC' && subject.monthlySessions !== null) {
            defaults.push(labels.sessionsText(subject.monthlySessions));
          }
          if (subject.groupMinutes !== null || subject.oneOnOneMinutes !== null) {
            defaults.push(labels.minutesText(subject.groupMinutes, subject.oneOnOneMinutes));
          }

          return (
            <TableRow key={subject.id}>
              <TableCell>
                <Link
                  href={`/subjects/${subject.id}/edit`}
                  className="font-semibold text-brand-ink hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2"
                >
                  {subject.name}
                </Link>
              </TableCell>
              <TableCell>
                <Badge variant={subject.type === 'MUSIC' ? 'brand' : 'outline'}>
                  {labels.typeLabels[subject.type]}
                </Badge>
              </TableCell>
              <TableCell dir="ltr" className="text-ink-muted">
                {formatCurrency(subject.groupPrice, locale)}
              </TableCell>
              <TableCell dir="ltr" className="text-ink-muted">
                {formatCurrency(subject.oneOnOnePrice, locale)}
              </TableCell>
              <TableCell className="text-ink-muted">
                {defaults.length > 0 ? (
                  <span className="flex flex-col gap-0.5">
                    {defaults.map((line) => (
                      <span key={line}>{line}</span>
                    ))}
                  </span>
                ) : (
                  labels.notProvided
                )}
              </TableCell>
              <TableCell>
                <Badge variant={subject.isActive ? 'success' : 'warning'}>
                  {subject.isActive ? labels.active : labels.inactive}
                </Badge>
              </TableCell>
              <TableCell>
                <Link
                  href={`/subjects/${subject.id}/edit`}
                  aria-label={`${labels.edit}: ${subject.name}`}
                  className="inline-flex items-center gap-1 text-sm font-semibold text-brand-ink hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2"
                >
                  <Pencil aria-hidden="true" className="size-4" />
                  {labels.edit}
                </Link>
              </TableCell>
            </TableRow>
          );
        })}
      </TableBody>
    </Table>
  );
}
