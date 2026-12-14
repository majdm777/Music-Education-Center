import { Plus } from 'lucide-react';
import Link from 'next/link';
import { getTranslations } from 'next-intl/server';
import { Pagination } from '@/components/admin/pagination';
import { StudentsFilters } from '@/components/admin/students-filters';
import { StudentsTable } from '@/components/admin/students-table';
import { Alert, PageHeader, buttonVariants } from '@/components/ui';
import { hasStudentFilters, parseStudentFilters, studentsHref, totalPages } from '@/lib/students';
import { listStudents } from './data';

export const dynamic = 'force-dynamic';

export default async function StudentsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const t = await getTranslations('admin.students');
  const filters = parseStudentFilters(await searchParams);
  const data = await listStudents(filters);
  const filtered = hasStudentFilters(filters);
  const pages = data ? totalPages(data.total, data.pageSize) : 1;

  const addAction = (
    <Link href="/students/new" className={buttonVariants()}>
      <Plus aria-hidden="true" className="size-4" />
      {t('add')}
    </Link>
  );

  return (
    <>
      <PageHeader
        eyebrow={t('eyebrow')}
        title={t('title')}
        description={t('description')}
        actions={addAction}
      />

      <StudentsFilters
        filters={filters}
        labels={{
          search: t('search'),
          searchPlaceholder: t('searchPlaceholder'),
          status: t('status'),
          statusActive: t('statusActive'),
          statusArchived: t('statusArchived'),
          statusAll: t('statusAll'),
          filter: t('filter'),
          clear: t('clear'),
        }}
      />

      {data ? (
        <>
          <p className="text-sm text-ink-muted">{t('count', { total: data.total })}</p>

          <StudentsTable
            students={data.students}
            filtered={filtered}
            emptyAction={addAction}
            labels={{
              caption: t('table.caption'),
              student: t('table.student'),
              contact: t('table.contact'),
              parent: t('table.parent'),
              school: t('table.school'),
              status: t('table.status'),
              active: t('table.active'),
              archived: t('table.archived'),
              notProvided: t('notProvided'),
              emptyTitle: t('table.emptyTitle'),
              emptyBody: t('table.emptyBody'),
              emptyFilteredTitle: t('table.emptyFilteredTitle'),
              emptyFilteredBody: t('table.emptyFilteredBody'),
            }}
          />

          <Pagination
            page={data.page}
            pages={pages}
            label={t('pageOf', { page: data.page, pages })}
            previous={t('previous')}
            next={t('next')}
            hrefForPage={(page) => studentsHref(filters, page)}
          />
        </>
      ) : (
        <Alert tone="danger">{t('loadError')}</Alert>
      )}
    </>
  );
}
