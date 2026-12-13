import { GraduationCap, Pencil } from 'lucide-react';
import Link from 'next/link';
import type { ReactNode } from 'react';
import type { TeacherSummary } from '@mec/shared';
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

export interface TeachersTableLabels {
  caption: string;
  teacher: string;
  contact: string;
  payNotes: string;
  status: string;
  active: string;
  inactive: string;
  notProvided: string;
  edit: string;
  emptyTitle: string;
  emptyBody: string;
  emptyFilteredTitle: string;
  emptyFilteredBody: string;
}

export function TeachersTable({
  teachers,
  labels,
  filtered,
  emptyAction,
}: {
  teachers: TeacherSummary[];
  labels: TeachersTableLabels;
  filtered: boolean;
  emptyAction?: ReactNode;
}) {
  if (teachers.length === 0) {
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
          <TableHead>{labels.teacher}</TableHead>
          <TableHead>{labels.contact}</TableHead>
          <TableHead>{labels.payNotes}</TableHead>
          <TableHead>{labels.status}</TableHead>
          <TableHead>
            <span className="sr-only">{labels.edit}</span>
          </TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {teachers.map((teacher) => (
          <TableRow key={teacher.id}>
            <TableCell>
              <Link
                href={`/teachers/${teacher.id}/edit`}
                className="font-semibold text-brand-ink hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2"
              >
                {teacher.fullName}
              </Link>
            </TableCell>
            <TableCell>
              {teacher.phone ? (
                <span dir="ltr" className="text-ink-muted">
                  {teacher.phone}
                </span>
              ) : (
                <span className="text-ink-muted">{labels.notProvided}</span>
              )}
            </TableCell>
            <TableCell className="text-ink-muted">
              {teacher.payNotes ?? labels.notProvided}
            </TableCell>
            <TableCell>
              <Badge variant={teacher.isActive ? 'success' : 'warning'}>
                {teacher.isActive ? labels.active : labels.inactive}
              </Badge>
            </TableCell>
            <TableCell>
              <Link
                href={`/teachers/${teacher.id}/edit`}
                aria-label={`${labels.edit}: ${teacher.fullName}`}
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
