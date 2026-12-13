import { Users } from 'lucide-react';
import Link from 'next/link';
import type { ReactNode } from 'react';
import type { StudentSummary } from '@mec/shared';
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

export interface StudentsTableLabels {
  caption: string;
  student: string;
  contact: string;
  parent: string;
  school: string;
  status: string;
  active: string;
  archived: string;
  notProvided: string;
  emptyTitle: string;
  emptyBody: string;
  emptyFilteredTitle: string;
  emptyFilteredBody: string;
}

export function StudentsTable({
  students,
  labels,
  filtered,
  emptyAction,
}: {
  students: StudentSummary[];
  labels: StudentsTableLabels;
  filtered: boolean;
  emptyAction?: ReactNode;
}) {
  if (students.length === 0) {
    return (
      <EmptyState
        icon={Users}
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
          <TableHead>{labels.student}</TableHead>
          <TableHead>{labels.contact}</TableHead>
          <TableHead>{labels.parent}</TableHead>
          <TableHead>{labels.school}</TableHead>
          <TableHead>{labels.status}</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {students.map((student) => (
          <TableRow key={student.id}>
            <TableCell>
              <Link
                href={`/students/${student.id}`}
                className="font-semibold text-brand-ink hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2"
              >
                {student.fullName}
              </Link>
            </TableCell>
            <TableCell>
              {student.phone ? (
                <span dir="ltr" className="text-ink-muted">
                  {student.phone}
                </span>
              ) : (
                <span className="text-ink-muted">{labels.notProvided}</span>
              )}
            </TableCell>
            <TableCell>
              <div className="flex flex-col">
                <span>{student.parentName ?? labels.notProvided}</span>
                {student.parentPhone ? (
                  <span dir="ltr" className="text-xs text-ink-muted">
                    {student.parentPhone}
                  </span>
                ) : null}
              </div>
            </TableCell>
            <TableCell className="text-ink-muted">{student.school ?? labels.notProvided}</TableCell>
            <TableCell>
              <Badge variant={student.isArchived ? 'warning' : 'success'}>
                {student.isArchived ? labels.archived : labels.active}
              </Badge>
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
