import { GraduationCap, Pencil } from 'lucide-react';
import Link from 'next/link';
import type { ReactNode } from 'react';
import type { GradeSummary } from '@mec/shared';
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
import { formatNumber } from '@/lib/format';
import type { Locale } from '@/i18n/config';

export interface GradesTableLabels {
  caption: string;
  grade: string;
  rate: string;
  order: string;
  status: string;
  active: string;
  inactive: string;
  edit: string;
  emptyTitle: string;
  emptyBody: string;
  emptyFilteredTitle: string;
  emptyFilteredBody: string;
}

export function GradesTable({
  grades,
  labels,
  locale,
  filtered,
  emptyAction,
}: {
  grades: GradeSummary[];
  labels: GradesTableLabels;
  locale: Locale;
  filtered: boolean;
  emptyAction?: ReactNode;
}) {
  if (grades.length === 0) {
    return (
      <EmptyState
        icon={GraduationCap}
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
          <TableHead>{labels.grade}</TableHead>
          <TableHead>{labels.rate}</TableHead>
          <TableHead>{labels.order}</TableHead>
          <TableHead>{labels.status}</TableHead>
          <TableHead>
            <span className="sr-only">{labels.edit}</span>
          </TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {grades.map((grade) => (
          <TableRow key={grade.id}>
            <TableCell>
              <Link
                href={`/subjects/grades/${grade.id}/edit`}
                className="font-semibold text-brand-ink hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2"
              >
                {grade.name}
              </Link>
            </TableCell>
            <TableCell dir="ltr" className="text-ink-muted">
              ×
              {formatNumber(grade.rate, locale, {
                minimumFractionDigits: 3,
                maximumFractionDigits: 3,
              })}
            </TableCell>
            <TableCell dir="ltr" className="text-ink-muted">
              {grade.sortOrder}
            </TableCell>
            <TableCell>
              <Badge variant={grade.isActive ? 'success' : 'warning'}>
                {grade.isActive ? labels.active : labels.inactive}
              </Badge>
            </TableCell>
            <TableCell>
              <Link
                href={`/subjects/grades/${grade.id}/edit`}
                aria-label={`${labels.edit}: ${grade.name}`}
                className="inline-flex items-center gap-1 text-sm font-semibold text-brand-ink hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2"
              >
                <Pencil aria-hidden="true" className="size-4" />
                {labels.edit}
              </Link>
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
